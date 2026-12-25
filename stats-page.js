/* LinguaDesk – prawdziwe statystyki (stats-page.js) */
(() => {
  const sec = document.getElementById("statistics");
  if (!sec) return;

  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const DAYS = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];
  const LANG_NAMES = { en: "Angielski", es: "Hiszpański", de: "Niemiecki", pl: "Polski" };

  const css = `
  .ld-st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:16px;margin-top:20px}
  .ld-st-card h3{margin:0 0 4px}
  .ld-st-card .ld-st-sub{margin:0 0 14px;color:var(--muted);font-size:12px}
  .ld-st-bars{display:flex;align-items:flex-end;gap:10px;height:140px}
  .ld-st-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px;color:var(--muted)}
  .ld-st-bar i{display:block;width:100%;max-width:34px;min-height:3px;border-radius:7px 7px 3px 3px;background:var(--accent,#7c6cf0)}
  .ld-st-bar b{font-size:12px;color:var(--text);margin-bottom:4px}
  .ld-st-bar.today span{font-weight:800;color:var(--accent,#7c6cf0)}
  .ld-st-stack{display:flex;height:14px;border-radius:99px;overflow:hidden;background:rgba(128,128,128,.2);margin:6px 0 12px}
  .ld-st-stack i{display:block;height:100%}
  .ld-st-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--muted)}
  .ld-st-legend span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;background:var(--c)}
  .ld-st-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13px}
  .ld-st-row:last-child{border-bottom:0}
  .ld-st-row small{color:var(--muted)}
  .ld-st-mini{width:90px;height:7px;border-radius:99px;background:rgba(128,128,128,.2);overflow:hidden;flex-shrink:0}
  .ld-st-mini i{display:block;height:100%;background:var(--accent,#7c6cf0)}
  .ld-st-kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
  .ld-st-kpis div{padding:12px;border-radius:12px;background:rgba(128,128,128,.1)}
  .ld-st-kpis strong{display:block;font-size:22px}
  .ld-st-kpis span{font-size:11px;color:var(--muted)}
  .ld-st-empty{color:var(--muted);font-size:13px;padding:10px 0}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const getSets = () => (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) ? ldStudySets : read("linguadesk-study-sets-v2", []);

  function collect() {
    const reviews = read("linguadesk-review-log", {});
    const topics = read("linguadesk-learning-activity", {});
    const wr = read("ld_wr_stats", { history: [] });
    const sets = getSets();
    const quizzes = [];
    sets.forEach((s) => (s.quizHistory || []).forEach((q) => quizzes.push({ set: s.name, pct: Number(q.percentage) || 0, date: new Date(q.date) })));
    quizzes.sort((a, b) => b.date - a.date);

    const perDay = {};
    const add = (d, n) => { if (n > 0) perDay[d] = (perDay[d] || 0) + n; };
    Object.keys(reviews).forEach((d) => add(d, Number(reviews[d]) || 0));
    Object.keys(topics).forEach((d) => add(d, (topics[d] || []).length));
    quizzes.forEach((q) => add(dk(q.date), 1));
    (wr.history || []).forEach((h) => add(h.d, 1));
    return { perDay, quizzes, wr, sets };
  }

  function streaks(perDay) {
    const active = (d) => (perDay[dk(d)] || 0) > 0;
    const cur = new Date();
    if (!active(cur)) cur.setDate(cur.getDate() - 1);
    let streak = 0;
    while (active(cur)) { streak++; cur.setDate(cur.getDate() - 1); }
    const keys = Object.keys(perDay).filter((k) => perDay[k] > 0).sort();
    let best = 0, run = 0, prev = null;
    keys.forEach((k) => {
      const d = new Date(k + "T00:00:00");
      if (prev && Math.round((d - prev) / 86400000) === 1) run++; else run = 1;
      best = Math.max(best, run);
      prev = d;
    });
    return { streak, best };
  }

  function cardsInfo(sets) {
    const now = Date.now();
    const info = { total: 0, known: 0, fresh: 0, learning: 0, mature: 0, due: 0 };
    sets.forEach((s) => (s.cards || []).forEach((c) => {
      info.total++;
      if (c.known) info.known++;
      if (!c.srsReviews && !c.srsLastReview) info.fresh++;
      else if ((Number(c.srsInterval) || 0) >= 21) info.mature++;
      else info.learning++;
      if (!c.srsNextReview || new Date(c.srsNextReview).getTime() <= now) info.due++;
    }));
    return info;
  }

  function levelAverage() {
    if (typeof ldLearnGetLevelProgress !== "function") return null;
    const vals = ["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => Number(ldLearnGetLevelProgress(l)) || 0);
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }

  function setCard(card, label, value, caption) {
    if (!card) return;
    const l = card.querySelector(".stat-label"), v = card.querySelector("strong"), c = card.querySelector(".stat-caption");
    if (l && label) l.textContent = label;
    if (v) v.textContent = value;
    if (c && caption) c.textContent = caption;
  }

  function render() {
    const { perDay, quizzes, wr, sets } = collect();
    const { streak, best } = streaks(perDay);
    const ci = cardsInfo(sets);
    const lvl = levelAverage();

    const cards = sec.querySelectorAll(".stats-grid .stat-card");
    setCard(cards[0], "Ogólny progres", lvl == null ? (cards[0]?.querySelector("strong")?.textContent || "0%") : lvl + "%", "Wszystkie poziomy");
    setCard(cards[1], "Ukończone quizy", String(quizzes.length), "W Twoich zestawach");
    setCard(cards[2], "Opanowane słówka", String(ci.known), `z ${ci.total} fiszek`);
    setCard(cards[3], "Seria nauki", `${streak} ${streak === 1 ? "dzień" : "dni"}`, `Rekord: ${best}`);

    let extra = document.getElementById("ld-stats-extra");
    if (!extra) {
      extra = document.createElement("div");
      extra.id = "ld-stats-extra";
      sec.appendChild(extra);
    }

    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      week.push({ label: DAYS[d.getDay()], n: perDay[dk(d)] || 0, today: i === 0 });
    }
    const maxN = Math.max(1, ...week.map((w) => w.n));
    const weekTotal = week.reduce((a, w) => a + w.n, 0);
    const bars = week.map((w) => `<div class="ld-st-bar${w.today ? " today" : ""}" title="${w.n} aktywności"><b>${w.n || ""}</b><i style="height:${Math.round((w.n / maxN) * 100)}%"></i><span>${w.label}</span></div>`).join("");

    const pc = (n) => (ci.total ? (n / ci.total) * 100 : 0);
    const stage = ci.total ? `
      <div class="ld-st-stack">
        <i style="width:${pc(ci.fresh)}%;background:#8e8e93"></i>
        <i style="width:${pc(ci.learning)}%;background:#ff9500"></i>
        <i style="width:${pc(ci.mature)}%;background:#007aff"></i>
      </div>
      <div class="ld-st-legend">
        <span style="--c:#8e8e93">Nowe: ${ci.fresh}</span>
        <span style="--c:#ff9500">W nauce: ${ci.learning}</span>
        <span style="--c:#007aff">Utrwalone (21+ dni): ${ci.mature}</span>
      </div>
      <p class="ld-st-sub" style="margin-top:12px">Do powtórki teraz: <strong>${ci.due}</strong></p>`
      : `<div class="ld-st-empty">Utwórz zestaw, aby zobaczyć postępy fiszek.</div>`;

    const last10 = quizzes.slice(0, 10);
    const avg = last10.length ? Math.round(last10.reduce((a, q) => a + q.pct, 0) / last10.length) : 0;
    const bestQ = quizzes.length ? Math.max(...quizzes.map((q) => q.pct)) : 0;
    const quizList = quizzes.slice(0, 5).map((q) => `
      <div class="ld-st-row"><div>${esc(q.set)}<br><small>${q.date.toLocaleDateString("pl-PL")}</small></div><strong>${q.pct}%</strong></div>`).join("");

    const setRows = sets.length ? sets.map((s) => {
      const t = (s.cards || []).length;
      const k = (s.cards || []).filter((c) => c.known).length;
      const p = t ? Math.round((k / t) * 100) : 0;
      return `<div class="ld-st-row"><div>${esc(s.name)}<br><small>${k} z ${t} opanowanych</small></div><div class="ld-st-mini"><i style="width:${p}%"></i></div><strong>${p}%</strong></div>`;
    }).join("") : `<div class="ld-st-empty">Brak zestawów.</div>`;

    const wh = wr.history || [];
    const wrPct = wr.played ? Math.round((wr.won / wr.played) * 100) : 0;
    const byLang = {};
    wh.forEach((h) => { const x = byLang[h.lang] || (byLang[h.lang] = { p: 0, w: 0 }); x.p++; if (h.won) x.w++; });
    const langRows = Object.keys(byLang).map((l) => `<div class="ld-st-row"><span>${LANG_NAMES[l] || l}</span><small>${byLang[l].w} / ${byLang[l].p} wygranych</small></div>`).join("");

    extra.innerHTML = `
      <div class="ld-st-grid">
        <div class="surface-card ld-st-card">
          <h3>Ostatnie 7 dni</h3>
          <p class="ld-st-sub">Powtórki, quizy, opanowane zagadnienia i rundy WordRush · razem ${weekTotal}</p>
          <div class="ld-st-bars">${bars}</div>
        </div>
        <div class="surface-card ld-st-card">
          <h3>Etap nauki fiszek</h3>
          <p class="ld-st-sub">Jak daleko jesteś z każdą fiszką</p>
          ${stage}
        </div>
        <div class="surface-card ld-st-card">
          <h3>Quizy</h3>
          <p class="ld-st-sub">Średnia z ostatnich ${last10.length || 0} · najlepszy wynik ${bestQ}%</p>
          ${quizzes.length ? `<div class="ld-st-kpis"><div><strong>${avg}%</strong><span>Średni wynik</span></div><div><strong>${quizzes.length}</strong><span>Wszystkie quizy</span></div></div>${quizList}` : `<div class="ld-st-empty">Zrób pierwszy quiz w zestawie.</div>`}
        </div>
        <div class="surface-card ld-st-card">
          <h3>Zestawy</h3>
          <p class="ld-st-sub">Procent opanowanych fiszek</p>
          ${setRows}
        </div>
        <div class="surface-card ld-st-card">
          <h3>WordRush</h3>
          <p class="ld-st-sub">Twoje wyniki w grze słownej</p>
          ${wr.played ? `<div class="ld-st-kpis"><div><strong>${wr.played}</strong><span>Rozegrane</span></div><div><strong>${wrPct}%</strong><span>Wygrane</span></div><div><strong>${wr.streak || 0}</strong><span>Seria</span></div><div><strong>${wr.best || 0}</strong><span>Najlepsza seria</span></div></div><div style="margin-top:10px">${langRows}</div>` : `<div class="ld-st-empty">Zagraj pierwszą rundę WordRush.</div>`}
        </div>
      </div>`;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest('[data-page="statistics"], [data-go="statistics"], [data-footer-go="statistics"]')) setTimeout(render, 80);
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && sec.classList.contains("active")) render(); });
  window.addEventListener("load", () => setTimeout(render, 300));
  render();
})();
