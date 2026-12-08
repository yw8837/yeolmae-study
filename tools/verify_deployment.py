"""Compare the deployed app with the exact assets from this checkout, bypassing its service worker."""
import os
from hashlib import sha256
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "https://study.studioyeolmae.com/"
SITE = Path(__file__).resolve().parents[1] / "site"


def verify():
    files = {p.relative_to(SITE).as_posix(): sha256(p.read_bytes()).hexdigest()
             for p in SITE.rglob("*") if p.is_file()}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=(None if os.getenv("MALSSI_BROWSER_CHANNEL")=="headless-shell" else os.getenv("MALSSI_BROWSER_CHANNEL","msedge")))
        page = browser.new_page(service_workers="block")
        page.goto(BASE)
        actual = page.evaluate("""async files => {
          const pairs = await Promise.all(files.map(async name => {
            const response = await fetch(name === "index.html" ? "./" : name, {cache: "no-store"});
            if (!response.ok) throw Error(name + " returned " + response.status);
            const digest = await crypto.subtle.digest("SHA-256", await response.arrayBuffer());
            return [name, Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("")];
          }));
          return Object.fromEntries(pairs);
        }""", list(files))
        browser.close()
    changed = [name for name in files if files[name] != actual.get(name)]
    if changed:
        raise RuntimeError("Files differ from the local release: " + ", ".join(changed))
    print(f"DEPLOYED_ASSETS_OK {len(files)} files at {BASE}")


if __name__ == "__main__":
    verify()
