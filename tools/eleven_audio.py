"""Offline-first inventory and explicit, single-file ElevenLabs audio operations.

Examples (inventory/plan/generate without --execute never access the network):
  python tools/eleven_audio.py inventory
  python tools/eleven_audio.py inventory --scope advanced
  python tools/eleven_audio.py plan --id advanced-SCRIPT_HASH --voice-id YOUR_VOICE_ID
  python tools/eleven_audio.py plan --id korean-6 --voice-id YOUR_VOICE_ID
  python tools/eleven_audio.py verify --id korean-6 --history-id HISTORY_ID --execute
  python tools/eleven_audio.py generate --id korean-6 --voice-id YOUR_VOICE_ID \
      --execute --allow-paid --max-input-chars 300 --replace-existing
  python tools/eleven_audio.py recover --id korean-6 --history-id HISTORY_ID --execute

Advanced inventory deduplicates exact listening scripts across their questions.
Use a returned advanced-HASH ID with plan/generate, choose an appropriate voice,
and authorize each single generation explicitly. Run python tools/build.py after
generation to bind only available MP3s in hosted and portable editions. A changed
script receives a new clip ID. Missing files retain device speech and transcripts.
The build flag --hide-paid-audio-attribution is only for an agreement that permits
omission; it also requires current byte/text-matched paid-generation evidence.

The key is read only from ELEVENLABS_API_KEY. No key, invoice, or response error
body is printed/stored. No purchasing, plan changes, bulk synthesis, or automatic
POST retries. Pending transactions block duplicate synthesis even after timeout.
Recover uses GET only, and never infers historical payment from today's plan.
Keep the evidence directory: removing it also removes local retry protection.

Official API references checked 2026-12-11:
https://api.elevenlabs.io/openapi.json
https://elevenlabs.io/docs/api-reference/text-to-speech/convert
https://elevenlabs.io/docs/api-reference/history/get
https://elevenlabs.io/docs/api-reference/history/get-audio
https://elevenlabs.io/docs/api-reference/user/subscription/get
Response history/request headers are optional hints, not an OpenAPI guarantee.
Model ID is fixed; no voice ID, pricing multiplier, quota size, or tier price is
assumed. The operator must choose a voice. Generation refuses usage overages,
unknown subscription states, and insufficiently described account data.
"""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
MODEL = "eleven_multilingual_v2"
OUTPUT_FORMAT = "mp3_44100_128"
BASE = "https://api.elevenlabs.io"
LIMITATION = ("Provider history can bind text, model, voice, creation time and exact "
              "audio bytes. It does not prove the historical subscription tier or "
              "a settled payment. Today's paid subscription is not retrospective evidence.")


class AudioError(Exception):
    pass


def sha(data):
    return hashlib.sha256(data).hexdigest()


def dump(value):
    return json.dumps(value, ensure_ascii=False, indent=2)


def load_scripts(root=ROOT, scope="existing"):
    # Execute the actual self-authored data, rather than maintain a second list.
    if scope not in {"existing", "advanced", "all"}:
        raise AudioError("Unknown inventory scope.")
    js = "const scope=" + json.dumps(scope) + ";\n" + """
const fs=require('fs'),vm=require('vm');
const window={MALSSI_COURSES:['toeic','toefl','jlpt','topik'].map(id=>({id,levels:Array.from({length:6},()=>({items:[]}))})),studyLetters:{}};
for(const name of ['recordings','foundations'])
  vm.runInNewContext(fs.readFileSync('site/'+name+'.js','utf8'),{window},{filename:name+'.js'});
const rows=window.studyRecordings.map(q=>({id:q.id,text:q.script,source:'site/recordings.js'}));
for(const [lang,row] of Object.entries(window.foundationReading))
  if(row.transcript) rows.push({id:'foundation-'+lang,text:row.transcript,source:'site/foundations.js'});
if(scope!=='existing') {
  const crypto=require('crypto'),advancedWindow={MALSSI_COURSES:[]},shared=new Map();
  for(const name of ['english','japanese'])
    vm.runInNewContext(fs.readFileSync('site/'+name+'.js','utf8'),{window:advancedWindow},{filename:name+'.js'});
  for(const course of advancedWindow.MALSSI_COURSES.filter(c=>['toeic','toefl','jlpt'].includes(c.id)))
    for(const level of course.levels)
      for(const q of level.items.filter(q=>q.advancedPaper&&q.kind==='listen'&&q.audio)) {
        const row=shared.get(q.audio)||{id:'advanced-'+crypto.createHash('sha256').update(q.audio).digest('hex').slice(0,24),
          text:q.audio,source:'site/'+(course.id==='jlpt'?'japanese':'english')+'.js',
          category:'advanced',lang:course.lang,courses:[],question_ids:[],set_ids:[]};
        if(!row.courses.includes(course.id))row.courses.push(course.id);
        if(!row.set_ids.includes(q.setId))row.set_ids.push(q.setId);
        row.question_ids.push(q.id);shared.set(q.audio,row);
      }
  if(scope==='advanced')rows.splice(0,rows.length);
  rows.push(...shared.values());
}
process.stdout.write(JSON.stringify(rows));
"""
    result = subprocess.run(["node", "-e", js], cwd=root, capture_output=True, check=True)
    rows = json.loads(result.stdout.decode("utf-8"))
    if len({r["id"] for r in rows}) != len(rows):
        raise AudioError("Duplicate recording IDs in source.")
    for row in rows:
        if not re.fullmatch(r"[a-z0-9-]+", row["id"]) or not row["text"].strip():
            raise AudioError("Invalid recording source.")
        row["script_sha256"] = sha(row["text"].encode("utf-8"))
        row["input_characters"] = len(row["text"])
    return {row["id"]: row for row in rows}


