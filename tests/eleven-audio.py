"""Provider-independent tests. No credential or live synthesis is used."""
import importlib.util
import json
import subprocess
from pathlib import Path
import tempfile
import time
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("eleven_audio", ROOT / "tools" / "eleven_audio.py")
ea = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ea)
MP3 = b"ID3" + b"authored-audio-for-provider-mock" * 5


def cleanup_fixture(temp):
    # Windows may hold freshly written fixture scripts open briefly.
    for delay in (0.1, 0.3, 0.6, 1.0):
        try:
            temp.cleanup()
            return
        except PermissionError:
            time.sleep(delay)
    temp.cleanup()


class FakeClient:
    def __init__(self, row, header=True, fail_post=False):
        self.row = row
        self.calls = []
        self.header = header
        self.fail_post = fail_post
        self.subscription = {"tier": "creator", "status": "active", "character_count": 17,
                             "character_limit": 1000, "max_credit_limit_extension": 0,
                             "can_extend_character_limit": True}
        self.history = {"history_item_id": "h1", "request_id": "r1", "voice_id": "v1",
                        "model_id": ea.MODEL, "text": row["text"], "source": "TTS",
                        "date_unix": int(time.time()), "character_count_change_from": 17,
                        "character_count_change_to": 47, "content_type": "audio/mpeg"}

    def get_json(self, route):
        self.calls.append(("GET", route))
        return self.subscription.copy() if route == "/v1/user/subscription" else self.history.copy()

    def request(self, method, route, body=None):
        self.calls.append((method, route))
        if method == "POST":
            # A new clip's timestamp belongs to synthesis, not client setup.
            self.history["date_unix"] = int(time.time())
            self.body = body
            if self.fail_post:
                raise ea.AudioError("Unknown transport result")
            return MP3, ({"history-item-id": "h1", "request-id": "r1"} if self.header else {})
        return MP3, {}


class AudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scripts = ea.load_scripts()
        (ROOT / ".cache").mkdir(exist_ok=True)

    def setUp(self):
        # Keep all temporary data on the workspace drive, never Windows TEMP.
        self.temp = tempfile.TemporaryDirectory(prefix="eleven-unit-", dir=ROOT / ".cache")
        self.addCleanup(cleanup_fixture, self.temp)
        self.root = Path(self.temp.name)
        self.evidence = self.root / "evidence"
        self.row = self.scripts["korean-6"]
        self.audio = self.root / "site" / "audio" / "korean-6.mp3"
        self.audio.parent.mkdir(parents=True)
        self.audio.write_bytes(MP3)
        self.client = FakeClient(self.row)

    def test_real_inventory_matches_every_shipped_audio_and_authored_source(self):
        files = {p.stem for p in (ROOT / "site" / "audio").glob("*.mp3") if not p.stem.startswith('advanced-')}
        self.assertEqual(set(self.scripts), files)
        self.assertEqual(len(files), 21)
        rows = [ea.local_status(row, ROOT, self.evidence) for row in self.scripts.values()]
        self.assertEqual(sum(row["audio_bytes"] for row in rows), 2233213)
        self.assertTrue(all(len(row["audio_sha256"]) == 64 for row in rows))
        self.assertTrue(all(row["paid_at_generation"] == "unverified" for row in rows))
        self.assertEqual(self.row["script_sha256"], "862027b5a9c0fe783cffdadcfddd451bc3daad14981eb90a45a070893d0ef45f")
        self.assertEqual(self.row["input_characters"], 165)

    def test_default_generate_is_offline_and_reports_actual_script(self):
        with mock.patch.object(ea, "Client", side_effect=AssertionError("network")), mock.patch.object(ea, "ROOT", ROOT):
            result = ea.main(["generate", "--id", "korean-6", "--voice-id", "v1"])
        self.assertTrue(result["dry_run"])
        self.assertFalse(result["paid_request_sent"])
        self.assertEqual(result["text"], self.row["text"])

    def test_execute_requires_paid_flag_before_client_creation(self):
        with mock.patch.object(ea, "Client", side_effect=AssertionError("network")):
            with self.assertRaisesRegex(ea.AudioError, "allow-paid"):
                ea.main(["generate", "--id", "korean-6", "--voice-id", "v1", "--execute"])

    def test_historical_exact_match_is_not_historical_paid_proof(self):
        record = ea.verify(self.client, self.row, "h1", self.root, self.evidence)
        self.assertEqual(record["status"], "provider_matched")
        self.assertEqual(record["paid_at_generation"], "unverified")
        self.assertEqual(ea.local_status(self.row, self.root, self.evidence)["provider_match"], True)
        self.assertTrue(all(method == "GET" for method, _ in self.client.calls))

    def test_changed_audio_invalidates_saved_evidence(self):
        ea.verify(self.client, self.row, "h1", self.root, self.evidence)
        self.audio.write_bytes(b"ID3different")
        self.assertFalse(ea.local_status(self.row, self.root, self.evidence)["provider_match"])

    def test_mismatched_audio_is_not_replaced_or_recorded(self):
        self.audio.write_bytes(b"ID3other")
        with self.assertRaisesRegex(ea.AudioError, "Exact-byte"):
            ea.verify(self.client, self.row, "h1", self.root, self.evidence)
        self.assertEqual(self.audio.read_bytes(), b"ID3other")
        self.assertFalse(self.evidence.exists())

    def test_wrong_source_model_voice_or_timestamp_is_rejected(self):
        for field, value in [("text", "different"), ("model_id", "eleven_flash_v2_5"),
                             ("source", "STS"), ("voice_id", None), ("date_unix", None)]:
            with self.subTest(field=field):
                original = self.client.history.copy()
                self.client.history[field] = value
                with self.assertRaises(ea.AudioError):
                    ea.verify(self.client, self.row, "h1", self.root, self.evidence)
                self.client.history = original

    def test_existing_file_requires_explicit_replace(self):
        with self.assertRaisesRegex(ea.AudioError, "replace-existing"):
            ea.generate(self.client, self.row, "v1", self.root, self.evidence, 200)
        self.assertEqual(self.client.calls, [])

    def test_input_bound_is_not_an_assumed_credit_quote(self):
        with self.assertRaisesRegex(ea.AudioError, "max-input-chars"):
            ea.generate(self.client, self.row, "v1", self.root, self.evidence, 100, True)
        self.assertEqual(self.client.calls, [])

    def test_free_trial_overage_and_empty_balance_send_no_post(self):
        for updates in [{"tier": "free"}, {"status": "trialing"},
                        {"max_credit_limit_extension": "unlimited"},
                        {"max_credit_limit_extension": None},
                        {"character_count": 1000}, {"character_limit": None}]:
            with self.subTest(updates=updates):
                client = FakeClient(self.row)
                client.subscription.update(updates)
                with self.assertRaises(ea.AudioError):
                    ea.generate(client, self.row, "v1", self.root, self.evidence, 200, True)
                self.assertFalse(any(method == "POST" for method, _ in client.calls))

    def test_generation_uses_fixed_model_logging_and_exact_authored_text(self):
        record = ea.generate(self.client, self.row, "v1", self.root, self.evidence, 200, True)
        posts = [route for method, route in self.client.calls if method == "POST"]
        self.assertEqual(len(posts), 1)
        self.assertIn("enable_logging=true", posts[0])
        self.assertIn("output_format=mp3_44100_128", posts[0])
        self.assertEqual(self.client.body, {"text": self.row["text"], "model_id": ea.MODEL})
        self.assertEqual(record["status"], "provider_matched")
        self.assertEqual(record["paid_at_generation"], "contemporaneous_paid_plan_snapshots_not_payment_receipt")
        self.assertEqual(self.audio.read_bytes(), MP3)

    def test_verified_reuse_rechecks_provider_without_second_post(self):
        ea.generate(self.client, self.row, "v1", self.root, self.evidence, 200, True)
        self.client.calls.clear()
        record = ea.generate(self.client, self.row, "v1", self.root, self.evidence, 200, True)
        self.assertTrue(record["reused"])
        self.assertFalse(record["paid_request_sent"])
        self.assertTrue(all(method == "GET" for method, _ in self.client.calls))

    def test_post_timeout_retains_pending_and_blocks_duplicate(self):
        client = FakeClient(self.row, fail_post=True)
        with self.assertRaisesRegex(ea.AudioError, "Unknown transport"):
            ea.generate(client, self.row, "v1", self.root, self.evidence, 200, True)
        pending = ea.read_json(ea.evidence_path(self.evidence, self.row))
        self.assertEqual(pending["status"], "pending")
        count = len(client.calls)
        with self.assertRaisesRegex(ea.AudioError, "pending"):
            ea.generate(client, self.row, "v1", self.root, self.evidence, 200, True)
        self.assertEqual(len(client.calls), count)
        client.fail_post = False
        record = ea.recover(client, self.row, "h1", self.root, self.evidence)
        self.assertEqual(record["paid_at_generation"], "unverified",
                         "later current-plan data cannot reconstruct the missing generation-time snapshot")
        self.assertEqual(sum(method == "POST" for method, _ in client.calls), 1)

    def test_missing_optional_history_header_can_be_recovered_using_get(self):
        client = FakeClient(self.row, header=False)
        with self.assertRaisesRegex(ea.AudioError, "no history-item-id"):
            ea.generate(client, self.row, "v1", self.root, self.evidence, 200, True)
        record = ea.recover(client, self.row, "h1", self.root, self.evidence)
        self.assertEqual(record["status"], "provider_matched")
        self.assertEqual(sum(method == "POST" for method, _ in client.calls), 1)

    def test_recovery_rejects_wrong_voice_or_generation_time(self):
        client = FakeClient(self.row, header=False)
        with self.assertRaises(ea.AudioError):
            ea.generate(client, self.row, "v1", self.root, self.evidence, 200, True)
        client.history["voice_id"] = "v2"
        with self.assertRaisesRegex(ea.AudioError, "voice"):
            ea.recover(client, self.row, "h1", self.root, self.evidence)
        client.history["voice_id"] = "v1"
        client.history["date_unix"] = 1
        with self.assertRaisesRegex(ea.AudioError, "predates"):
            ea.recover(client, self.row, "h1", self.root, self.evidence)

    def test_racing_evidence_change_does_not_send_second_post(self):
        original = ea.subscription_snapshot
        def racing(client):
            result = original(client)
            ea.write_json(ea.evidence_path(self.evidence, self.row),
                          {"status": "provider_matched", "other_process_completed": True})
            return result
        with mock.patch.object(ea, "subscription_snapshot", side_effect=racing):
            with self.assertRaisesRegex(ea.AudioError, "changed during preflight"):
                ea.generate(self.client, self.row, "v1", self.root, self.evidence, 200, True)
        self.assertFalse(any(method == "POST" for method, _ in self.client.calls))

    def test_unsafe_ids_and_missing_keys_never_become_network_requests(self):
        for value in [None, "../other", "id?key=secret", "https://other"]:
            with self.assertRaises(ea.AudioError):
                ea.safe_id(value)
        with self.assertRaisesRegex(ea.AudioError, "missing"):
            ea.Client(None)


class AdvancedAudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scripts = ea.load_scripts(scope="advanced")

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="advanced-audio-", dir=ROOT / ".cache")
        self.addCleanup(cleanup_fixture, self.temp)
        self.root = Path(self.temp.name)
        (self.root / "site" / "audio").mkdir(parents=True)
        for name in ["english", "japanese", "recordings", "foundations"]:
            (self.root / "site" / (name + ".js")).write_bytes((ROOT / "site" / (name + ".js")).read_bytes())
        self.row = next(iter(self.scripts.values()))
        self.audio = self.root / "site" / "audio" / (self.row["id"] + ".mp3")
        self.evidence = self.root / ".cache" / "eleven-audio"

    def test_advanced_inventory_shares_one_script_across_its_questions(self):
        self.assertEqual(len(self.scripts), 10)
        self.assertEqual(sum(len(q["question_ids"]) for q in self.scripts.values()), 26)
        self.assertEqual({course: sum(course in q["courses"] for q in self.scripts.values())
                          for course in ["toeic", "toefl", "jlpt"]}, {"toeic": 4, "toefl": 4, "jlpt": 2})
        self.assertEqual(len({q["text"] for q in self.scripts.values()}), 10)
        for row in self.scripts.values():
            self.assertEqual(row["id"], "advanced-" + ea.sha(row["text"].encode("utf-8"))[:24])
        self.assertEqual(len(ea.load_scripts(scope="all")), 31)

    def test_selected_advanced_plan_and_generate_dry_run_never_create_client(self):
        with mock.patch.object(ea, "Client", side_effect=AssertionError("network")):
            for command in ["plan", "generate"]:
                result = ea.main([command, "--id", self.row["id"], "--voice-id", "v1"])
                self.assertEqual(result["text"], self.row["text"])
                self.assertFalse(result["paid_request_sent"])

    def test_missing_or_invalid_clip_keeps_fallback_and_valid_clip_binds_all_references(self):
        self.assertEqual(ea.build_bindings(self.root), [])
        self.audio.write_bytes(b"not an mp3")
        self.assertEqual(ea.build_bindings(self.root), [])
        self.audio.write_bytes(MP3)
        bindings = ea.build_bindings(self.root)
        self.assertEqual(len(bindings), 1)
        self.assertTrue(bindings[0]["attribution_required"])
        self.assertEqual(bindings[0]["question_ids"], self.row["question_ids"])
        records = self.root / "site" / "recordings.js"
        original = records.read_text(encoding="utf-8")
        updated = ea.recording_bindings_source(original, bindings)
        self.assertEqual(ea.recording_bindings_source(updated, bindings), updated, "Build tail is idempotent")
        self.assertEqual(original.split('/* BEGIN GENERATED ADVANCED AUDIO */')[0].rstrip(),
                         updated.split('/* BEGIN GENERATED ADVANCED AUDIO */')[0].rstrip())
        records.write_text(updated, encoding="utf-8")
        js = """
const fs=require('fs'),vm=require('vm'),window={MALSSI_COURSES:[{id:'topik',levels:Array.from({length:6},()=>({items:[]}))}]};
for(const name of ['english','japanese','recordings'])vm.runInNewContext(fs.readFileSync('site/'+name+'.js','utf8'),{window});
process.stdout.write(JSON.stringify(window.MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items))
 .filter(q=>q.advancedPaper&&q.kind==='listen').map(q=>({id:q.id,recording:q.recording,credit:q.audioAttributionRequired}))));
"""
        rows = json.loads(subprocess.run(["node", "-e", js], cwd=self.root, capture_output=True, check=True).stdout)
        bound = [q for q in rows if q.get("recording")]
        self.assertEqual({q["id"] for q in bound}, set(self.row["question_ids"]))
        self.assertTrue(all(q["recording"] == self.row["id"] and q["credit"] for q in bound))
        # A stale binding must never play the old audio for an edited script.
        changed = dict(bindings[0], text="a different script")
        records.write_text(ea.recording_bindings_source(original, [changed]), encoding="utf-8")
        rows = json.loads(subprocess.run(["node", "-e", js], cwd=self.root, capture_output=True, check=True).stdout)
        self.assertFalse(any(q.get("recording") for q in rows))
        # Every selected exam question must bind when all ten unique files exist.
        for row in self.scripts.values():
            (self.root / "site" / "audio" / (row["id"] + ".mp3")).write_bytes(MP3)
        all_bindings = ea.build_bindings(self.root)
        self.assertEqual(len(all_bindings), 10)
        records.write_text(ea.recording_bindings_source(original, all_bindings), encoding="utf-8")
        rows = json.loads(subprocess.run(["node", "-e", js], cwd=self.root, capture_output=True, check=True).stdout)
        expected = {qid: row["id"] for row in self.scripts.values() for qid in row["question_ids"]}
        self.assertEqual({q["id"]: q.get("recording") for q in rows}, expected)
        self.assertEqual(len(rows), 26)

    def test_live_quiz_render_uses_recorded_or_device_audio_and_conditional_credit(self):
        js = """
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const host={URL,window:{wordViews:()=>({}),addEventListener:()=>{}},location:{protocol:'file:',href:'file:///E:/fixture.html'},
 document:{documentElement:{dataset:{}},querySelector:()=>null},localStorage:{getItem:()=> 'light'}};
const source=fs.readFileSync('site/ui.js','utf8').replace('window.MalssiUI = { render };','window.MalssiUI = { render, renderQuiz:quiz };');
vm.runInNewContext(source,host);
const state={course:{id:'toeic',lang:'en-US',name:'TOEIC'},
 question:{id:'advanced-test',kind:'listen',prompt:'Choose a response',audio:'Original source stays hidden.',options:['a','b','c','d']},
 run:{mode:'exam',paper:'A',position:0,length:1}};
const render=()=>host.window.MalssiUI.renderQuiz(state);
const fallback=render();assert.ok(fallback.includes('data-action="speak"'));assert.ok(!fallback.includes('<audio '));
state.question.recording='advanced-clip';
const attributed=render();assert.ok(attributed.includes('audio/advanced-clip.mp3'));assert.ok(attributed.includes('elevenlabs.io'));
state.question.audioAttributionRequired=false;
const paid=render();assert.ok(paid.includes('<audio '));assert.ok(!paid.includes('elevenlabs.io'));
assert.ok(!paid.includes('Original source stays hidden.'));assert.ok(!paid.includes('원문 보기'));
host.window.portableAudio={'advanced-clip':'data:audio/mpeg;base64,SUQz'};
assert.ok(render().includes('data:audio/mpeg;base64,SUQz'));
process.stdout.write('AUDIO_RENDER_OK');
"""
        result = subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr.decode("utf-8", errors="replace"))
        self.assertEqual(result.stdout.decode(), "AUDIO_RENDER_OK")

    def test_attribution_omission_requires_paid_generation_and_operator_confirmation(self):
        self.audio.write_bytes(MP3)
        client = FakeClient(self.row)
        ea.verify(client, self.row, "h1", self.root, self.evidence)
        self.assertTrue(ea.build_bindings(self.root, hide_paid_attribution=True)[0]["attribution_required"],
                        "Historical provider matching alone is not paid-generation proof")
        client.history["voice_id"] = "v2"
        # The historical clip may be much older than the replacement.
        client.history["date_unix"] -= 3600
        ea.generate(client, self.row, "v2", self.root, self.evidence, self.row["input_characters"], True)
        self.assertTrue(ea.build_bindings(self.root)[0]["attribution_required"], "Agreement confirmation remains explicit")
        self.assertFalse(ea.build_bindings(self.root, hide_paid_attribution=True)[0]["attribution_required"])
        self.audio.write_bytes(MP3 + b"changed")
        self.assertTrue(ea.build_bindings(self.root, hide_paid_attribution=True)[0]["attribution_required"],
                        "Changed bytes invalidate the claim")


if __name__ == "__main__":
    unittest.main(verbosity=2)
