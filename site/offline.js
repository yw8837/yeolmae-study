if (location.protocol !== "file:" && window.isSecureContext && "serviceWorker" in navigator) {
  let previous = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const hadVersion = Boolean(previous);
    previous = navigator.serviceWorker.controller;
    if (hadVersion && previous && ["", "#lobby"].includes(location.hash) && document.querySelector(".study-entry")) {
      location.reload();
    }
  });
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