def build_bindings(root=ROOT, evidence_dir=None, hide_paid_attribution=False):
    """Offline build data: missing/invalid MP3s never change the device-TTS path."""
    evidence_dir = evidence_dir or root / ".cache" / "eleven-audio"
    bindings = []
    for row in load_scripts(root, "advanced").values():
        audio = root / "site" / "audio" / (row["id"] + ".mp3")
        if not audio.exists():
            continue
        data = audio.read_bytes()
        if len(data) < 4 or not (data.startswith(b"ID3") or data[:1] == b"\xff"):
            continue
        status = local_status(row, root, evidence_dir)
        paid = status["provider_match"] and status["paid_at_generation"] == "contemporaneous_paid_plan_snapshots_not_payment_receipt"
        bindings.append({"id": row["id"], "question_ids": row["question_ids"], "text": row["text"],
                         "attribution_required": not (paid and hide_paid_attribution)})
    return bindings


def recording_bindings_source(source, bindings):
    """Replace only the generated tail; preserve the authored recording inventory."""
    begin = "/* BEGIN GENERATED ADVANCED AUDIO */"
    end = "/* END GENERATED ADVANCED AUDIO */"
    source = re.sub(r"\n?" + re.escape(begin) + r".*?" + re.escape(end) + r"\s*$", "", source, flags=re.S)
    data = json.dumps(bindings, ensure_ascii=False, separators=(",", ":"))
    return source.rstrip() + "\n\n" + begin + "\n" + """(() => {
  const clips = DATA;
  const byQuestion = new Map();
  for (const clip of clips) for (const id of clip.question_ids) byQuestion.set(id,clip);
  for (const course of window.MALSSI_COURSES || []) for (const level of course.levels)
    for (const q of level.items) {
      const clip = byQuestion.get(q.id);
      if (clip && q.kind === 'listen' && q.audio === clip.text) {
        q.recording = clip.id;
        q.audioAttributionRequired = clip.attribution_required;
      }
    }
})();
""".replace("DATA", data) + end + "\n"


def read_json(path):
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (ValueError, OSError):
        raise AudioError("Unreadable evidence file; inspect it before continuing.") from None


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(dump(value), encoding="utf-8")
    os.replace(temp, path)


def evidence_path(evidence_dir, row):
    return evidence_dir / (row["id"] + ".json")


def local_status(row, root, evidence_dir):
    audio = root / "site" / "audio" / (row["id"] + ".mp3")
    ev = read_json(evidence_path(evidence_dir, row))
    digest = sha(audio.read_bytes()) if audio.exists() else None
    matched = bool(ev and ev.get("status") == "provider_matched"
                   and ev.get("script_sha256") == row["script_sha256"]
                   and ev.get("audio_sha256") == digest
                   and ev.get("history", {}).get("model_id") == MODEL)
    return {**{k: v for k, v in row.items() if k != "text"},
            "audio_path": str(audio), "audio_bytes": audio.stat().st_size if audio.exists() else 0,
            "audio_sha256": digest, "provider_match": matched,
            "paid_at_generation": ev.get("paid_at_generation", "unverified") if matched else "unverified",
            "evidence_status": ev.get("status", "absent") if ev else "absent"}


def plan(row, voice_id, root, evidence_dir):
    return {**local_status(row, root, evidence_dir), "dry_run": True,
            "voice_id": voice_id, "model_id": MODEL, "output_format": OUTPUT_FORMAT,
            "text": row["text"], "paid_request_sent": False,
            "pricing": "Not estimated. Character count is not a credit or currency quote.",
            "limitation": LIMITATION}


