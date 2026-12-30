"""Come back twice starting at /, with no account or seeded progress."""
import sys
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone

from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until

LIVE = "https://study.studioyeolmae.com/"
# Local noon. The first cafe order on this day is tea, then water and milk.
START = datetime(2026, 12, 3, 3, tzinfo=timezone.utc)
KANA = dict(zip("あいうえおかきくけこさしすせそ",
                "a i u e o ka ki ku ke ko sa shi su se so".split(), strict=True))


def check(browser, url):
    ctx = browser.new_context(viewport={"width": 360, "height": 740}, has_touch=True,
                              is_mobile=True, locale="ko-KR", timezone_id="Asia/Seoul",
                              reduced_motion="reduce", service_workers="block")
    errors = []

    def anonymous(route):
        if route.request.method != "GET" or not route.request.url.endswith("/api/account"):
            errors.append("Unexpected API request")
            return route.abort()
        route.fulfill(json={"user": None, "providers": {},
                            "access": {"plan": "free", "billingEnabled": False}})

    ctx.route("**/api/**", anonymous)
    ctx.add_init_script("""window.clips = [];
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
          this.muted = true;
          this.addEventListener("ended", () => {
            clips.push(new URL(this.src).pathname.split("/").pop().split(".")[0]);
          }, {once:true});
          return play.call(this);
        };""")
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(17000)
    page.set_default_navigation_timeout(80000)
    page.clock.set_fixed_time(START)
    find = page.locator
    tag = ("live-" if url == LIVE else "local-") + browser.browser_type.name
    out = ROOT / "output" / "three-days" / tag
    out.mkdir(parents=True, exist_ok=True)

    def snapshot():
        return page.evaluate("""() => {
            const data = studyCloudLocal.snapshot();
            if (studyCloudLocal.ownerKey() || data.profiles.length !== 1) throw Error("not isolated");
            return data.profiles[0];
        }""")

    def capture(label):
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), label
        page.screenshot(path=out / (label + ".png"), animations="disabled")

    def home(day):
        page.goto("about:blank")
        page.clock.set_fixed_time(START + timedelta(days=day - 1))
        page.goto(url)
        expect(find("#trial-round .primary")).to_be_visible()
        assert page.url == url and page.evaluate("scrollY === 0")
        ja = find(".desk-tabs [data-lang=ja]")
        if day == 1:
            ja.tap()
        else:
            expect(find("#trial-round .desk-meta")).to_contain_text(f"{day-1}/20묶음 완료")
        expect(ja).to_have_attribute("aria-pressed", "true")
        assert len(snapshot().get("days") or []) == day - 1
        capture(f"{day}-start")

    def intro():
        find("#trial-round .starter-letters").tap()
        lesson = find("foundation-reading")
        action = lesson.locator("[data-foundation-try]")
        for items, wrong, right in [(["あ", "さ", "あさ"], "사", "아"),
                                    (["め", "あめ", "か", "かさ"], "비", "우산")]:
            sounds = lesson.locator(".kana-demo .alphabet-sounds button")
            expect(sounds).to_have_count(len(items))
            for i, sound in enumerate(items):
                button = sounds.nth(i)
                expect(button).to_have_attribute("data-sound", sound)
                n = page.evaluate("clips.length")
                button.tap()
                wait_until(page, "n => clips.length > n", arg=n)
            for answer in (wrong, right):
                action.tap()
                lesson.locator("[data-kana-prompt]").tap()
                lesson.get_by_role("button", name=answer, exact=True).tap()
                if answer == wrong:
                    expect(lesson.locator(".kana-difference button")).to_have_count(2)
            lesson.locator("[data-foundation-next]").tap()
        expect(lesson.locator(".corrections article")).to_have_count(2)
        assert not snapshot().get("days")
        lesson.get_by_role("button", name="글자표에서 연습하기", exact=True).tap()

    def letters(day):
        table = find("study-letters")
        expect(table).to_have_attribute("data-code", "ja")
        expect(table.locator("[name=letter-set]")).to_have_value(str(day - 1))
        table.locator("[data-recall=forward]").tap()
        seen = []
        for _ in range(6 if day == 1 else 5):
            prompt = table.locator(".letter-prompt").inner_text()
            choices = table.locator("[data-pick-letter]")
            labels = choices.all_inner_texts()
            index = labels.index(KANA[prompt])
            if day == 1 and not seen:
                index = (index + 1) % len(labels)
            seen.append(prompt)
            choices.nth(index).tap()
            table.locator("[data-next-letter]").tap()
        assert set(seen[:5]) == set(list(KANA)[(day - 1) * 5:day * 5]), seen
        if day == 1:
            assert seen[-1] == seen[0], seen
        assert len(snapshot().get("days") or []) == day - 1
        table.locator("[data-finish-letters]").tap()
        expect(find(".page-home .lesson-position")).to_contain_text(f"{day}/")
        current = snapshot()
        assert current["days"] == [(START + timedelta(days=i)).date().isoformat() for i in range(day)]
        assert current["foundation"]["ja"] == [f"0-{i}" for i in range(day)]
        find(".masthead .wordmark").tap()
        expect(find("#trial-round .primary")).to_be_visible()
        goal = "목표 달성" if day == 3 else f"{day} / 3일"
        expect(find(".journal-goal .study-week")).to_contain_text(goal)
        capture(f"{day}-group")

    def cafe():
        def ear(name):
            return find(f'.listening [data-ear="{name}"]')

        find('[data-listen-start="shelf"]').tap()
        ear("counter").tap()
        rows = page.evaluate("CounterLines.ja")
        ear("order-start").tap()
        for i, drink in enumerate(("水", "水", "牛乳")):
            order = page.get_by_role("button", name=drink + " 고르기", exact=True)
            expect(order).to_be_enabled(timeout=18000)
            order.tap()
            expect(ear("order-next")).to_be_visible()
            if i == 0:
                capture("1-wrong")
            ear("order-next").tap()
        score = find(".ear-sheet h2")
        expect(score).to_contain_text("3개 중 2개")
        expect(ear("order-retry")).to_contain_text("틀린 1개만")
        before = snapshot()
        assert before["counterDays"]["ja0"]["picks"] == [0, 0, 2]
        start = page.evaluate("clips.length")
        ear("order-retry").tap()
        expect(ear("order-answer").first).to_be_enabled(timeout=24000)
        # The prompt and both options must finish. Locate tea by audio, not position.
        clips = page.evaluate("start => clips.slice(start)", start)
        pair = [row["sound"].split("/")[-1] for row in rows[:2]]
        assert len(clips) == 3 and set(clips[1:]) == set(pair), clips
        ear("order-answer").nth(clips[1:].index(pair[1])).tap()
        expect(score).to_have_text("다시 듣고 맞혔어요")
        ear("order-next").tap()
        expect(score).to_contain_text("3개 중 2개")
        capture("1-corrected")
        page.get_by_role("button", name="여기서 마치기", exact=True).tap()
        expect(find("#trial-round")).to_be_visible()
        assert snapshot() == before

    try:
        home(1)
        intro()
        letters(1)
        cafe()
        for day, expected in ((2, "か행"), (3, "さ행")):
            home(day)
            start = find("#trial-round .primary")
            expect(start).to_contain_text(expected)
            start.tap()
            letters(day)
        page.reload()
        expect(find("#trial-round .primary")).to_be_visible()
        final = snapshot()
        assert len(final["days"]) == 3 and len(final["foundation"]["ja"]) == 3
        assert not errors, errors
        print("THREE_DAYS_OK", tag, "one missed kana, cafe 2/3 + retry 1/1, no extra day, next sets and weekly goal")
    finally:
        ctx.close()


if __name__ == "__main__":
    with (nullcontext(LIVE) if "--live" in sys.argv else serving()) as base, sync_playwright() as pw:
        browser = (pw.webkit.launch() if "--webkit" in sys.argv
                   else pw.chromium.launch(channel=BROWSER_CHANNEL, args=["--mute-audio"]))
        try:
            check(browser, base)
        finally:
            browser.close()
