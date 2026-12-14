"""Check Korean lessons, vocabulary, legacy-language switching and saved progress."""
import sys
from playwright.sync_api import sync_playwright, expect
from browser import serving, BROWSER_CHANNEL

def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width":320,"height":700})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.set_default_timeout(5000)
        page.set_default_navigation_timeout(45000)
        page.goto(base+"?lang=ko#home")
        expect(page.locator(".wordmark")).to_have_text("열매스터디")
        expect(page.locator('[data-lang=ko]')).to_have_attribute("aria-pressed","true")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        count = page.evaluate("""() => {
          const levels=MALSSI_COURSES.find(c=>c.id==='korean').levels;
          const items=levels.flatMap(l=>l.items);
          for (const q of items) {
            if (!q.prompt || !q.explain || (q.options ? new Set(q.options).size!==4 : !(q.criteria?.length && q.model))) throw Error(q.id);
          }
          if (new Set(items.map(q=>q.id)).size!==items.length || levels.length!==7) throw Error('course structure');
          return items.length;
        }""")
        if page.locator('[data-begin-answer]').count():
            page.locator('[data-begin-answer]').first.click()
        else:
            page.locator('[data-action=start]:visible').first.click()
            page.locator('[data-answer]').first.click()
        for lang in ['en','ja','ko']:
            page.locator('[data-lang='+lang+']').click()
            expect(page.locator('[data-lang='+lang+']')).to_have_attribute('aria-pressed','true')
        page.reload()
        expect(page.locator('[data-lang=ko]')).to_have_attribute("aria-pressed","true")
        page.locator('[data-go=words]:visible').first.click()
        page.locator('#word-level').select_option("6")
        expect(page.locator('#word-input')).to_be_visible()
        page.locator('[data-unknown]').click()
        page.reload()
        page.locator('[data-go=courses]:visible').first.click()
        expect(page.locator('[data-course=korean]')).to_have_count(7)
        page.locator('[data-course=korean][data-level="6"]').click()
        # A pending lesson opens a confirmation. Wait for the course change
        # before looking for its start button or closing the browser.
        expect(page.locator('.page-home')).to_be_visible()
        if page.locator('[data-action=start]:visible').count():
            page.locator('[data-action=start]:visible').first.click()
            expect(page.locator('.page-quiz')).to_be_visible()
        assert not errors,errors
        browser.close()
        print('KOREAN_OK',count,'items, 7 levels, vocabulary, language-switch and reload')
if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as base: verify(base)