class Client:
    def __init__(self, key):
        if not key:
            raise AudioError("ELEVENLABS_API_KEY is missing; offline inventory and plan remain available.")
        self._key = key
        # Reject redirects rather than risk forwarding the authorization header.
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, headers, newurl):
                return None
        self.opener = urllib.request.build_opener(NoRedirect)

    def request(self, method, route, body=None):
        payload = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
        req = urllib.request.Request(BASE + route, data=payload, method=method,
                                     headers={"xi-api-key": self._key, "Content-Type": "application/json"})
        try:
            with self.opener.open(req, timeout=60) as response:
                data = response.read(25 * 1024 * 1024 + 1)
                if len(data) > 25 * 1024 * 1024:
                    raise AudioError("Response exceeded 25 MiB; pending generation must be reconciled.")
                return data, {k.lower(): v for k, v in response.headers.items()}
        except urllib.error.HTTPError as exc:
            raise AudioError(f"Provider returned HTTP {exc.code}. No automatic retry was sent.") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise AudioError("Provider transport failed. POST outcome may be unknown; use GET-only recovery.") from None

    def get_json(self, route):
        body, _ = self.request("GET", route)
        try:
            return json.loads(body)
        except ValueError:
            raise AudioError("Provider returned invalid JSON.") from None


def safe_id(value):
    if not value or not re.fullmatch(r"[A-Za-z0-9_-]+", value):
        raise AudioError("A provider voice/history ID must contain only letters, digits, _ or -.")
    return value


def subscription_snapshot(client):
    body = client.get_json("/v1/user/subscription")
    keys = ["tier", "status", "character_count", "character_limit", "max_credit_limit_extension",
            "can_extend_character_limit", "next_character_count_reset_unix"]
    return {"observed_at_unix": time.time(), **{key: body.get(key) for key in keys}}


def require_paid_credits(snapshot):
    if not snapshot.get("tier") or snapshot["tier"] in {"free", "free_disabled"} or snapshot.get("status") != "active":
        raise AudioError("An active non-free subscription is required; no plan was changed.")
    # A remaining-balance check is not a price quote. With overage disabled the
    # provider must reject a request beyond prepaid credits rather than bill more.
    if snapshot.get("max_credit_limit_extension") != 0:
        raise AudioError("Usage-based overages must already be disabled (max_credit_limit_extension=0).")
    used, limit = snapshot.get("character_count"), snapshot.get("character_limit")
    if type(used) is not int or type(limit) is not int or used < 0 or limit <= used:
        raise AudioError("A positive provider-reported included-credit balance is required.")


def match_history(row, history, data, expected_voice=None, pending=None):
    if history.get("text") != row["text"] or history.get("model_id") != MODEL:
        raise AudioError("Provider text/model does not match the current authored script.")
    if history.get("source") != "TTS" or not history.get("voice_id"):
        raise AudioError("Provider history is not a voice-identified TTS item.")
    if not isinstance(history.get("date_unix"), (int, float)):
        raise AudioError("Provider history is missing its creation timestamp.")
    if expected_voice and history["voice_id"] != expected_voice:
        raise AudioError("Provider voice does not match the generation request.")
    if not data or not (data.startswith(b"ID3") or data[:1] == b"\xff"):
        raise AudioError("Provider response is not recognizable MP3 audio.")
    if pending:
        start, end = pending.get("request_started_unix"), pending.get("request_finished_unix")
        # A missing response-end time (timeout/crash) is never invented. Recovery
        # can prove provider matching but not a contemporaneous paid-plan bracket.
        if start is not None and history["date_unix"] < start - 5:
            raise AudioError("History predates this pending generation attempt.")
        if end is not None and history["date_unix"] > end + 5:
            raise AudioError("History is outside the pending generation interval.")
        if pending.get("response_audio_sha256") and sha(data) != pending["response_audio_sha256"]:
            raise AudioError("History bytes differ from the actual TTS response.")
        if pending.get("request_id") and history.get("request_id") != pending["request_id"]:
            raise AudioError("History request ID differs from the TTS response.")
    return True


def paid_evidence(pending, history):
    if not pending:
        return "unverified"
    before, after = pending.get("subscription_before"), pending.get("subscription_after")
    if not before or not after or not pending.get("request_finished_unix"):
        return "unverified"
    try:
        require_paid_credits(before)
    except AudioError:
        return "unverified"
    if after.get("tier") != before["tier"] or after.get("status") != "active":
        return "unverified"
    date = history["date_unix"]
    if not before["observed_at_unix"] - 5 <= date <= after["observed_at_unix"] + 5:
        return "unverified"
    return "contemporaneous_paid_plan_snapshots_not_payment_receipt"


