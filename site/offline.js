// Updates stay in the background. Replacing a document can lose a lesson
// opened over the home page, a reply in progress or an unsaved preference.
(() => {
  if (location.protocol==="file:" || !window.isSecureContext || !("serviceWorker" in navigator)) return;
  const workers=navigator.serviceWorker;
  const script=new URL("./sw.js",location.href).href;
  const observed=new WeakSet();
  let registration, verified, status="pending", busy=false, timer;

  function usable() {
    return !!verified && verified===workers.controller && verified.state==="activated";
  }
  function state() {
    if (registration?.waiting?.state==="installed") return "waiting";
    if (usable()) {
      if (status==="failed") return "previous";
      return status==="ready"?"ready":"updating";
    }
    return status==="ready"?"pending":status;
  }
  function report(next) {
    status=next;
    clearTimeout(timer);
    if (next==="pending") timer=setTimeout(()=>report("slow"),15000);
    window.dispatchEvent(new Event("studyofflinechange"));
  }
  function watch(worker) {
    if (!worker || observed.has(worker) || worker.scriptURL!==script) return;
    observed.add(worker);
    function changed() {
      if (worker.state==="redundant") {
        if (!registration?.installing && !registration?.waiting) report("failed");
      } else if (worker.state==="activated") {
        // Only a worker whose install just succeeded gets this fast path.
        verified=worker;
        report("ready");
      } else if (worker.state==="installed" && registration?.active) report("ready");
      else report("pending");
    }
    worker.addEventListener("statechange",changed);
    if (worker.state!=="activated") changed();
  }
  function attach(reg) {
    if (reg!==registration) {
      registration=reg;
      reg.addEventListener("updatefound",()=>watch(reg.installing));
    }
    watch(reg.active);
    watch(reg.waiting);
    watch(reg.installing);
  }
  function checkFiles(worker,repair) {
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const timeout=setTimeout(()=>finish(false),30000);
      function finish(result) {
        clearTimeout(timeout);
        channel.port1.close();
        resolve(result);
      }
      channel.port1.onmessage=event=>finish(event.data===true);
      worker.postMessage({type:"check-study-files",repair},[channel.port2]);
    });
  }
  async function prepare(retry=false) {
    if (busy) return;
    busy=true;
    report("pending");
    try {
      const current=await workers.getRegistration("./");
      if (current?.active?.scriptURL!==script) {
        attach(await workers.register("./sw.js",{updateViaCache:"none"}));
        return;
      }
      attach(current);
      const active=current.active;
      if (active.state!=="activated") return;
      if (await checkFiles(active,retry)) verified=active;
      else verified=null;
      if (current.installing || current.waiting) return;
      if (retry || navigator.onLine!==false) await current.update();
      if (!current.installing && !current.waiting && status!=="failed") report(usable()?"ready":"failed");
    } catch {
      // Opening a working offline copy does not require an update.
      report(usable() && !retry?"ready":"failed");
    } finally {
      busy=false;
    }
  }
  window.StudyOffline={state,retry:()=>prepare(true)};
  workers.addEventListener("controllerchange",()=>{
    watch(workers.controller);
    if (usable()) report("ready");
  });
  window.addEventListener("load",()=>prepare(),{once:true});
})();
