"""Compare the deployed app with the exact assets from this checkout, bypassing its service worker."""
import os
from urllib.parse import urlsplit, parse_qs, urlencode
from hashlib import sha256
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "https://study.studioyeolmae.com/"
SITE = Path(__file__).resolve().parents[1] / "site"


def verify():
    files = {p.relative_to(SITE).as_posix(): sha256(p.read_bytes()).hexdigest()
             for p in SITE.rglob("*") if p.is_file() and p.name not in {"_headers", "_redirects"}}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=(None if os.getenv("MALSSI_BROWSER_CHANNEL")=="headless-shell" else os.getenv("MALSSI_BROWSER_CHANNEL","msedge")))
        page = browser.new_page(service_workers="block")
        home = page.goto(BASE)
        assert home.status == 200 and page.url == BASE
        page.locator(".page-lobby #trial-round .traveler").wait_for()
        assert page.url == BASE
        assert "script-src 'self'" in home.headers["content-security-policy"]
        assert "payment=()" in home.headers["permissions-policy"]
        assert home.headers["x-frame-options"]=="DENY"
        assert home.headers["x-content-type-options"]=="nosniff"
        api=page.request
        for alias in ("lobby", "lobby/", "home", "home/"):
            redirected=api.get(BASE+alias, max_redirects=0)
            assert redirected.status in (301, 302, 307, 308) and redirected.headers["location"] in ("/", BASE), alias
        page.goto(BASE+"#lobby")
        page.wait_for_url(BASE)
        page.locator(".page-lobby #trial-round .primary").wait_for()
        print("LIVE_MAIN_OK root, language illustration, legacy paths and bookmark")
        account=api.get(BASE+"api/account")
        assert account.headers["cache-control"]=="no-store"
        assert account.json()=={"access":{"plan":"free","billingEnabled":False},"providers":{"google":True,"kakao":True},"user":None}
        for provider,host in [("google","accounts.google.com"),("kakao","kauth.kakao.com")]:
            path=BASE+"api/auth/"+provider
            response=api.get(path,max_redirects=0)
            assert response.status==303
            target=urlsplit(response.headers["location"])
            assert target.scheme=="https" and target.hostname==host
            params=parse_qs(target.query)
            assert params["redirect_uri"]==[path+"/callback"] and params["state"]
            if provider=="kakao":
                assert params["prompt"]==["select_account"]
            # No sign-in or consent. Simulate a declined prompt in this isolated browser.
            assert any(c["name"]=="__Host-flow" and c["secure"] and c["httpOnly"]
                       for c in page.context.cookies(BASE))
            query=urlencode({"state":params["state"][0],"error":"access_denied"})
            denied=api.get(path+"/callback?"+query,max_redirects=0)
            assert denied.status==303 and denied.headers["location"]=="/?account=cancelled#account"
            assert not any(c["name"]=="__Host-flow" for c in page.context.cookies(BASE))
            assert api.get(BASE+"api/account").json()["user"] is None
        print("LIVE_ENTRY_OK static headers, free guest, Google/Kakao redirect destinations and simulated cancel")
        actual = page.evaluate("""async files => {
          // Keep concurrency low even when the collection of audio clips grows.
          const result = {};
          let cursor = 0;
          async function worker() {
            while (cursor < files.length) {
              const name = files[cursor++];
              const response = await fetch(name === "index.html" ? "./" : name, {cache: "no-store"});
              if (!response.ok) throw Error(name + " returned " + response.status);
              const digest = await crypto.subtle.digest("SHA-256", await response.arrayBuffer());
              result[name] = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
            }
          }
          await Promise.all(Array.from({length: 8}, worker));
          return result;
        }""", list(files))
        browser.close()
    changed = [name for name in files if files[name] != actual.get(name)]
    if changed:
        # Keep the mismatching digests so later checks can distinguish a prior
        # deployment from an unrelated response, even after the edge updates.
        details = [f"{name} (local {files[name]}, live {actual.get(name, 'missing')})" for name in changed]
        raise RuntimeError("Files differ from the local release: " + ", ".join(details))
    print(f"DEPLOYED_ASSETS_OK {len(files)} files at {BASE}")


if __name__ == "__main__":
    verify()
