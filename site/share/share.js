const channel = document.querySelector("#channel"), destination = document.querySelector("#destination");
const output = document.querySelector("#output"), message = document.querySelector("#status");
function update() {
  const url = new URL("https://study.studioyeolmae.com/");
  const [source, medium, content] = channel.value.split(",");
  const campaign = destination.value, lang = {hangul:"ko",english:"en",jlpt:"ja","picture-ko":"ko","picture-en":"en","picture-ja":"ja","flash-ja":"ja","basics-en":"en"}[campaign];
  if (lang) { url.searchParams.set("lang",lang); url.hash = campaign === "hangul" ? "pictures" : campaign.startsWith("picture-") ? "picturecards" : campaign === "flash-ja" ? "flash" : campaign === "basics-en" ? "basics" : "home"; }
  for (const [key,value] of Object.entries({source,medium,campaign,content})) url.searchParams.set("utm_"+key,value);
  output.value = url.href; message.textContent = "";
}
channel.onchange = destination.onchange = update;
document.querySelector("#copy").onclick = async () => {
  try { await navigator.clipboard.writeText(output.value); message.textContent="주소를 복사했어요."; }
  catch { output.focus(); output.select(); message.textContent="선택한 주소를 복사해 주세요."; }
};
update();
