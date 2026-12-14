/* Count a tagged arrival once, then leave a clean URL for reloads and sharing. */
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const url = new URL(location.href);
  const keys = Array.from(url.searchParams.keys()).filter(k => k.startsWith("utm_"));
  if (!keys.length) return;
  const options = {
    source: ["threads","instagram","kakao","naver","google","discord","github","newsletter","youtube","qr","qa"],
    medium: ["social","messenger","referral","organic","email","print","cpc","test"],
    campaign: ["launch","hangul","english","jlpt","picture-ko","picture-en","picture-ja","flash-ja","basics-en","qa"],
    content: ["","profile","post","story","poster","message"]
  };
  const tags = Object.fromEntries(Object.keys(options).map(key => [key,
    (url.searchParams.get("utm_" + key) || "").trim().toLowerCase()]));
  keys.forEach(key => url.searchParams.delete(key));
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl ||
      !Object.entries(tags).every(([key,value]) => options[key].includes(value))) return;
  fetch("/api/campaign-visit", {method:"POST", credentials:"omit", referrerPolicy:"no-referrer",
    keepalive:true, headers:{"Content-Type":"application/json"}, body:JSON.stringify(tags)}).catch(() => {});
})();
