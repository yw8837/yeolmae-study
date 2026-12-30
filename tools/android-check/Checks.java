package kr.yeolmae.disposable.studyqa;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.webkit.WebView;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/** Exercise a fresh WebView with Android pointer input. Never read a learner profile. */
public final class Checks extends Instrumentation {
    private final String root = "https://study.studioyeolmae.com/";
    private Probe probe;
    private WebView web;
    private String step = "start";
    private String observer;

    private boolean slowNetwork, launchTest;
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        slowNetwork = args != null && "stall".equals(args.getString("network"));
        launchTest = args != null && "launch".equals(args.getString("network"));
        start();
    }

    private void report(String text) {
        Bundle b = new Bundle();
        b.putString("check", text);
        sendStatus(1, b);
    }

    private String read(String expression) throws Exception {
        return read(expression, 12);
    }

    private String read(String expression, int timeoutSeconds) throws Exception {
        ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> {
            if (probe.rendererExit == null)
                web.evaluateJavascript(expression, v -> result.offer(v == null ? "null" : v));
        });
        long deadline = SystemClock.uptimeMillis() + timeoutSeconds * 1000L;
        do {
            if (probe.rendererExit != null) throw new AssertionError("WebView renderer " + probe.rendererExit);
            String value = result.poll(500, TimeUnit.MILLISECONDS);
            if (value != null) return value;
        } while (SystemClock.uptimeMillis() < deadline);
        throw new AssertionError("No WebView response");
    }

    private void warmup() throws Exception {
        // First startup creates the renderer. Isolate this from navigation and input timing.
        step = "start empty WebView renderer";
        long started = SystemClock.uptimeMillis();
        runOnMainSync(() -> web.loadUrl("about:blank"));
        if (!"true".equals(read("typeof document==='object'", 150))) {
            throw new AssertionError("Cannot evaluate an empty document");
        }
        report("Renderer ready in " + (SystemClock.uptimeMillis() - started) + " ms");
    }

    private void until(String predicate) throws Exception {
        long until = SystemClock.uptimeMillis() + 40000;
        do {
            if ("true".equals(read("Boolean(" + predicate + ")"))) return;
            SystemClock.sleep(120);
        } while (SystemClock.uptimeMillis() < until);
        throw new AssertionError("Condition not met");
    }

    // onPageFinished can arrive before WebView has a frame ready. Keep both
    // milestones inside the same 90-second navigation deadline.
    private void awaitFrame(long deadline) {
        int document = probe.pageCount;
        ArrayBlockingQueue<Long> frames = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> web.postVisualStateCallback(document, new WebView.VisualStateCallback() {
            @Override public void onComplete(long requestId) {
                frames.offer(requestId);
            }
        }));
        while (SystemClock.uptimeMillis() < deadline) {
            if (probe.rendererExit != null) throw new AssertionError("WebView renderer " + probe.rendererExit);
            Long frame = frames.poll();
            if (frame != null && frame == document) return;
            SystemClock.sleep(100);
        }
        throw new AssertionError("No drawable frame");
    }

    private void visit(String suffix, String ready) throws Exception {
        step = suffix.isEmpty() ? "open public root" : "open " + suffix;
        long started = SystemClock.uptimeMillis();
        int count = probe.pageCount;
        boolean reload = "true".equals(read("location.origin+location.pathname+location.search!=="
            + JSONObject.quote((root + suffix).split("#", 2)[0])));
        runOnMainSync(() -> {
            probe.pageError = 0;
            web.loadUrl(root + suffix);
        });
        // Do not queue script evaluation against a disappearing document.
        // Hash-only navigation may not cause a new document to finish.
        if (reload) {
            while (probe.pageCount == count && probe.pageError == 0
                    && SystemClock.uptimeMillis() - started < 90000) SystemClock.sleep(160);
            if (probe.pageError != 0) throw new AssertionError("WebView page error " + probe.pageError);
            if (probe.pageCount == count) throw new AssertionError("No public page finish");
            report(step + " page finished in " + (SystemClock.uptimeMillis() - started) + " ms");
            awaitFrame(started + 90000);
            report(step + " frame ready in " + (SystemClock.uptimeMillis() - started) + " ms");
        }
        String visitStep = step;
        step = visitStep + " main content";
        until("location.origin==='https://study.studioyeolmae.com' && document.readyState!=='loading' && document.querySelector("
            + JSONObject.quote(ready) + ")");
        step = visitStep + " width";
        until("document.documentElement.scrollWidth <= innerWidth");
        step = visitStep + " observe playback";
        // Observe the real player without replacing audio, the user gesture requirement or autoplay policy.
        read(observer);
        until("!!window.qaPlayback");
        report(visitStep + " CSS width " + read("innerWidth"));
    }

    private void awaitWindow() throws InterruptedException {
        long deadline = SystemClock.uptimeMillis() + 15000;
        boolean[] ready = new boolean[1];
        do {
            runOnMainSync(() -> ready[0] = web.isShown() && web.hasWindowFocus());
            if (ready[0]) return;
            if (probe.rendererExit != null) throw new AssertionError("WebView renderer " + probe.rendererExit);
            Thread.sleep(120);
        } while (SystemClock.uptimeMillis() < deadline);
        throw new AssertionError("Test window is hidden or unfocused");
    }

    private void press(String selector) throws Exception {
        step = "tap " + selector;
        awaitWindow();
        String select = "document.querySelector(" + JSONObject.quote(selector) + ")";
        until(select + "?.offsetHeight>0");
        read(select + ".scrollIntoView({block:'center',behavior:'instant'})");
        // The layout coordinates can change before the native hit-test surface.
        awaitFrame(SystemClock.uptimeMillis() + 12000);
        until("(()=>{const e=" + select + ",r=e.getBoundingClientRect();"
            + "return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()");
        JSONArray xy = new JSONArray(read("(()=>{const r=" + select + ".getBoundingClientRect();"
            + "return [(r.x+r.width/2)/innerWidth,(r.y+r.height/2)/innerHeight]})()"));
        int[] pos = new int[2], size = new int[2];
        runOnMainSync(() -> {
            web.getLocationOnScreen(pos);
            size[0] = web.getWidth();
            size[1] = web.getHeight();
        });
        float x = pos[0] + size[0] * (float) xy.getDouble(0);
        float y = pos[1] + size[1] * (float) xy.getDouble(1);
        awaitWindow();
        long down = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent e = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0);
            try {
                sendPointerSync(e);
            } finally {
                e.recycle();
            }
            if (action == MotionEvent.ACTION_DOWN) SystemClock.sleep(80);
        }
    }

    private double play(String selector, String paths) throws Exception {
        return play(selector, paths, 0.3, 5.0);
    }

    private double play(String selector, String paths, double minSeconds, double maxSeconds) throws Exception {
        int n = Integer.parseInt(read("qaPlayback.count()"));
        press(selector);
        step = "audio " + paths;
        String playback = "qaPlayback.result(" + n + ",[" + paths + "])";
        until(playback);
        JSONObject ended = new JSONObject(read(playback));
        double seconds = ended.getDouble("seconds");
        if (!(seconds > minSeconds && seconds < maxSeconds)) throw new AssertionError("Audio duration");
        report("audio " + ended.getString("path") + " via " + ended.getString("route") + " ended " + seconds);
        return seconds;
    }

    private void kanaStarters() throws Exception {
        String[][] words = {{"あ", "さ", "あさ"}, {"め", "あめ", "か", "かさ"}};
        String[][] clips = {{"/kana/3042", "/kana/3055", "/voices/core-ja0-233"},
                {"/kana/3081", "/voices/core-ja0-280", "/kana/304b", "/voices/core-ja0-155"}};
        String[] prompt = {"あさ", "かさ"};
        String[] target = {"'/voices/core-ja0-233.mp3'", "'/voices/core-ja0-155.mp3'"};
        String[][] contrast = {{"あ", "さ"}, {"かさ", "あめ"}};
        String[][] pair = {{clips[0][0], clips[0][1]}, {clips[1][3], clips[1][1]}};
        String locked = "document.querySelectorAll('[data-foundation-pick]:disabled').length===3";
        for (int lesson = 0; lesson < words.length; lesson++) {
            for (int n = 0; n < words[lesson].length; n++) {
                play(".kana-demo [data-sound='" + words[lesson][n] + "']", "'" + clips[lesson][n] + ".mp3'");
            }
            press("[data-foundation-try]");
            until(locked + " && !document.querySelector('[data-kana-text] strong').textContent");
            play("[data-kana-prompt]", target[lesson]);
            until("document.querySelectorAll('[data-foundation-pick]:enabled').length===3");
            press("[data-foundation-pick='0']");
            for (int n = 0; n < 2; n++) {
                play(".kana-difference [data-sound='" + contrast[lesson][n] + "']", "'" + pair[lesson][n] + ".mp3'");
            }
            until(locked);
            press("[data-foundation-try]");
            until(locked + " && document.querySelector('[data-foundation-pick]').dataset.foundationPick==='1'");
            press("[data-kana-text] summary");
            until("document.querySelector('[data-kana-text] strong').textContent==='" + prompt[lesson] + "'");
            press("[data-foundation-pick='1']");
            press("[data-foundation-next]");
        }
        until("document.querySelectorAll('[data-foundation-panel] .corrections article').length===2");
        report("ANDROID_KANA_INTRO_OK 7 samples, 2 prompts, 4 contrasts, two moved retries, first results retained");
    }

    private void japaneseListening() throws Exception {
        visit("?lang=ja", "[data-listen-start='shelf']");
        until("document.querySelector('#desk-level')?.value==='0'");
        press("[data-listen-start='shelf']");
        String first = "'/listen/phrase-ja0-00.mp3'";
        until("document.querySelector('[data-ear=auto]')?.getAttribute('aria-checked')==='true'");
        double baseline = play("[data-ear=scene][data-scene='0']", first);
        int index = Integer.parseInt(read("qaPlayback.count()"));
        double seconds = play("[data-ear=slow]", first);
        JSONObject slow = new JSONObject(read("qaPlayback.result(" + index + ",[" + first + "])"));
        if ("media".equals(slow.getString("route"))) {
            if (Math.abs(slow.getDouble("rate") - 0.76) > 0.005 || !slow.getBoolean("pitch")) {
                throw new AssertionError("Slow playback settings: " + slow);
            }
            seconds /= slow.getDouble("rate");
        }
        if (seconds < baseline * 1.2) throw new AssertionError("Slow playback did not lengthen");
        press("[data-ear=menu]");
        press("[data-ear=format][data-mode=story]");
        press("[data-ear=auto]");
        until("document.querySelector('[data-ear=auto]')?.getAttribute('aria-checked')==='false'");
        int count = Integer.parseInt(read("qaPlayback.count()"));
        press("[data-ear=story][data-scene='0']");
        until("document.querySelectorAll('[data-ear=story-pick]').length===3");
        if (count != Integer.parseInt(read("qaPlayback.count()"))) throw new AssertionError("Quiet mode");
        play("[data-ear=story-part][data-i='1']", "'/listen/phrase-ja0-01.mp3'");
        press("[data-ear=story-pick][data-i='0']");
        until("document.querySelector('[data-ear=story-submit]').disabled");
        press("[data-ear=story-help]");
        until("document.querySelectorAll('.meaning-lines li').length===3");
        press("[data-ear=story-submit]");
        until("!!document.querySelector('.meaning-evidence')");
        play("[data-ear=story-key]", "'/listen/phrase-ja0-02.mp3'");
        press("[data-ear=story-spell]");
        until("document.querySelectorAll('.ear-bank button').length>=4");
        until("document.querySelector('.ear-position').textContent.includes('한 문장')");
        play("[data-ear=play]", "'/listen/phrase-ja0-02.mp3'");
        report("ANDROID_FOCUS_LINE_OK evidence only, isolated sentence");
        report("ANDROID_SCENE_LISTEN_OK quiet, isolated segments and evidence; normal=" +
                baseline + " slow=" + seconds);
    }

    private void cafeOrder() throws Exception {
        // The preceding evidence check left automatic playback off.
        press("[data-ear=menu]");
        press("[data-ear=counter]");
        play("[data-ear=order-sample][data-i='1']", "'/voices/core-ja0-301.mp3'");
        press("[data-ear=order-stage][data-i='1']");
        press("[data-ear=order-start]");
        until("document.querySelectorAll('[data-ear=order-pick]:disabled').length===3");
        play("[data-ear=order-play]", "'/orders/order-ja-11.mp3'");
        until("document.querySelectorAll('[data-ear=order-pick]:enabled').length===3");
        press("[data-ear=order-pick][data-i='2']");
        until("document.querySelector('.counter-cup.incorrect b span')?.textContent==='牛乳'");
        until("document.querySelector('.counter-cup.correct b span')?.textContent==='水'");
        until("document.querySelector('.counter-line mark')?.textContent==='お水だけ'");
        play("[data-ear=order-served][data-i='0']", "'/voices/deck-ja-n5-01.mp3'");
        press("[data-ear=order-next]");
        press("[data-ear=order-read]");
        until("!!document.querySelector('.counter-line')");
        press("[data-ear=order-pick][data-i='1']");
        until("document.querySelector('.counter-why')?.textContent.includes('じゃなくて')");
        press("[data-ear=order-next]");
        play("[data-ear=order-play]", "'/orders/order-ja-18.mp3'");
        press("[data-ear=order-pick][data-i='2']");
        press("[data-ear=order-next]");
        String firstScore = "document.querySelector('.ear-cheer h2')?.textContent.includes('2개 중 1개')";
        until(firstScore);
        press("[data-ear=order-retry]");
        until("document.querySelectorAll('[data-ear=order-answer]:disabled').length===2");
        until("!document.querySelector('.counter-table,.counter-line')");
        play("[data-ear=order-careful]", "'/orders/order-ja-11.mp3'");
        String water = "'/voices/deck-ja-n5-01.mp3'";
        String milk = "'/voices/core-ja0-304.mp3'";
        int index = Integer.parseInt(read("qaPlayback.count()"));
        play("[data-ear=order-sound][data-i='0']", water + "," + milk);
        boolean waterFirst = new JSONObject(read("qaPlayback.result(" + index + ",[" + water + "," + milk + "])"))
                .getString("path").equals("/voices/deck-ja-n5-01.mp3");
        until("document.querySelectorAll('[data-ear=order-answer]:disabled').length===2");
        play("[data-ear=order-sound][data-i='1']", waterFirst ? milk : water);
        until("document.querySelectorAll('[data-ear=order-answer]:enabled').length===2");
        press("[data-ear=order-answer][data-i='" + (waterFirst ? 0 : 1) + "']");
        until("document.querySelector('.counter-cup.correct b span')?.textContent==='水'");
        press("[data-ear=order-next]");
        until(firstScore);
        until("document.querySelector('.counter-receipt strong')?.textContent==='다시 맞힘'");
        press("[data-ear=order-text-retry]");
        until("document.querySelectorAll('[data-ear=order-pick]:disabled').length===3");
        play("[data-ear=order-play]", "'/orders/order-ja-15.mp3'");
        press("[data-ear=order-pick][data-i='0']");
        press("[data-ear=order-next]");
        until(firstScore);
        until("document.querySelectorAll('.counter-receipt strong')[1]?.textContent==='듣고 확인'");
        press("[data-ear=exit]");
        press(".desk-links [data-go=records]");
        until("document.querySelector('.sound-record [data-stage]')?.textContent.includes('2개 듣고 1개 정답')");
        press(".sound-record [data-stage='1']");
        until("document.querySelector('[data-ear=order-stage][aria-pressed=true]')?.dataset.i==='1'");
        press("[data-ear=order-result]");
        until(firstScore);
        report("ANDROID_COUNTER_HISTORY_OK text retry, saved first score, stage reopened");
        report("ANDROID_COUNTER_OK separate tea and water, negative cue, wrong cup and transcript");
        report("ANDROID_COUNTER_PAIR_OK sound-only wrong answer, two complete clips, unchanged first score");
    }

    private void speakAfterListening() throws Exception {
        // This is still the disposable test WebView. Never request OS microphone access.
        press("[data-ear=menu]");
        press("[data-ear=format][data-mode=pieces]");
        press("[data-ear=scene][data-scene='0']");
        String[][] lines = {{"すみません", "おちゃを", "ください"}, {"これは", "あまいですか"},
                            {"では", "これを", "ひとつください"}};
        for (int j = 0; j < lines.length; j++) {
            play("[data-ear=play]", "'/listen/phrase-ja0-0" + j + ".mp3'");
            for (String tile : lines[j]) {
                int i = Integer.parseInt(read("Array.from(document.querySelectorAll('.ear-bank button'))" +
                    ".findIndex(el=>el.textContent===" + JSONObject.quote(tile) + ")"));
                if (i < 0) throw new AssertionError("Missing phrase tile");
                press("[data-ear=tile][data-i='" + i + "']");
            }
            until("!!document.querySelector('[data-ear=check]:enabled')");
            press("[data-ear=check]");
            if (j == 0) {
                until("Array.from(document.querySelectorAll('.ear-diff mark'),el=>el.textContent)" +
                      ".join('|')==='みず|ちゃ'");
                until("document.querySelector('.ear-diff div:first-child dd')?.textContent==='すみません、おみずをください。'");
                report("ANDROID_EXACT_CORRECTION_OK changed kana only, shared particles unmarked");
                until("document.querySelectorAll('.ear-coach .ear-part').length===1 && " +
                      "document.querySelector('.ear-coach .ear-part').textContent==='おみずを'");
                play(".ear-coach [data-ear=part]", "'/listen/parts/cue-ja-001.mp3'");
                until("document.querySelector('.ear-coach .ear-tip').textContent.includes('물')");
                until("document.querySelector('[data-ear=contrast]').offsetHeight===0");
                press("[data-ear=show-other]");
                until("document.querySelector('[data-ear=contrast]').textContent.includes('おちゃを')");
                play("[data-ear=contrast]", "'/listen/parts/cue-ja-008.mp3'");
                press("[data-ear=show-other]");
                until("document.querySelector('[data-ear=contrast]').offsetHeight===0");
                report("ANDROID_CONTRAST_OK isolated optional choice, no second submission");
            }
            press("[data-ear=next]");
        }
        String score = "document.querySelector('.ear-cheer h2')?.textContent.includes('첫 답 2 / 3')";
        until(score);
        press(".ear-known>summary");
        press(".ear-known .ear-result-row summary");
        String parts = ".ear-known .ear-result-row details[open] [data-ear=part]";
        until("document.querySelectorAll(" + JSONObject.quote(parts) + ").length===2");
        play(parts + "[data-i='0']", "'/listen/parts/cue-ja-003.mp3'");
        play(parts + "[data-i='1']", "'/listen/parts/cue-ja-004.mp3'");
        until("document.querySelector(" + JSONObject.quote(parts + "[aria-pressed=true]") +
                ")?.textContent==='あまいですか'");
        until(score);
        report("ANDROID_PARTS_OK missed group only, both parts of known line, same first score");
        press("[data-ear=recite][data-i='1']");
        until("document.querySelector('#ear-target')?.textContent===''");
        play("[data-ear=recite-slow]", "'/listen/phrase-ja0-01.mp3'");
        press("[data-ear=reveal-line]");
        until("document.querySelector('#ear-target p')?.textContent==='これはあまいですか？'");
        press("[data-ear=back-line]");
        until(score);
        press("[data-ear=exit]");
        until("document.querySelector('.sound-record [data-listen-start=pieces]')?.textContent.includes('3개 듣고 2개 정답')");
        report("ANDROID_RECITE_OK three touch sentences, hidden answer, reveal and unchanged first score");
    }

    private void wordListening() throws Exception {
        // Solve from the clip that actually ended, never the preview position.
        visit("?lang=ja", "[data-listen-start='shelf']");
        press("[data-listen-start='shelf']");
        until("document.querySelector('.ear-level select')?.value==='0'");
        until("document.querySelector('.ear-level select').offsetHeight>=44");
        until("document.querySelector('[data-ear=auto]')?.getAttribute('aria-checked')==='false'");
        press("[data-ear=words]");
        String cards = "Array.from(document.querySelectorAll('.ear-glance strong'),e=>e.textContent)";
        until(cards + ".length===5");
        JSONArray lesson = new JSONArray(read(cards + ".map(term=>{"
            + "const e=GradedVocab.deck('ja',0).find(d=>d.term===term);"
            + "return {term,gloss:e.meaning,path:new URL(WordSounds.clip(e.reading||term,'ja')).pathname};})"));
        JSONArray paths = new JSONArray(), terms = new JSONArray();
        for (int i=0; i<5; i++) {
            JSONObject item=lesson.getJSONObject(i);
            paths.put(item.getString("path"));
            terms.put(item.getString("term"));
        }
        String choices = paths.toString();
        boolean different=false;
        boolean[] visited=new boolean[5];
        press("[data-ear=ask]");
        for (int i=0; i<5; i++) {
            until("document.querySelectorAll('[data-ear=choice]').length===3");
            until("document.querySelector('[data-ear=check]').disabled");
            int begin=Integer.parseInt(read("qaPlayback.count()"));
            play("[data-ear=play]", choices.substring(1,choices.length()-1));
            int key=Integer.parseInt(read(choices+".indexOf(qaPlayback.result("+begin+","+choices+").path)"));
            if (key<0 || key>=5 || visited[key]) throw new AssertionError("Unexpected repeated word");
            visited[key]=true;
            different |= key != i;
            JSONObject item=lesson.getJSONObject(key);
            int at=Integer.parseInt(read("Array.from(document.querySelectorAll('[data-ear=choice]'))"
                + ".findIndex(e=>e.textContent.trim()==="+JSONObject.quote(item.getString("gloss"))+")"));
            if (at<0) throw new AssertionError("Missing meaning of heard word");
            press("[data-ear=choice][data-i='" + at + "']");
            until("!!document.querySelector('[data-ear=check]:enabled')");
            press("[data-ear=check]");
            until("document.querySelector('.ear-term strong')?.textContent==="+JSONObject.quote(item.getString("term")));
            until("!!document.querySelector('[data-ear=next]:enabled')");
            press("[data-ear=next]");
        }
        if (!different) throw new AssertionError("Question order reproduced preview order");
        until("document.querySelector('.ear-cheer h2')?.textContent.includes('첫 답 5 / 5')");
        press("[data-ear=more]");
        until(cards + ".length===5 && " + cards + ".every(t=>!"+terms+".includes(t))");
        wordPair(cards);
        press("[data-ear=exit]");
        report("ANDROID_WORD_LISTEN_OK five heard words in a new order and five distinct next words");
    }

    // Use the following batch, leaving the completed 5/5 score in place.
    private void wordPair(String cards) throws Exception {
        String saved = "JSON.stringify(studyCloudLocal.snapshot().profiles[0].listenPractice)";
        String original = read(saved);
        String entries = cards + ".map(term=>{"
            + "const e=GradedVocab.deck('ja',0).find(d=>d.term===term);"
            + "return {term,meaning:e.meaning,path:new URL(WordSounds.clip(e.reading||term,'ja')).pathname};})";
        String lesson = read(entries);
        String choices = read(lesson + ".map(w=>w.path)");
        int start = Integer.parseInt(read("qaPlayback.count()"));
        press("[data-ear=ask]");
        play("[data-ear=play]", choices.substring(1,choices.length()-1));
        String path = "qaPlayback.result(" + start + "," + choices + ").path";
        int other = Integer.parseInt(read("Array.from(document.querySelectorAll('[data-ear=choice]'))"
            + ".findIndex(b=>b.textContent.trim()!==" + lesson + ".find(w=>w.path===" + path + ").meaning)"));
        if (other<0) throw new AssertionError("Missing second option");
        press("[data-ear=choice][data-i='" + other + "']");
        press("[data-ear=check]");
        until("document.querySelectorAll('[data-ear=compare-word]').length===2");
        String pair = read("Array.from(document.querySelectorAll('.ear-term strong'),"
            + "el=>" + lesson + ".find(w=>w.term===el.textContent))");
        JSONArray words = new JSONArray(pair);
        String first = words.getJSONObject(0).getString("path");
        String second = words.getJSONObject(1).getString("path");
        if (first.equals(second) || !"true".equals(read(path + "===" + JSONObject.quote(first)))) throw new AssertionError("Wrong pair");
        play("[data-ear=compare-word][data-i='1']", JSONObject.quote(second));
        play("[data-ear=compare-word][data-i='0']", JSONObject.quote(first));

        int i = Integer.parseInt(read("qaPlayback.count()"));
        press("[data-ear=compare-slow]");
        String result = "qaPlayback.split(" + i + "," + JSONObject.quote(first) + "," + JSONObject.quote(second) + ")";
        until(result);
        int gap = new JSONObject(read(result)).getInt("gap");
        if (gap<350) throw new AssertionError("Too close together " + gap);
        until("document.querySelector('[data-ear=compare-slow]').getAttribute('aria-pressed')==='false'");

        int which = Integer.parseInt(read("qaPlayback.count()"));
        play("[data-ear=sound-match]", JSONObject.quote(first) + "," + JSONObject.quote(second));
        String heard = "qaPlayback.result(" + which + "," + pair + ".map(w=>w.path)).path";
        String term = pair + ".find(w=>w.path===" + heard + ").term";
        int answer = Integer.parseInt(read("Array.from(document.querySelectorAll('[data-ear=match-pick] strong'))"
            + ".findIndex(e=>e.textContent===" + term + ")"));
        if (answer<0) throw new AssertionError("Played term not offered");
        press("[data-ear=match-pick][data-i='" + answer + "']");
        until("document.querySelector('.ear-heard strong')?.textContent===" + term);
        until("document.querySelector('.ear-cheer h2')?.textContent==='맞혔어요!'");
        press("[data-ear=match-back]");
        press("[data-ear=next]");
        until("document.querySelector('.ear-position')?.textContent==='2 / 5'");
        if (!original.equals(read(saved))) throw new AssertionError("Practice changed score");
        report("ANDROID_WORD_PAIR_OK both words, slow gap_ms=" + gap + ", optional listening kept score");
    }

    private void openQuietPicture(String control) throws Exception {
        int n = Integer.parseInt(read("qaPlayback.count()"));
        press(control);
        until("document.querySelector('.picture-sounds [role=status]')?.textContent.includes('누르면')");
        until("document.querySelectorAll('.picture-sounds [data-meaning]:disabled').length===3");
        if (n != Integer.parseInt(read("qaPlayback.count()"))) throw new AssertionError("Automatic clue in quiet mode");
    }

    private void pictureListen() throws Exception {
        visit("?lang=ja#picturecards", "[data-action=startPictureRound]");
        String butterfly = "'/picture-lines/card-ja-butterfly-word.mp3'";
        String hat = "'/voices/core-ja0-159.mp3'";
        String umbrella = "'/picture-lines/card-ja-umbrella-word.mp3'";
        String book = "'/voices/deck-ja-n5-02.mp3'";
        String track = butterfly + "," + hat + "," + umbrella;
        String choices = "Array.from(document.querySelectorAll('[data-picture-choice]'),e=>e.textContent.trim())";
        String progress = "(()=>{const p=studyCloudLocal.snapshot().profiles[0];"
            + "return [p.answered,p.correct,p.xp,p.sessions,p.pictureCards.rounds.ja.correctCount]})()";
        press("[data-action=startPictureRound]");
        until("document.querySelector('.picture-noun .picture-term')?.textContent==='蝶'");
        play("[data-picture-voice=word]", butterfly);
        play("[data-picture-voice=example]", "'/picture-lines/card-ja-butterfly.mp3'", 1.3, 3.5);
        int previous = -1;
        for (int i = 0; i < 4; i++) {
            String term = new String[]{"蝶", "帽子", "傘", "蝶"}[i];
            if (i < 3) {
                until("document.querySelector('.picture-study .picture-term')?.textContent===" + JSONObject.quote(term));
                if (i == 2) play("[data-picture-voice=word]", umbrella);
                press("[data-action=tryPictureCard]");
            }
            until(choices + ".includes(" + JSONObject.quote(term) + ")");
            int at = Integer.parseInt(read(choices + ".indexOf(" + JSONObject.quote(term) + ")"));
            if (i == 0) {
                previous = at;
                at = Integer.parseInt(read(choices + ".indexOf('本')"));
                if (at < 0) throw new AssertionError("Missing book choice");
                play("[data-picture-voice='" + at + "']", book);
                until(choices + ".length===3 && !document.querySelector('.picture-card-feedback')");
            } else if (i == 3) {
                if (at == previous || !"true".equals(read(choices + ".includes('本')")))
                    throw new AssertionError("Retry did not move the target and preserve the mistaken book");
            }
            press("[data-picture-choice='" + at + "']");
            if (i == 0) {
                play("[data-picture-voice=mine]", book);
            } else {
                until("document.querySelector('.picture-card-feedback h2')?.textContent.includes('찾았어요')");
            }
            press("[data-action=nextPictureCard]");
        }
        until("document.querySelector('.picture-round-result')?.textContent.includes('처음에 2개')");
        String before = read(progress);
        String used = "";
        for (int i = 0; i < 3; i++) {
            int n = Integer.parseInt(read("qaPlayback.count()"));
            openQuietPicture(i == 0 ? ".picture-ear" : "[data-ear-next]");
            play(".picture-sounds .voca-audio", track);
            JSONObject end = new JSONObject(read("qaPlayback.result(" + n + ",[" + track + "])"));
            String sound = end.getString("path");
            String tile = sound.contains("butterfly") ? "나비" : sound.contains("umbrella") ? "우산" : "모자";
            if (used.contains(tile)) throw new AssertionError("Repeated bonus target");
            used += tile;
            until("document.querySelectorAll('.picture-sounds [data-meaning]:enabled').length===3");
            press(".picture-sounds [data-meaning]:enabled:has(.tile-" + tile + ")");
            until("!!document.querySelector('.picture-sounds .ear-hit') && !document.querySelector('.picture-sounds .ear-miss')");
        }
        press("[data-ear-next]");
        until("document.querySelector('.picture-sounds h2')?.textContent.includes('3개 중 3개')");
        press(".picture-sounds [data-close]");
        until("!document.querySelector('.picture-sounds') && document.querySelector('.picture-ear')");
        if (!before.equals(read(progress))) throw new AssertionError("Bonus changed the original result");
        report("ANDROID_PICTURE_BONUS_OK 8 finished clips, corrected the book, three blind matches and first score retained");

        String clues = "'/picture-lines/riddle-ja-butterfly.mp3','/picture-lines/riddle-ja-hat.mp3',"
            + "'/picture-lines/riddle-ja-umbrella.mp3'";
        int start = Integer.parseInt(read("qaPlayback.count()"));
        openQuietPicture(".picture-riddle");
        double baseline = play(".riddle-game .voca-audio", clues, 0.8, 7.5);
        String path = new JSONObject(read("qaPlayback.result(" + start + ",[" + clues + "])")).getString("path");
        String tile = path.contains("butterfly") ? "나비" : path.contains("umbrella") ? "우산" : "모자";
        String answer = tile.equals("나비") ? butterfly : tile.equals("우산") ? umbrella : hat;
        String other = tile.equals("나비") ? "모자" : "나비";
        String line = JSONObject.quote(path);
        until("document.querySelectorAll('.riddle-game [data-meaning]:enabled').length===3 && "
            + "!document.querySelector('.riddle-line,.riddle-answer')");
        int slowStart = Integer.parseInt(read("qaPlayback.count()"));
        double spoken = play("[data-slow-clue]", line, 0.8, 10.0);
        JSONObject slow = new JSONObject(read("qaPlayback.result(" + slowStart + ",[" + line + "])"));
        if ("media".equals(slow.getString("route"))) {
            if (!slow.getBoolean("pitch")) throw new AssertionError("Riddle pitch changed");
            spoken /= slow.getDouble("rate");
        }
        if (spoken < baseline * 1.2) throw new AssertionError("No slower riddle");
        String good = ".riddle-game [data-meaning]:has(.tile-" + tile + ")";
        String pos = "document.querySelector(" + JSONObject.quote(good) + ").dataset.meaning";
        String slot = read(pos);
        press(".riddle-game [data-meaning]:has(.tile-" + other + ")");
        until("!!document.querySelector('.riddle-line mark') && !!document.querySelector('.riddle-game .ear-miss')");
        play(".riddle-answer", answer);
        play(".riddle-game .voca-compare:not(.riddle-answer)", other.equals("나비") ? butterfly : hat);
        press("[data-ear-next]");
        openQuietPicture("[data-ear-replay]");
        play(".riddle-game .voca-audio", line, 0.8, 7.5);
        until("document.querySelectorAll('.riddle-game [data-meaning]:enabled').length===3");
        if (slot.equals(read(pos))) throw new AssertionError("Riddle repeated the same position");
        press(good);
        until("!!document.querySelector('.riddle-game .ear-hit') && !document.querySelector('.riddle-game .ear-miss')");
        press("[data-ear-next]");
        until("document.querySelector('.riddle-game')?.textContent.includes('첫 시도 0 / 1개')");
        press(".riddle-game [data-close]");
        until("!document.querySelector('.riddle-game')");
        if (!before.equals(read(progress))) throw new AssertionError("Riddle changed the first score");
        report("ANDROID_RIDDLE_OK 5 finished clips, quiet mode, slow clue, both words and one retry with the first score");
    }

    private void n1Readings() throws Exception {
        // The HTML select is a native popup in WebView. Set only the topic,
        // then type the entire answer on the site's own phone keyboard.
        read("(()=>{const e=document.querySelector('#word-level');"
            + "e.value='4';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
        until("document.querySelector('#word-answer')?.dataset.id==='deck-ja-n1-01'");
        press("[data-kana-open]");
        String partial = "";
        for (String letter : new String[]{"い", "き", "さ", "つ"}) {
            press("[data-kana='" + letter + "']");
            partial += letter;
            until("document.querySelector('#word-input').value===" + JSONObject.quote(partial)
                + " && document.querySelector('.kana-board output')?.textContent===" + JSONObject.quote(partial));
        }
        press("[data-kana-close]");
        until("!document.querySelector('.kana-board')");
        press("#word-answer [type=submit]");
        until("document.querySelector('.word-head h2')?.textContent==='経緯'"
            + " && document.querySelector('.word-feedback-status')?.textContent.includes('정답')"
            + " && Array.from(document.querySelectorAll('.jp-audio'),e=>e.textContent.trim()).join(',')==='けいい,いきさつ'");
        play(".jp-audio[data-reading-index='0']", "'/voices/deck-ja-n1-01.mp3'");
        play(".jp-audio[data-reading-index='1']", "'/voices/read-ja-023.mp3'");
        until("document.querySelector('.jp-allowed')?.textContent==='두 읽기 모두 정답'");
        play("[data-word-feedback] [data-action=hearExample]", "'/voices/usage-ja-048.mp3'", 3.0, 9.0);
        report("ANDROID_N1_READINGS_OK two readings and an example after kana input");
    }

    private void youngKorean() throws Exception {
        visit("?lang=ko", "#trial-round .primary");
        until("document.querySelector('#desk-level')?.value==='0'");
        play("#trial-round .primary", "'young/사과'");
        until("document.querySelector('.graded-term h2')?.textContent==='사과'");
        SystemClock.sleep(400);
        if (!"1".equals(read("qaPlayback.count()"))) throw new AssertionError("Unexpected extra word");
        play("button.graded-picture, .graded-picture[role='button']", "'young/사과'");
        play(".graded-term [data-graded='sound']", "'young/사과'");
        play("[data-graded='syllable'][data-value='0']", "'young/사'");
        play("[data-graded='syllable'][data-value='1']", "'young/과'");
        int n = Integer.parseInt(read("qaPlayback.count()"));
        press("[data-graded='split']");
        step = "separate 사 and 과";
        String split = "qaPlayback.split(" + n + ")";
        until(split);
        JSONObject parts = new JSONObject(read(split));
        int gap = parts.getInt("gap");
        if (gap < 295 || parts.getDouble("first") < 0.3 || parts.getDouble("second") < 0.3) {
            throw new AssertionError("Syllable lengths or pause: " + parts);
        }
        until("!document.querySelector('[data-graded=syllable].is-playing')");
        report("ANDROID_YOUNG_KO_OK first=" + parts.getDouble("first") + " second=" +
                parts.getDouble("second") + " gap_ms=" + gap);
    }

    /** Use the first three pictures on this disposable profile. No imported progress. */
    private void koreanShadows() throws Exception {
        visit("?lang=ko#graded", ".graded-phase-teach");
        until("document.querySelector('.graded-term h2')?.textContent==='사과'");
        String auto = "[data-graded=auto]";
        until("document.querySelector('[data-graded=auto]')?.hasAttribute('aria-pressed')");
        if ("true".equals(read("document.querySelector('[data-graded=auto]').getAttribute('aria-pressed')==='true'")))
            press(auto);
        until("document.querySelector('[data-graded=auto]')?.getAttribute('aria-pressed')==='false'");
        for (String word : new String[]{"바나나", "포도"}) {
            press("[data-graded=next]");
            until("document.querySelector('.graded-term h2')?.textContent===" + JSONObject.quote(word));
            play(".graded-term [data-graded=sound]", "'young/" + word + "'");
        }
        press("[data-graded=next]");
        for (String word : new String[]{"사과", "바나나", "포도"}) {
            String answer = ".graded-emoji[data-value='ko/" + word + "']";
            until("document.querySelector(" + JSONObject.quote(answer) + ")?.disabled");
            play(".young-replay", "'young/" + word + "'");
            press(answer + ":enabled");
            until("!!document.querySelector('.graded-feedback')");
            press("[data-graded=next]");
        }
        until("!!document.querySelector('.young-result [data-shadow]')");
        String record = "studyCloudLocal.snapshot()";
        String first = read(record);
        int begin = Integer.parseInt(read("qaPlayback.count()"));
        press(".young-result [data-shadow]");
        int missedAt = -1;
        String missed = "";
        for (int i = 0; i < 4; i++) {
            until("!!document.querySelector('.shadow-question') && document.querySelectorAll('[data-picture-id]').length===3");
            JSONObject info = new JSONObject(read("(()=>{const id=document.querySelector('[data-recall-id]').dataset.recallId,"
                + "choices=[...document.querySelectorAll('[data-picture-id]')].map(e=>e.dataset.pictureId);"
                + "return {id, at:choices.indexOf(id), size:new Set(choices).size}})()"));
            int at = info.getInt("at");
            String id = info.getString("id");
            if (at < 0 || info.getInt("size") != 3 || !id.matches("ko/(사과|바나나|포도)"))
                throw new AssertionError("Invalid picture choices");
            String answer = "[data-picture-id='" + id + "']";
            String name = id.substring(3);
            if (i == 0) {
                missed = id;
                missedAt = at;
                press("[data-picture-id]:not(" + answer + ")");
                until("document.querySelector('.recall-picture-cue span')?.textContent===" + JSONObject.quote(name));
            } else if (i == 1) {
                if (Integer.parseInt(read("qaPlayback.count()")) != begin) throw new AssertionError("Unexpected narration");
                play("[data-recall-audio]", "'young/" + name + "'");
            } else if (i == 2) {
                press("[data-recall-picture-hint]");
                until("document.querySelector('.recall-picture-cue span')?.textContent===" + JSONObject.quote(name));
            } else if (!id.equals(missed) || at == missedAt) {
                throw new AssertionError("Wrong item or same position on retry");
            }
            press(answer);
            until("document.querySelector('.recall-solved h3')?.textContent===" + JSONObject.quote(name));
            press("[data-recall-next]");
            if (i == 2) press("[data-recall-retry]");
        }
        until("document.querySelector('[data-recall-summary]') && !document.querySelector('[data-recall-retry]')");
        press("[data-recall-close]");
        until("!document.querySelector('dialog.recall-game[open]')");
        if (Integer.parseInt(read("qaPlayback.count()")) != begin + 1 || !first.equals(read(record)))
            throw new AssertionError("Unexpected sound or changed record");
        report("ANDROID_SHADOW_OK three shapes, manual name, color, one moved retry and unchanged profile");
    }

    /** One new installation and one return visit. No sign-in and no submitted answer. */
    private void measureStart() throws Exception {
        for (String phase : new String[]{"first", "return"}) {
            step = "start " + phase;
            int pages = probe.pageCount;
            long until = SystemClock.uptimeMillis() + 100000;
            runOnMainSync(() -> {
                probe.launchScript = "window.qaLaunch={};" + observer;
                // The app consumes ?lang=ja and pushes #graded when the lesson opens.
                web.loadUrl(root + "?lang=ja");
            });
            while (probe.launchScript != null && probe.pageError == 0 && SystemClock.uptimeMillis() < until)
                SystemClock.sleep(50);
            if (probe.launchScript != null || probe.pageError != 0) throw new AssertionError("No new public document");
            step = "start " + phase + " first actionable control";
            while (SystemClock.uptimeMillis() < until && !"true".equals(read("!!window.qaLaunch?.button")))
                SystemClock.sleep(60);
            if (!"true".equals(read("!!window.qaLaunch?.button"))) throw new AssertionError("No visible start");
            press("#trial-round .primary");
            step = "start " + phase + " lesson";
            until("window.qaLaunch?.lesson > window.qaLaunch?.tap");
            report("ANDROID_FIRST_LESSON " + phase + " " + read("window.qaLaunch"));
            step = "start " + phase + " offline installation";
            long installEnd = SystemClock.uptimeMillis() + 120000;
            while (SystemClock.uptimeMillis() < installEnd) {
                if ("true".equals(read("!!window.qaLaunch?.offline")) && probe.pageCount != pages) break;
                SystemClock.sleep(350);
            }
            String result = read("(()=>{const n=performance.getEntriesByType('navigation')[0];"
                + "return {...qaLaunch,ttfb:Math.round(n.responseStart),load:Math.round(n.loadEventEnd),"
                + "cached:!!n.workerStart,protocol:n.nextHopProtocol,state:window.StudyOffline?.state(),"
                + "scripts:performance.getEntriesByType('resource').filter(e=>e.initiatorType==='script').length};})()");
            report("ANDROID_LOAD " + phase + " " + result);
            JSONObject t = new JSONObject(result);
            if (probe.pageCount == pages || !t.has("offline") || t.getInt("button") > t.getInt("tap")
                    || t.getInt("tap") >= t.getInt("lesson") || t.getInt("load") <= 0)
                throw new AssertionError("Missing startup evidence");
        }
    }

    /** Run only with -e network stall and an empty, disposable QA profile. */
    private void slowCafe() throws Exception {
        visit("?lang=ja", "[data-listen-start='shelf']");
        press("[data-listen-start='shelf']");
        press("[data-ear=auto]");
        until("document.querySelector('[data-ear=auto]')?.getAttribute('aria-checked')==='false'");
        press("[data-ear=counter]");
        press("[data-ear=order-stage][data-i='1']");
        press("[data-ear=order-start]");
        play("[data-ear=order-play]", "'/orders/order-ja-11.mp3'");
        press("[data-ear=order-pick][data-i='2']");
        until("document.querySelector('.counter-line mark')?.textContent==='お水だけ'");
        String original = "JSON.stringify(studyCloudLocal.snapshot().profiles[0].counterDays.ja1.picks)==='[2]'";
        until(original);

        step = "water first transfer";
        int index = Integer.parseInt(read("qaPlayback.count()"));
        Probe.SlowFile water = probe.slowFile = new Probe.SlowFile("deck-ja-n5-01.mp3", 1);
        String cup = "[data-ear=order-served][data-i='0']";
        press(cup);
        if (!water.entered.await(5, TimeUnit.SECONDS)) throw new AssertionError("No water request");
        press(cup);
        press(cup);
        step = "water recovery";
        String verdict = "qaPlayback.result(" + index + ",['/voices/deck-ja-n5-01.mp3'])";
        until(verdict + "?.route==='buffer'");
        report("ANDROID_WATER_HTTP " + water.events);
        long elapsed = SystemClock.elapsedRealtime() - water.first;
        if (water.calls.get() != 2 || water.released.getCount() != 1 || elapsed >= 16500) {
            throw new AssertionError("Not a live recovery: " + water.calls.get() + " requests, " + elapsed + " ms");
        }
        if (!water.released.await(18, TimeUnit.SECONDS)) throw new AssertionError("Water request still held");
        SystemClock.sleep(1200);
        until(verdict + "?.route==='buffer' && qaPlayback.unplayed(" + index + ",1) && " + original);
        report("ANDROID_STALL_WATER_OK 3 taps, 2 requests, one buffer ended in " + elapsed + " ms, score preserved");

        // Withhold BOTH requests for the next cup. Let the learner move to
        // the next question before either response has been delivered.
        step = "two tea requests";
        int teaIndex = Integer.parseInt(read("qaPlayback.count()"));
        Probe.SlowFile tea = probe.slowFile = new Probe.SlowFile("core-ja0-301.mp3", 2);
        press("[data-ear=order-served][data-i='1']");
        if (!tea.entered.await(8, TimeUnit.SECONDS)) {
            throw new AssertionError("Pending tea request count " + tea.calls.get());
        }
        press("[data-ear=order-next]");
        until("document.querySelectorAll('[data-ear=order-pick]:disabled').length===3");
        play("[data-ear=order-play]", "'/orders/order-ja-15.mp3'");
        step = "late tea must be silent";
        until("document.querySelectorAll('[data-ear=order-pick]:enabled').length===3");
        if (!tea.released.await(19, TimeUnit.SECONDS)) throw new AssertionError("Tea request still held");
        SystemClock.sleep(1200);
        report("ANDROID_TEA_HTTP " + tea.events);
        if (tea.calls.get() != 2) throw new AssertionError("Unexpected tea reload count " + tea.calls.get());
        until("qaPlayback.count()===" + (teaIndex + 2) + " && qaPlayback.unplayed(" + teaIndex + ",0) && " + original);
        report("ANDROID_STALL_NEXT_OK late tea did not play and the next order ended, first choice unchanged");
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            try (BufferedReader script = new BufferedReader(new InputStreamReader(
                    getTargetContext().getAssets().open("observe.js"), StandardCharsets.UTF_8))) {
                observer = script.lines().collect(java.util.stream.Collectors.joining("\n"));
            }
            Intent intent = new Intent(getTargetContext(), Probe.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (slowNetwork) intent.putExtra("slowCafe", true);
            probe = (Probe) startActivitySync(intent);
            web = probe.web;
            report("Android " + android.os.Build.VERSION.SDK_INT + " WebView " + WebView.getCurrentWebViewPackage().versionName);
            warmup();
            if (launchTest) {
                measureStart();
                result.putString("result", "ANDROID_LAUNCH_OK");
                finish(Activity.RESULT_OK, result);
                return;
            }
            if (slowNetwork) {
                slowCafe();
                result.putString("result", "ANDROID_STALL_OK");
                finish(Activity.RESULT_OK, result);
                return;
            }
            visit("", ".lobby-login");
            until("location.href===" + JSONObject.quote(root));
            press(".lobby-login");
            press("study-account a.login-kakao");
            step = "Kakao authorization redirect";
            long deadline = SystemClock.uptimeMillis() + 30000;
            while (!probe.kakaoHandoff && SystemClock.uptimeMillis() < deadline) SystemClock.sleep(100);
            if (!probe.kakaoHandoff) throw new AssertionError("No Kakao handoff");
            report("ANDROID_KAKAO_REDIRECT_OK");
            visit("", ".lobby-login");
            press(".lobby-login");
            press("study-account a.login-google");
            step = "Google authorization redirect";
            deadline = SystemClock.uptimeMillis() + 30000;
            while (!probe.googleHandoff && SystemClock.uptimeMillis() < deadline) SystemClock.sleep(100);
            if (!probe.googleHandoff) throw new AssertionError("No Google handoff");
            report("ANDROID_GOOGLE_REDIRECT_OK");
            youngKorean();
            japaneseListening();
            cafeOrder();
            speakAfterListening();
            wordListening();
            visit("?lang=en#basics", ".alphabet-demo");
            for (String word : new String[]{"A", "apple"}) {
                play(".alphabet-demo [data-sound='" + word + "']", "new URL(hangulAudio.clipFor('" + word + "','en')).pathname");
            }
            visit("?lang=ko#basics", "study-letters .letter-cards");
            play("study-letters [data-sound='기역']", "new URL(hangulAudio.clipFor('기역','ko')).pathname");
            visit("?lang=ja#basics", "study-letters .letter-cards [data-sound='あ']");
            play("study-letters [data-sound='あ']", "'/kana/3042.mp3'");
            kanaStarters();
            visit("?lang=ja#home", ".learner-paths > summary");
            press(".learner-paths > summary");
            press("[data-start-path='japanese']:not([data-path-mode])");
            until("document.querySelector('.kana-question-glyph')?.textContent==='あ'");
            double normal = play("[data-action='speak']", "'/kana/3042.mp3'");
            double slow = play("[data-action='speakSlow']", "'/kana/slow-3042.mp3'");
            if (slow <= normal * 1.2) throw new AssertionError("Slow audio too short");
            visit("?lang=en#words", "[data-word-voice]");
            play("[data-word-voice]", "'/voices/deck-en-book.mp3'");
            press("[data-word-round='hint']");
            until("document.querySelectorAll('[data-word-pick]').length===3");
            String selected = read("Array.from(document.querySelectorAll('[data-word-pick] b'))"
                + ".findIndex(e=>e.textContent==='book')");
            if ("-1".equals(selected)) throw new AssertionError("Missing book option");
            press("[data-word-pick='" + selected + "']");
            until("document.querySelector('.us-ipa')?.textContent==='/bʊk/'");
            play("[data-action='hearWord']", "'/voices/deck-en-book.mp3'");
            press(".ipa-key");
            until("document.querySelector('dialog.sound-guide[open] [data-part][aria-pressed=true]')?.textContent==='ʊ'");
            play("[data-pair='full']", "'/voices/pair-full.mp3'");
            play("[data-pair='fool']", "'/voices/pair-fool.mp3'");
            play("[data-sound='start']", "'/voices/pair-full.mp3','/voices/pair-fool.mp3'");
            until("document.querySelectorAll('.sound-guide [data-pair]:enabled').length===2");
            press("[data-pair='full']");
            until("document.querySelector('.sound-guide .sound-win')");
            press("[data-sound-close]");
            until("!document.querySelector('.sound-guide') && document.querySelector('.word-head h2')?.textContent==='book'");
            report("ANDROID_WORD_ROUND_AND_IPA_OK");
            visit("?lang=ja#words", "[data-word-voice]");
            play("[data-word-voice]", "'/voices/deck-ja-n5-01.mp3'");
            n1Readings();
            pictureListen();
            koreanShadows();
            result.putString("result", "ANDROID_STUDY_OK");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable failure) {
            if (web != null && probe.rendererExit == null) {
                try {
                    result.putString("playback", read("window.qaPlayback?.trace()", 3));
                } catch (Exception | AssertionError unavailable) {
                    result.putString("playback", "No trace available");
                }
            }
            if (probe != null && probe.slowFile != null)
                result.putString("requests", probe.slowFile.events.toString());
            result.putString("failedStep", step);
            result.putString("kind", failure.toString());
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
