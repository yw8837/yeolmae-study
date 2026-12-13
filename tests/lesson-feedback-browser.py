"""Portable replacements for the beginner-help and production Aside REPL scenarios."""
from browser import BROWSER_CHANNEL, sync_playwright, serving, expect, wait_until

def learner(page):
    return page.evaluate("studyCloudLocal.snapshot().profiles[0]")

def beginners(page, base):
    for language in ("en","ko","ja"):
        page.goto(base+"?lang="+language+"#home")
        page.locator(".lesson-invite [data-action=start]").click()
        for i in range(3):
            choices=page.locator("[data-answer]")
            expect(choices.first).to_be_visible()
            expect(page.locator(".question-meta")).to_contain_text(f"{i+1} / 3")
            before=learner(page)
            run=before["run"]
            assert run["position"]==i and not run.get("grade"), run
            assert len(run["queue"])==3 and run["practice"]["shortRound"]
            item=page.evaluate("""id=>MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items)).find(q=>q.id===id)""",run["queue"][i])
            expect(page.locator(".lesson-example")).to_have_count(int(language=="en" or i==0))
            page.locator(".question-help summary").click()
            expect(page.locator(".question-help")).to_contain_text(item["lessonHelp"]["hint"])
            assert learner(page)["answered"]==before["answered"]
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            answer=run["options"].index(item["options"][0])
            pick=(answer+1)%len(run["options"]) if i==0 else answer
            if item["id"]=="english-2":
                expect(page.locator(".lesson-example")).to_contain_text("I am happy.")
                pick=run["options"].index("are")
            choices.nth(pick).click()
            expect(page.locator(".answer-feedback")).to_be_visible()
            if pick!=answer:
                expect(page.locator(".choice-explanation")).to_have_text(item["lessonHelp"]["choiceNotes"][run["options"][pick]])
                expect(page.locator(".feedback-example")).to_have_count(1)
            if item["id"]=="english-2":
                expect(page.locator(".answer-feedback")).to_contain_text("You are kind.")
            page.locator("[data-action=next]").click()
        expect(page.locator(".result-page h1")).to_have_text("한 판 마쳤어요")

def production(page,base):
    for course,index in [("toefl",i) for i in range(4)]+[("korean",2),("topik",2)]:
        language="en" if course=="toefl" else "ko"
        page.goto(base+"?lang="+language+"#papers")
        expect(page.locator("[data-production]")).to_have_count(16 if language=="en" else 18)
        group=page.locator(f'[data-production-course="{course}"] details').nth(index)
        group.locator("summary").click()
        task=group.locator("[data-production]").first
        key=task.get_attribute("data-production")
        task.click()
        expect(page.locator(".page-quiz")).to_be_visible()
        run=learner(page)["run"]
        assert run["queue"]==[key] and run["mode"]=="lesson" and not run.get("deadline") and not run.get("paper")
        expect(page.locator("[role=timer]")).to_have_count(0)
        notes=page.locator(".speaking-notes summary")
        if notes.count(): notes.click()
        page.locator("#response-draft").fill("Practice response")
        wait_until(page,"studyCloudLocal.snapshot().profiles[0].run.draft==='Practice response'")
        page.reload()
        expect(page.locator("#response-draft")).to_have_value("Practice response")
        expect(page.locator("#sample-response")).to_have_count(0)
        page.locator("[data-action=reveal]").click()
        expect(page.locator("#sample-response")).to_be_visible()
        assert page.locator(".model-answer li").count()>=3
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator("[data-action=self-yes]").click()
        page.locator("[data-action=next]").click()
        expect(page.locator(".result-page")).to_be_visible()
        result=learner(page)["result"]
        assert result["length"]==1 and result["practice"]["production"]==key and not result.get("paper")
        page.locator("[data-go=home]:visible").first.click()
        page.locator("[data-go=papers]:visible").first.click()
        expect(page.locator(".page-papers")).to_be_visible()
    page.set_viewport_size(dict(width=1280,height=800))
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

if __name__=="__main__":
    with serving() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for exercise in [beginners,production]:
            page=browser.new_page(viewport=dict(width=320,height=740))
            page.set_default_timeout(6000)
            exercise(page,base)
            page.context.close()
        browser.close()
        print("LESSON_FEEDBACK_OK 9 beginner questions, 6 untimed advanced responses")
