(() => {
  const display = matchMedia("(display-mode: standalone)");
  const listeners = new Set();
  let pending = null;
  let installed = false;
  function state() {
    if (installed || display.matches || navigator.standalone) return "installed";
    if (pending) return "prompt";
    if (/iPad|iPhone|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
    return /Android/i.test(navigator.userAgent) ? "android" : "desktop";
  }
  function notify() {
    for (const listener of listeners) listener(state());
  }
  addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pending = event;
    notify();
  });
  addEventListener("appinstalled", () => {
    installed = true;
    pending = null;
    notify();
  });
  display.addEventListener?.("change", notify);
  window.MalssiInstall = {
    state,
    listen(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async prompt() {
      const event = pending;
      if (!event) return "unavailable";
      pending = null;
      try {
        await event.prompt();
        return (await event.userChoice).outcome;
      } catch {
        return "unavailable";
      } finally {
        notify();
      }
    }
  };
})();
