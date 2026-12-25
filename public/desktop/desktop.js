const $ = selector => document.querySelector(selector);
let ru = navigator.language.startsWith("ru");
const repo = "mikhailborodin/screen-guard-pro";
const files = ["PrivacyBlur-macOS.dmg", "PrivacyBlur-Windows-x64.exe", "appcast.xml", "SHA256SUMS.txt"];
const examples = [...document.querySelectorAll("[data-demo]")];
const labels = examples.map(el => el.textContent);
function render() {
  document.documentElement.lang = ru ? "ru" : "en";
  $("#lang").textContent = ru ? "EN" : "RU";
  for (const el of document.querySelectorAll("[data-ru]")) {
    el.dataset.en ??= el.textContent;
    el.textContent = ru ? el.dataset.ru : el.dataset.en;
  }
  const masked = $("#toggle").getAttribute("aria-pressed") === "true";
  $(".sheet").classList.toggle("original", !masked);
  examples.forEach((el,i) => { el.textContent = masked ? labels[i] : el.dataset.demo; });
  if (!masked) $("#toggle").textContent = ru ? "После замены" : "Show labels";
}
$("#lang").onclick = () => { ru = !ru; render(); };
$("#toggle").onclick = e => {
  e.target.setAttribute("aria-pressed", String(e.target.getAttribute("aria-pressed") !== "true"));
  render();
};
render();

function showRelease(data) {
  const tag = data.tag_name;
  if (data.draft !== false || data.prerelease !== false ||
      !/^desktop-v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(data.assets)) return;
  const base = "https://github.com/" + repo + "/releases/download/" + tag + "/";
  const hasWindows = data.assets.some(a => a.name === files[1]);
  const required = hasWindows ? files : files.filter(name => name !== files[1]);
  if (!required.every(name => data.assets.some(asset => asset.name === name &&
      asset.state === "uploaded" && asset.size > 0 && asset.browser_download_url === base + name))) return;
  const mac = $("#mac p");
  mac.dataset.en = "macOS 14+ · Apple silicon. Document masking and screen blur.";
  mac.dataset.ru = "macOS 14+ · Apple Silicon. Обезличивание документов и размытие экрана.";
  $("#mac a").href = base + files[0];
  $("#mac a").removeAttribute("download");
  if (hasWindows) {
    const windows = document.createElement("a");
    windows.className = "cta";
    windows.href = base + files[1];
    windows.dataset.ru = "Скачать EXE";
    windows.textContent = "Download EXE";
    $("#win .pending").replaceWith(windows);
  }
  const sums = document.createElement("a");
  sums.href = base + files[3];
  sums.textContent = tag.slice(8) + " · SHA-256 ↗";
  $("#release").replaceChildren(sums);
  render();
}
fetch("https://api.github.com/repos/" + repo + "/releases/latest", {
  credentials:"omit", referrerPolicy:"no-referrer", signal:AbortSignal.timeout(8000)
}).then(response => response.ok ? response.json() : null)
  .then(data => { if (data) showRelease(data); })
  .catch(() => {}); // Keep the existing Mac download when the channel is offline.
