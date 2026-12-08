const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {runInNewContext} = require("node:vm");
const code = readFileSync(require.resolve("../site/install.js"), "utf8");
function device(navigator = {}) {
  const events = new EventTarget();
  const display = Object.assign(new EventTarget(), {matches: false});
  const window = {};
  runInNewContext(code, {navigator, window, matchMedia: () => display,
    addEventListener: events.addEventListener.bind(events)});
  return {app: window.MalssiInstall, events};
}
(async () => {
  assert.equal(device({platform:"MacIntel", maxTouchPoints:5}).app.state(), "ios");
  assert.equal(device({userAgent:"Android"}).app.state(), "android");
  const {app, events} = device();
  const history = [];
  const unsubscribe = app.listen(state => history.push(state));
  for (const outcome of ["dismissed","accepted"]) {
    let prompted = 0;
    const event = Object.assign(new Event("beforeinstallprompt", {cancelable:true}), {
      prompt() { prompted++; }, userChoice: Promise.resolve({outcome})
    });
    events.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
    assert.equal(app.state(), "prompt");
    const result = app.prompt();
    assert.equal(await app.prompt(), "unavailable");
    assert.equal(await result, outcome);
    assert.equal(prompted, 1);
  }
  events.dispatchEvent(new Event("appinstalled"));
  assert.equal(app.state(), "installed");
  assert.equal(history.at(-1), "installed");
  unsubscribe();
  console.log("INSTALL_EVENTS_OK");
})().catch(error => {console.error(error); process.exitCode = 1;});
