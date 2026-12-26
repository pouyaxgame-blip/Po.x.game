const grid = document.getElementById("gamesGrid");
const count = document.getElementById("gameCount");
const search = document.getElementById("search");
let games = [];
const fa = n => new Intl.NumberFormat("fa-IR").format(n);
function sizeLabel(bytes) {
  if (bytes < 1024*1024) return fa(Math.max(1, Math.round(bytes/1024)))+" کیلوبایت";
  return fa((bytes/1024/1024).toFixed(1))+" مگابایت";
}
function render() {
  const term = search.value.trim().toLowerCase();
  const shown = games.filter(g => g.name.toLowerCase().includes(term));
  count.textContent = fa(games.length);
  if (!shown.length) {
    grid.innerHTML = `<div class="empty">${games.length ? "بازی‌ای با این نام پیدا نشد." : "هنوز بازی‌ای منتشر نشده؛ اولین بازی را اضافه کن!"}</div>`;
    return;
  }
  grid.innerHTML = shown.map(g => `
    <article class="game-card">
      <div><div class="game-icon">▶</div><h3>${escapeHtml(g.name)}</h3>
      <div class="game-meta"><span>${sizeLabel(g.size)}</span><span>${new Date(g.uploadedAt).toLocaleDateString("fa-IR")}</span></div></div>
      <a class="download" href="/download/${encodeURIComponent(g.id)}">دانلود بازی　↓</a>
    </article>`).join("");
}
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function loadGames() {
  try { const r = await fetch("/api/games"); games = await r.json(); render(); }
  catch { grid.innerHTML = '<div class="empty">ارتباط با سرور برقرار نشد.</div>'; }
}
search.addEventListener("input", render);
const fileInput = document.getElementById("gameFile");
fileInput.addEventListener("change", () => {
  document.getElementById("fileName").textContent = fileInput.files[0]?.name || "انتخاب فایل بازی";
});
document.getElementById("uploadForm").addEventListener("submit", async e => {
  e.preventDefault();
  const status = document.getElementById("uploadStatus");
  const file = fileInput.files[0];
  if (!file) return;
  const data = new FormData(); data.append("game", file);
  status.textContent = "در حال بارگذاری...";
  try {
    const r = await fetch("/api/upload", {method:"POST", headers:{"x-admin-key":document.getElementById("adminKey").value}, body:data});
    const result = await r.json();
    if (!r.ok) throw new Error(result.error || "خطا در آپلود");
    status.textContent = "بازی با موفقیت اضافه شد!";
    fileInput.value = ""; document.getElementById("fileName").textContent = "انتخاب فایل بازی";
    await loadGames();
  } catch(err) { status.textContent = err.message; }
});
loadGames();