def history_evidence(client, row, history_id, data=None, voice_id=None, pending=None):
    history_id = safe_id(history_id)
    history = client.get_json("/v1/history/" + history_id)
    if history.get("history_item_id") != history_id:
        raise AudioError("Provider history item ID mismatch.")
    provider_audio, _ = client.request("GET", "/v1/history/" + history_id + "/audio")
    match_history(row, history, provider_audio, voice_id, pending)
    if data is not None and sha(data) != sha(provider_audio):
        raise AudioError("Exact-byte audio mismatch; no provenance claim or replacement was made.")
    keys = ["history_item_id", "request_id", "voice_id", "model_id", "source", "date_unix",
            "character_count_change_from", "character_count_change_to", "content_type", "output_format"]
    record = {"version": 1, "status": "provider_matched", "recording_id": row["id"],
              "script_sha256": row["script_sha256"], "audio_sha256": sha(provider_audio),
              "history": {key: history.get(key) for key in keys},
              "verified_at_unix": time.time(), "paid_at_generation": paid_evidence(pending, history),
              "limitation": LIMITATION}
    if pending:
        record["generation_observations"] = pending
    return record, provider_audio


def verify(client, row, history_id, root, evidence_dir):
    audio = root / "site" / "audio" / (row["id"] + ".mp3")
    if not audio.exists():
        raise AudioError("Local audio is missing; verify does not replace files.")
    previous = read_json(evidence_path(evidence_dir, row))
    if previous and previous.get("status") == "pending":
        raise AudioError("Pending generation exists; use recover to reconcile it.")
    prior = previous.get("generation_observations") if previous else None
    record, _ = history_evidence(client, row, history_id, audio.read_bytes(), pending=prior)
    write_json(evidence_path(evidence_dir, row), record)
    return record


def install(audio, data):
    audio.parent.mkdir(parents=True, exist_ok=True)
    temporary = audio.with_suffix(".mp3.pending")
    temporary.write_bytes(data)
    os.replace(temporary, audio)


def recover(client, row, history_id, root, evidence_dir):
    evpath = evidence_path(evidence_dir, row)
    pending = read_json(evpath)
    if not pending or pending.get("status") != "pending":
        raise AudioError("No pending generation to recover.")
    if pending.get("script_sha256") != row["script_sha256"]:
        raise AudioError("Script changed since the pending request; manual reconciliation is required.")
    record, data = history_evidence(client, row, history_id,
                                    voice_id=pending["voice_id"], pending=pending)
    audio = root / "site" / "audio" / (row["id"] + ".mp3")
    current = sha(audio.read_bytes()) if audio.exists() else None
    if current not in {pending.get("previous_audio_sha256"), record["audio_sha256"]}:
        raise AudioError("Local audio changed since the pending request; refusing replacement.")
    # Persist the evidence first only as pending: a crash between writes must
    # still block regeneration. Final matched evidence follows audio installation.
    install(audio, data)
    write_json(evpath, record)
    return record


