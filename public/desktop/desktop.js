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
  $("#view").textContent = masked
    ? (ru ? "Копия для ИИ" : "Copy for AI")
    : (ru ? "Оригинал" : "Original");
  $(".answer").hidden = !masked;
  $(".exposure").hidden = masked;
  if (!masked) {
    $("#toggle").textContent = ru ? "Показать копию" : "Show copy";
    $(".caption").textContent = ru
      ? "В первой и третьей строках один адрес. Покажите копию, чтобы увидеть замену."
      : "Rows one and three share an address. Show the copy to see how it changes.";
  }
}
$("#lang").onclick = () => { ru = !ru; render(); };
$("#toggle").onclick = e => {
  e.target.setAttribute("aria-pressed", String(e.target.getAttribute("aria-pressed") !== "true"));
  render();
};
render();

for (const button of document.querySelectorAll(".copy")) {
  let timer;
  button.onclick = async () => {
    const prompt = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      button.textContent = ru ? "Скопировано" : "Copied";
    } catch {
      window.getSelection()?.selectAllChildren(prompt);
      button.textContent = ru ? "Скопируйте вручную" : "Copy manually";
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = ru ? button.dataset.ru : button.dataset.en;
    }, 2200);
  };
}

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

// Keep the actual download independent of analytics and the GitHub release lookup.
let lastDownload = -Infinity;
$("#mac a").onclick = () => {
  try {
    if (location.hostname !== "privacyblur.co" || performance.now() - lastDownload < 300) return;
    lastDownload = performance.now();
    fetch("https://rqwssmxjpphxngrncjfb.supabase.co/functions/v1/web-telemetry", {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true,
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        event: "install_cta_clicked", target: "macos", placement: "desktop_download",
        visitor_id: crypto.randomUUID(), path: "/desktop/", locale: ru ? "ru" : "en"
      })
    }).catch(() => {});
  } catch { /* Unsupported browser or blocked network. */ }
};
