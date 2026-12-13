(() => {
  // The app replaces this static screen on first render. Keep recovery independent
  // of the lesson scripts so a failed request cannot strand the first visitor.
  if (typeof document !== "undefined") {
    function offerRetry(message) {
      const text=document.getElementById("opening-message");
      if (!text || text.closest("[hidden]")) return;
      text.textContent=message;
      const retry=document.getElementById("opening-retry");
      retry.hidden=false;
      retry.onclick=()=>location.reload();
    }
    const slow=setTimeout(()=>offerRetry("평소보다 오래 걸리고 있어요. 연결을 확인한 뒤 다시 열 수 있어요."),7000);
    addEventListener("DOMContentLoaded",()=>{
      clearTimeout(slow);
      offerRetry("학습 화면을 열지 못했어요. 인터넷 연결을 확인해 주세요.");
    },{once:true});
  }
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