def generate(client, row, voice_id, root, evidence_dir, max_input_chars, replace_existing=False):
    voice_id = safe_id(voice_id)
    if max_input_chars is None or max_input_chars < row["input_characters"]:
        raise AudioError("Explicit --max-input-chars must cover the selected script; it is not a credit quote.")
    evpath = evidence_path(evidence_dir, row)
    status = local_status(row, root, evidence_dir)
    if status["evidence_status"] == "pending":
        raise AudioError("An earlier generation is pending. Reconcile with recover; no second POST was sent.")
    previous = read_json(evpath)
    if status["provider_match"] and previous.get("history", {}).get("voice_id") == voice_id:
        # Refresh against the provider before calling it verified reuse.
        record = verify(client, row, previous["history"]["history_item_id"], root, evidence_dir)
        return {**record, "reused": True, "paid_request_sent": False}
    audio = root / "site" / "audio" / (row["id"] + ".mp3")
    if audio.exists() and not replace_existing:
        raise AudioError("Audio already exists; verify for reuse or explicitly pass --replace-existing.")
    before = subscription_snapshot(client)
    require_paid_credits(before)
    pending = {"version": 1, "status": "pending", "recording_id": row["id"], "voice_id": voice_id,
               "script_sha256": row["script_sha256"], "model_id": MODEL, "output_format": OUTPUT_FORMAT,
               "previous_audio_sha256": status["audio_sha256"], "subscription_before": before,
               "request_started_unix": time.time()}
    evidence_dir.mkdir(parents=True, exist_ok=True)
    # Exclusive create prevents two concurrent invocations passing preflight.
    lock = evidence_dir / (row["id"] + ".lock")
    try:
        descriptor = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        raise AudioError("A recording lock exists; inspect pending evidence before continuing.") from None
    os.close(descriptor)
    try:
        # Recheck under lock so racing processes cannot overwrite a pending record.
        newest = read_json(evpath)
        if newest and newest.get("status") == "pending":
            raise AudioError("A pending request exists; no duplicate POST was sent.")
        if newest != previous:
            raise AudioError("Evidence changed during preflight; rerun to reuse or reconcile it, without a second POST.")
        write_json(evpath, pending)
        route = "/v1/text-to-speech/" + voice_id + "?output_format=" + OUTPUT_FORMAT + "&enable_logging=true"
        data, headers = client.request("POST", route, {"text": row["text"], "model_id": MODEL})
        pending["request_finished_unix"] = time.time()
        pending["response_audio_sha256"] = sha(data)
        pending["request_id"] = headers.get("request-id") or headers.get("x-request-id")
        pending["history_item_id"] = headers.get("history-item-id")
        write_json(evpath, pending)
        pending["subscription_after"] = subscription_snapshot(client)
        write_json(evpath, pending)
        history_id = pending["history_item_id"]
        if not history_id:
            raise AudioError("TTS returned no history-item-id. Pending evidence retained; obtain the history ID and use GET-only recover.")
        return recover(client, row, history_id, root, evidence_dir)
    finally:
        lock.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["inventory", "plan", "verify", "generate", "recover"], nargs="?", default="inventory")
    parser.add_argument("--id")
    parser.add_argument("--scope", choices=["existing", "advanced", "all"], default="existing",
                        help="Inventory scope. Selected advanced IDs also work directly with plan/generate.")
    parser.add_argument("--voice-id")
    parser.add_argument("--history-id")
    parser.add_argument("--execute", action="store_true", help="Allow provider calls; without it all commands are dry runs.")
    parser.add_argument("--allow-paid", action="store_true", help="Explicit authorization for one potentially credit-consuming POST.")
    parser.add_argument("--max-input-chars", type=int)
    parser.add_argument("--replace-existing", action="store_true")
    parser.add_argument("--evidence-dir", type=Path, default=ROOT / ".cache" / "eleven-audio")
    args = parser.parse_args(argv)
    scripts = load_scripts(scope=args.scope if args.command == "inventory" else "all")
    if args.command == "inventory":
        rows = [local_status(row, ROOT, args.evidence_dir) for row in scripts.values()]
        return {"dry_run": True, "provider_calls": 0, "recordings": rows,
                "count": len(rows), "bytes": sum(r["audio_bytes"] for r in rows),
                "provider_matched": sum(r["provider_match"] for r in rows),
                "paid_at_generation_verified": sum(r["paid_at_generation"] != "unverified" for r in rows),
                "limitation": LIMITATION}
    if args.id not in scripts:
        raise AudioError("--id must name one authored recording from inventory.")
    row = scripts[args.id]
    if not args.execute or args.command == "plan":
        return plan(row, args.voice_id, ROOT, args.evidence_dir)
    if args.command == "generate" and not args.allow_paid:
        raise AudioError("Generation requires explicit --execute and --allow-paid; no provider call was made.")
    if args.command in {"verify", "recover"} and not args.history_id:
        raise AudioError("--history-id is required for GET-only verification/recovery.")
    if args.command == "generate":
        safe_id(args.voice_id)
    client = Client(os.environ.get("ELEVENLABS_API_KEY"))
    if args.command == "verify":
        return verify(client, row, args.history_id, ROOT, args.evidence_dir)
    if args.command == "recover":
        return recover(client, row, args.history_id, ROOT, args.evidence_dir)
    return generate(client, row, args.voice_id, ROOT, args.evidence_dir,
                    args.max_input_chars, args.replace_existing)


if __name__ == "__main__":
    try:
        print(dump(main()))
    except (AudioError, subprocess.SubprocessError, OSError) as exc:
        # Only controlled errors are printable; OS/subprocess messages may contain
        # local environment details. Never echo provider response bodies or keys.
        message = str(exc) if isinstance(exc, AudioError) else "Local source/tool operation failed."
        print(dump({"error": message, "paid_request_sent": "unknown_if_pending; inspect local evidence"}), file=sys.stderr)
        sys.exit(2)
