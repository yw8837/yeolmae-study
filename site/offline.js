if (location.protocol !== "file:" && window.isSecureContext && "serviceWorker" in navigator) {
  let previous = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const hadVersion = Boolean(previous);
    previous = navigator.serviceWorker.controller;
    const onStartScreen = (["", "#lobby"].includes(location.hash) && document.querySelector(".study-entry"))
      || (location.hash === "#home" && document.querySelector(".page-home"));
    if (hadVersion && previous && onStartScreen && !document.activeElement?.matches("input, textarea, select, [contenteditable=true]")) {
      location.reload();
    }
  });
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(() => {}));
}
