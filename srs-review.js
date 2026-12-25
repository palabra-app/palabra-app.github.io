/* LINGUADESK – POWTÓRKA NA DZIŚ (srs-review.js) */
(() => {
  const MAX_SESSION = 30;
  const LOG_KEY = "linguadesk-review-log";

  const css = `
  .ld-review-card{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:20px;flex-wrap:wrap}
  .ld-review-card h3{margin:4px 0}
  .ld-review-card p{margin:0;opacity:.7}
  .ld-review-count{font-size:42px;font-weight:800;line-height:1;color:var(--accent,#7c6cf0)}
  .ld-review-left{display:flex;align-items:center;gap:18px}
  #ld-review-overlay{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.5);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  .ld-rv-box{width:100%;max-width:560px;border-radius:22px;padding:24px;background:#fff;color:#1d1d1f;box-shadow:0 24px 70px rgba(0,0,0,.35);font-family:inherit}
  [data-theme="dark"] .ld-rv-box,body.dark-theme .ld-rv-box{background:#1e1e22;color:#f5f5f7}
  .ld-rv-top{display:flex;justify-content:space-between;align-items:center;font-size:13px;opacity:.75;margin-bottom:10px}
  .ld-rv-close{border:0;background:rgba(128,128,128,.18);color:inherit;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px}
  .ld-rv-track{height:6px;border-radius:99px;background:rgba(128,128,128,.2);overflow:hidden;margin-bottom:18px}
  .ld-rv-track span{display:block;height:100%;background:var(--accent,#7c6cf0);transition:width .3s}
  .ld-rv-card{min-height:180px;border-radius:18px;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;cursor:pointer;background:rgba(128,128,128,.1);user-select:none}
  .ld-rv-label{font-size:11px;letter-spacing:.08em;opacity:.55;font-weight:700}
  .ld-rv-text{font-size:28px;font-weight:700;word-break:break-word}
  .ld-rv-answer{font-size:24px;font-weight:600;color:var(--accent,#7c6cf0);word-break:break-word}
  .ld-rv-hint{font-size:13px;opacity:.55}
  .ld-rv-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}
  .ld-rv-btn{border:0;border-radius:12px;padding:10px 4px;cursor:pointer;font-weight:700;font-size:13px;color:#fff;display:flex;flex-direction:column;gap:2px;align-items:center}
  .ld-rv-btn small{font-weight:500;opacity:.85;font-size:11px}
  .ld-rv-btn[data-g="0"]{background:#ff3b30}.ld-rv-btn[data-g="1"]{background:#ff9500}
  .ld-rv-btn[data-g="2"]{background:#34c759}.ld-rv-btn[data-g="3"]{background:#007aff}
  .ld-rv-show{width:100%;margin-top:16px;border:0;border-radius:12px;padding:12px;font-weight:700;cursor:pointer;color:#fff;background:var(--accent,#7c6cf0)}
  .ld-rv-done{text-align:center;padding:10px 0}
  .ld-rv-done h2{margin:6px 0}
  .ld-rv-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}
  .ld-rv-stats div{border-radius:12px;padding:10px;background:rgba(128,128,128,.12)}
  .ld-rv-stats strong{display:block;font-size:20px}
  @media(max-width:480px){.ld-rv-actions{grid-template-columns:repeat(2,1fr)}.ld-rv-text{font-size:22px}}
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  function getSets() {
    if (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) return ldStudySets;
    try { return JSON.parse(localStorage.getItem("linguadesk-study-sets-v2")) || []; } catch { return []; }
  }
  function saveSets() {
    if (typeof ldSetsSave === "function") ldSetsSave();
    else localStorage.setItem("linguadesk-study-sets-v2", JSON.stringify(getSets()));
  }
  function getLog() { try { return JSON.parse(localStorage.getItem(LOG_KEY)) || {}; } catch { return {}; } }
  function addLog(n) { const log = getLog(); const k = todayKey(); log[k] = (log[k] || 0) + n; localStorage.setItem(LOG_KEY, JSON.stringify(log)); }
  const reviewedToday = () => getLog()[todayKey()] || 0;

  function getDue() {
    const now = Date.now();
    const out = [];
    getSets().forEach((set) => (set.cards || []).forEach((card) => {
      if (!card.srsNextReview || new Date(card.srsNextReview).getTime() <= now) out.push({ set, card });
    }));
    out.sort((a, b) => {
      const ta = a.card.srsNextReview ? new Date(a.card.srsNextReview).getTime() : Infinity;
      const tb = b.card.srsNextReview ? new Date(b.card.srsNextReview).getTime() : Infinity;
      return ta - tb;
    });
    return out;
  }

  function nextInterval(card, g) {
    const i = Number(card.srsInterval) || 0;
    if (g === 0) return 0;
    if (g === 1) return Math.max(1, Math.round(i * 1.2));
    if (g === 2) return i < 1 ? 1 : i < 2 ? 3 : Math.min(180, Math.round(i * 2.2));
    return i < 1 ? 3 : Math.min(180, Math.round(i * 3.5));
  }
  const intervalLabel = (d) => (d === 0 ? "za 10 min" : d === 1 ? "za 1 dzień" : `za ${d} dni`);

  function applyGrade(card, g) {
    const d = nextInterval(card, g);
    const now = new Date();
    const next = new Date(now);
    if (d === 0) next.setMinutes(next.getMinutes() + 10);
    else next.setDate(next.getDate() + d);
    card.srsInterval = d;
    card.srsLastReview = now.toISOString();
    card.srsNextReview = next.toISOString();
    card.known = g >= 2;
    card.srsReviews = (card.srsReviews || 0) + 1;
  }

  let session = null;

  function openSession() {
    const due = getDue().slice(0, MAX_SESSION);
    if (!due.length) return;
    session = { queue: due.slice(), total: due.length, graduated: 0, revealed: false, counts: [0, 0, 0, 0] };
    let overlay = document.getElementById("ld-review-overlay");
    if (overlay) overlay.remove();
    overlay = document.createElement("div");
    overlay.id = "ld-review-overlay";
    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeSession(); });
    renderSession();
  }

  function closeSession() {
    document.getElementById("ld-review-overlay")?.remove();
    session = null;
    refresh();
  }

  function renderSession() {
    const overlay = document.getElementById("ld-review-overlay");
    if (!overlay || !session) return;

    if (!session.queue.length) {
      const c = session.counts;
      overlay.innerHTML = `<div class="ld-rv-box"><div class="ld-rv-done">
        <div style="font-size:48px">🎉</div><h2>Powtórka zakończona!</h2>
        <p style="opacity:.7">Przerobiono ${session.total} fiszek.</p>
        <div class="ld-rv-stats">
          <div><strong>${c[0]}</strong><span>Nie pamiętam</span></div>
          <div><strong>${c[1]}</strong><span>Trudne</span></div>
          <div><strong>${c[2]}</strong><span>Dobrze</span></div>
          <div><strong>${c[3]}</strong><span>Łatwo</span></div>
        </div>
        <button class="ld-rv-show" id="ld-rv-finish">Zamknij</button></div></div>`;
      document.getElementById("ld-rv-finish").addEventListener("click", closeSession);
      if (typeof ldSRSConfetti === "function" && c[0] + c[1] < session.total / 2) ldSRSConfetti();
      return;
    }

    const { set, card } = session.queue[0];
    const pct = Math.round((session.graduated / session.total) * 100);
    const btns = [["Nie pamiętam", 0], ["Trudne", 1], ["Dobrze", 2], ["Łatwo", 3]].map(([label, g]) =>
      `<button class="ld-rv-btn" data-g="${g}">${label}<small>${intervalLabel(nextInterval(card, g))}</small></button>`).join("");

    overlay.innerHTML = `<div class="ld-rv-box">
      <div class="ld-rv-top"><span>${esc(set.name)} · zostało ${session.queue.length}</span><button class="ld-rv-close" id="ld-rv-x" aria-label="Zamknij">×</button></div>
      <div class="ld-rv-track"><span style="width:${pct}%"></span></div>
      <div class="ld-rv-card" id="ld-rv-card">
        <span class="ld-rv-label">PYTANIE</span>
        <div class="ld-rv-text">${esc(card.front)}</div>
        ${session.revealed ? `<span class="ld-rv-label" style="margin-top:10px">ODPOWIEDŹ</span><div class="ld-rv-answer">${esc(card.back)}</div>` : `<span class="ld-rv-hint">Kliknij lub naciśnij spację, aby zobaczyć odpowiedź</span>`}
      </div>
      ${session.revealed ? `<div class="ld-rv-actions">${btns}</div>` : `<button class="ld-rv-show" id="ld-rv-show">Pokaż odpowiedź</button>`}
    </div>`;

    document.getElementById("ld-rv-x").addEventListener("click", closeSession);
    document.getElementById("ld-rv-card").addEventListener("click", () => { session.revealed = true; renderSession(); });
    document.getElementById("ld-rv-show")?.addEventListener("click", () => { session.revealed = true; renderSession(); });
    overlay.querySelectorAll(".ld-rv-btn").forEach((b) => b.addEventListener("click", () => grade(Number(b.dataset.g))));
  }

  function grade(g) {
    if (!session || !session.revealed || !session.queue.length) return;
    const item = session.queue.shift();
    applyGrade(item.card, g);
    saveSets();
    addLog(1);
    session.counts[g]++;
    if (g === 0) session.queue.push(item);
    else session.graduated++;
    session.revealed = false;
    renderSession();
  }

  document.addEventListener("keydown", (e) => {
    if (!session || !document.getElementById("ld-review-overlay")) return;
    if (e.key === "Escape") { closeSession(); return; }
    if (!session.queue.length) return;
    if (!session.revealed && (e.key === " " || e.key === "Enter")) { e.preventDefault(); session.revealed = true; renderSession(); return; }
    if (session.revealed && ["1", "2", "3", "4"].includes(e.key)) grade(Number(e.key) - 1);
  });

  function renderDashboardCard(count) {
    const dash = document.getElementById("dashboard");
    if (!dash) return;
    let card = document.getElementById("ld-review-card");
    if (!card) {
      card = document.createElement("div");
      card.id = "ld-review-card";
      card.className = "surface-card ld-review-card";
      const anchor = dash.querySelector(".quick-card");
      if (anchor) dash.insertBefore(card, anchor); else dash.appendChild(card);
    }
    const total = getSets().reduce((s, x) => s + (x.cards || []).length, 0);
    card.innerHTML = `
      <div class="ld-review-left">
        <div class="ld-review-count">${count}</div>
        <div>
          <span class="small-label">POWTÓRKA NA DZIŚ</span>
          <h3>${count ? "Fiszki czekają na powtórkę" : total ? "Wszystko powtórzone!" : "Dodaj pierwszy zestaw"}</h3>
          <p>${total ? `Dziś powtórzono: ${reviewedToday()} · Wszystkich fiszek: ${total}` : "Utwórz zestaw w zakładce „Moje zestawy”."}</p>
        </div>
      </div>
      ${count ? `<button type="button" class="primary-button" id="ld-review-start">Zacznij powtórkę <span>→</span></button>` : ""}`;
  }

  function refresh() {
    const count = getDue().length;
    renderDashboardCard(count);
    const stat = document.querySelector("#dashboard .stats-grid .stat-card:nth-child(3) strong");
    if (stat) stat.textContent = String(count).padStart(2, "0");
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("#ld-review-start")) { openSession(); return; }
    setTimeout(refresh, 120);
  });

  document.addEventListener("DOMContentLoaded", refresh);
  if (document.readyState !== "loading") refresh();
  setInterval(() => { if (!session) refresh(); }, 30000);
})();