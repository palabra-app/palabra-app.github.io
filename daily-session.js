/* LinguaDesk – Dzisiejsza sesja (daily-session.js)
   Jedno kliknięcie = krótka sesja: powtórka fiszek (SRS) → mini-test ABCD → słówko dnia.
   Ładuj PO script.js (i po dashboard-live.js). */
(() => {
  const dash = document.getElementById("dashboard");
  if (!dash) return;

  const KEY = "ld_daily_session", LOGK = "ld_daily_session_log", REV = "linguadesk-review-log", TOOLS = "ld_set_tools";
  const REVIEW_LIMIT = 8, QUIZ_LIMIT = 5;

  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => dk(new Date());
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const plural = (n, one, few, many) => { if (n === 1) return one; const t = n % 10, h = n % 100; return t >= 2 && t <= 4 && !(h >= 12 && h <= 14) ? few : many; };

  const getSets = () => (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) ? ldStudySets : read("linguadesk-study-sets-v2", []);
  const saveSets = () => { if (typeof ldSetsSave === "function") ldSetsSave(); else write("linguadesk-study-sets-v2", getSets()); };
  const LANG_NAMES = { es: "hiszpański", en: "angielski", it: "włoski", de: "niemiecki", fr: "francuski" };

  function foreignSide(set) {
    const t = (read(TOOLS, {}) || {})[set.id] || {};
    return t.side === "back" ? "back" : "front";
  }

  /* ---------- DANE SESJI ---------- */
  function dueItems(limit) {
    const now = Date.now(), dated = [], fresh = [];
    getSets().forEach((set) => {
      const fs = foreignSide(set);
      (set.cards || []).forEach((card) => {
        if (!card.front || !card.back) return;
        const t = card.srsNextReview ? new Date(card.srsNextReview).getTime() : null;
        const item = { set, card, fs, ns: fs === "front" ? "back" : "front" };
        if (t === null) fresh.push(item); else if (t <= now) dated.push(Object.assign(item, { t }));
      });
    });
    dated.sort((a, b) => a.t - b.t);
    return dated.concat(shuffle(fresh)).slice(0, limit);
  }
  function dueCount() {
    const now = Date.now(); let n = 0;
    getSets().forEach((s) => (s.cards || []).forEach((c) => { if (c.front && c.back && (!c.srsNextReview || new Date(c.srsNextReview).getTime() <= now)) n++; }));
    return n;
  }
  function quizItems(preferred, limit) {
    const pools = getSets().filter((s) => (s.cards || []).filter((c) => c.front && c.back).length >= 2);
    if (!pools.length) return [];
    const cand = [];
    const seen = new Set();
    preferred.forEach((p) => { if (!seen.has(p.card) && pools.includes(p.set)) { seen.add(p.card); cand.push({ set: p.set, card: p.card }); } });
    shuffle(pools.flatMap((s) => (s.cards || []).filter((c) => c.front && c.back).map((c) => ({ set: s, card: c })))).forEach((x) => { if (!seen.has(x.card)) { seen.add(x.card); cand.push(x); } });
    return cand.slice(0, limit).map(({ set, card }) => {
      const fs = foreignSide(set), ns = fs === "front" ? "back" : "front";
      const toForeign = Math.random() < 0.5;
      const from = toForeign ? ns : fs, to = toForeign ? fs : ns;
      const right = String(card[to]);
      const wrongs = shuffle([...new Set(set.cards.filter((c) => c !== card && c.front && c.back).map((c) => String(c[to])).filter((t) => t.toLowerCase() !== right.toLowerCase()))]).slice(0, 3);
      const options = shuffle([right, ...wrongs]);
      return { set, card, prompt: String(card[from]), options, correct: options.indexOf(right), answer: right };
    });
  }
  function wordOfDay() {
    if (typeof ldDailyWords === "undefined" || typeof ldDailyWordGetTodayIndex !== "function") return null;
    const sel = document.getElementById("daily-word-language");
    let lang = sel && ldDailyWords[sel.value] ? sel.value : "es";
    const words = ldDailyWords[lang];
    if (!words || !words.length) return null;
    return { lang, word: words[ldDailyWordGetTodayIndex(words, ldDailyWordGetDate())] };
  }
  function srsUpdate(card, ok) {
    const now = new Date();
    card.srsLastReview = now.toISOString();
    card.srsReviews = (card.srsReviews || 0) + 1;
    card.known = ok;
    if (ok) {
      card.srsInterval = card.srsInterval ? Math.min(card.srsInterval * 2, 30) : 1;
      const n = new Date(now); n.setDate(n.getDate() + card.srsInterval);
      card.srsNextReview = n.toISOString();
    } else {
      card.srsInterval = 0;
      card.srsNextReview = now.toISOString();
    }
  }
  function streakNow() {
    const perDay = {};
    const add = (d, n) => { if (d && n > 0) perDay[d] = (perDay[d] || 0) + n; };
    const rv = read(REV, {}); Object.keys(rv).forEach((d) => add(d, Number(rv[d]) || 0));
    const tp = read("linguadesk-learning-activity", {}); Object.keys(tp).forEach((d) => add(d, (tp[d] || []).length));
    getSets().forEach((s) => (s.quizHistory || []).forEach((q) => { const dt = new Date(q.date); if (!isNaN(dt)) add(dk(dt), 1); }));
    (read("ld_wr_stats", { history: [] }).history || []).forEach((h) => add(h.d, 1));
    const cur = new Date(); if (!(perDay[dk(cur)] > 0)) cur.setDate(cur.getDate() - 1);
    let n = 0; while (perDay[dk(cur)] > 0) { n++; cur.setDate(cur.getDate() - 1); }
    return n;
  }

  /* ---------- STYL ---------- */
  const style = document.createElement("style");
  style.textContent = `
  #ld-ds-card{display:flex;align-items:center;gap:22px;margin:0 0 22px;flex-wrap:wrap}
  #ld-ds-card .ld-ds-icon{flex:0 0 58px;height:58px;display:grid;place-items:center;border-radius:18px;background:var(--accent-soft,rgba(124,108,240,.14));font-size:26px}
  #ld-ds-card .ld-ds-body{flex:1 1 260px;min-width:0}
  #ld-ds-card h3{margin:2px 0 4px}
  #ld-ds-card p{margin:0;color:var(--muted);font-size:14px;line-height:1.5}
  #ld-ds-card .ld-ds-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  #ld-ds-card .ld-ds-chips span{font-size:12px;font-weight:600;padding:5px 11px;border-radius:99px;background:var(--surface-secondary,rgba(128,128,128,.12));color:var(--muted)}
  #ld-ds-card .ld-ds-chips span.is-done{background:rgba(69,185,149,.14);color:#299b79}
  #ld-ds-overlay{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,24,38,.55);backdrop-filter:blur(6px);overflow-y:auto}
  #ld-ds-overlay .ld-ds-box{width:100%;max-width:640px;max-height:calc(100vh - 32px);overflow-y:auto;background:var(--surface,#fff);color:var(--text);border-radius:24px;padding:26px;box-shadow:0 24px 70px rgba(0,0,0,.28);box-sizing:border-box}
  #ld-ds-overlay .ld-ds-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
  #ld-ds-overlay .ld-ds-close{border:0;background:transparent;color:var(--muted);font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:8px}
  #ld-ds-overlay .ld-ds-steps{display:flex;gap:6px;flex:1}
  #ld-ds-overlay .ld-ds-step{flex:1;text-align:center;font-size:11px;font-weight:700;letter-spacing:.3px;color:var(--muted);padding-top:9px;border-top:4px solid var(--border);border-radius:2px}
  #ld-ds-overlay .ld-ds-step.is-current{color:var(--accent);border-top-color:var(--accent)}
  #ld-ds-overlay .ld-ds-step.is-done{color:#299b79;border-top-color:#45b995}
  #ld-ds-overlay .ld-ds-count{font-size:13px;color:var(--muted);margin:0 0 6px;text-align:center}
  #ld-ds-overlay .ld-ds-big{font-size:30px;font-weight:700;text-align:center;margin:18px 0 6px;letter-spacing:-.4px;overflow-wrap:anywhere}
  #ld-ds-overlay .ld-ds-sub{text-align:center;color:var(--muted);font-size:14px;margin:0 0 10px}
  #ld-ds-overlay .ld-ds-answer{margin:14px 0 4px;padding:18px;border-radius:16px;background:var(--surface-secondary,rgba(128,128,128,.1));text-align:center;font-size:22px;font-weight:650;overflow-wrap:anywhere}
  #ld-ds-overlay .ld-ds-actions{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap}
  #ld-ds-overlay .ld-ds-actions button{flex:1 1 140px;min-height:50px}
  #ld-ds-overlay .ld-ds-no{border:1px solid rgba(227,107,107,.4);background:rgba(227,107,107,.1);color:#d65f5f;border-radius:14px;font:inherit;font-weight:700;cursor:pointer}
  #ld-ds-overlay .ld-ds-yes{border:1px solid rgba(69,185,149,.4);background:rgba(69,185,149,.12);color:#299b79;border-radius:14px;font:inherit;font-weight:700;cursor:pointer}
  #ld-ds-overlay .ld-ds-opt{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:54px;padding:12px 14px;margin-top:9px;border:1px solid var(--border);border-radius:13px;background:var(--surface);color:var(--text);font:inherit;font-size:15px;text-align:left;cursor:pointer}
  #ld-ds-overlay .ld-ds-opt>span{flex:0 0 26px;height:26px;display:grid;place-items:center;border-radius:7px;background:var(--surface-secondary,rgba(128,128,128,.14));font-size:12px;font-weight:700;color:var(--muted)}
  #ld-ds-overlay .ld-ds-opt:disabled{cursor:default}
  #ld-ds-overlay .ld-ds-opt.is-correct{background:rgba(69,185,149,.13);border-color:#45b995}
  #ld-ds-overlay .ld-ds-opt.is-wrong{background:rgba(227,107,107,.12);border-color:#e36b6b}
  #ld-ds-overlay .ld-ds-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}
  #ld-ds-overlay .ld-ds-tiles div{padding:14px 8px;border-radius:14px;background:var(--surface-secondary,rgba(128,128,128,.1));text-align:center}
  #ld-ds-overlay .ld-ds-tiles strong{display:block;font-size:24px}
  #ld-ds-overlay .ld-ds-tiles span{font-size:11px;color:var(--muted)}
  #ld-ds-overlay h2{margin:0;text-align:center}
  @media (max-width:520px){#ld-ds-overlay .ld-ds-box{padding:18px;border-radius:20px}#ld-ds-overlay .ld-ds-big{font-size:25px}}`;
  document.head.appendChild(style);

  /* ---------- KARTA NA PANELU ---------- */
  function renderCard() {
    let card = document.getElementById("ld-ds-card");
    if (!card) {
      card = document.createElement("div");
      card.id = "ld-ds-card";
      card.className = "surface-card";
      const anchor = dash.querySelector(".dashboard-grid");
      if (anchor) anchor.insertAdjacentElement("beforebegin", card); else dash.appendChild(card);
    }
    const st = read(KEY, null);
    const done = st && st.date === todayKey() && st.done;
    const due = dueCount();
    const sets = getSets();
    const hasCards = sets.some((s) => (s.cards || []).filter((c) => c.front && c.back).length >= 2);
    const reviewN = Math.min(due, REVIEW_LIMIT);
    const minutes = Math.max(2, Math.ceil((reviewN * 10 + (hasCards ? QUIZ_LIMIT * 12 : 0) + 40) / 60));
    const parts = [];
    if (done) {
      parts.push(st.reviewed || st.quizTotal ? `Zrobione! Powtórzone fiszki: ${st.reviewed || 0}${st.quizTotal ? `, mini-test ${st.quizScore}/${st.quizTotal}` : ""}. Możesz zrobić kolejną rundę.` : "Zrobione! Słówko dnia zaliczone. Możesz zrobić kolejną rundę.");
    } else if (due || hasCards) {
      parts.push(`${due ? `${due} ${plural(due, "fiszka", "fiszki", "fiszek")} do powtórki` : "Brak zaległych fiszek"} · około ${minutes} min`);
    } else {
      parts.push("Słówko dnia i szybka rozgrzewka. Utwórz zestaw fiszek, żeby sesja była pełna.");
    }
    card.innerHTML = `
      <div class="ld-ds-icon">${done ? "✅" : "⚡"}</div>
      <div class="ld-ds-body">
        <span class="small-label">CODZIENNY NAWYK</span>
        <h3>Dzisiejsza sesja</h3>
        <p>${esc(parts[0])}</p>
        <div class="ld-ds-chips"><span class="${done ? "is-done" : ""}">Powtórka</span><span class="${done ? "is-done" : ""}">Mini-test</span><span class="${done ? "is-done" : ""}">Słówko dnia</span></div>
      </div>
      <button type="button" class="primary-button" id="ld-ds-start">${done ? "Kolejna runda" : "Rozpocznij sesję"} <span>→</span></button>`;
    card.querySelector("#ld-ds-start").addEventListener("click", openSession);
  }

  /* ---------- SESJA ---------- */
  let overlay = null, S = null, keyFn = null;
  const setKeys = (fn) => { if (keyFn) document.removeEventListener("keydown", keyFn); keyFn = fn; if (fn) document.addEventListener("keydown", fn); };

  function openSession() {
    const review = dueItems(REVIEW_LIMIT);
    const quiz = quizItems(review, QUIZ_LIMIT);
    const wod = wordOfDay();
    const steps = [];
    if (review.length) steps.push({ type: "review", label: "Powtórka", items: review });
    if (quiz.length) steps.push({ type: "quiz", label: "Mini-test", items: quiz });
    if (wod) steps.push({ type: "word", label: "Słówko dnia", wod });
    if (!steps.length) return;
    S = { steps, step: 0, i: 0, revDone: 0, revKnown: 0, quizScore: 0, quizTotal: 0, wordSeen: false, wordAdded: false, finished: false, logged: false, wrongCards: [] };
    overlay = document.createElement("div");
    overlay.id = "ld-ds-overlay";
    overlay.innerHTML = '<div class="ld-ds-box" role="dialog" aria-modal="true" aria-label="Dzisiejsza sesja"></div>';
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeSession(); });
    render();
  }

  function logActivity() {
    if (!S || S.logged) return;
    const n = S.revDone + S.quizTotal + (S.wordSeen ? 1 : 0);
    S.logged = true;
    if (n > 0) { const log = read(REV, {}); log[todayKey()] = (Number(log[todayKey()]) || 0) + n; write(REV, log); }
  }
  function closeSession() {
    setKeys(null);
    if (S) logActivity();
    if (overlay) overlay.remove();
    overlay = null; document.body.style.overflow = "";
    S = null;
    renderCard();
    window.dispatchEvent(new Event("focus"));
  }

  const box = () => overlay && overlay.querySelector(".ld-ds-box");
  function header() {
    return `<div class="ld-ds-top"><div class="ld-ds-steps">${S.steps.map((s, k) => `<div class="ld-ds-step ${k < S.step ? "is-done" : k === S.step && !S.finished ? "is-current" : S.finished ? "is-done" : ""}">${esc(s.label)}</div>`).join("")}</div><button type="button" class="ld-ds-close" id="ld-ds-close">✕ Zamknij</button></div>`;
  }
  function wire() { box().querySelector("#ld-ds-close").addEventListener("click", closeSession); }
  function nextStep() { S.step++; S.i = 0; S.step >= S.steps.length ? finish() : render(); }

  function render() {
    setKeys(null);
    const st = S.steps[S.step];
    if (st.type === "review") renderReview(st);
    else if (st.type === "quiz") renderQuiz(st);
    else renderWord(st);
  }

  function renderReview(st) {
    const it = st.items[S.i];
    box().innerHTML = `${header()}
      <p class="ld-ds-count">Fiszka ${S.i + 1} z ${st.items.length} · ${esc(it.set.name)}</p>
      <div class="ld-ds-big">${esc(it.card[it.fs])}</div>
      <p class="ld-ds-sub">Przypomnij sobie znaczenie</p>
      <div id="ld-ds-ans"></div>
      <div class="ld-ds-actions" id="ld-ds-act"><button type="button" class="primary-button" id="ld-ds-reveal">Pokaż odpowiedź</button></div>`;
    wire();
    const act = box().querySelector("#ld-ds-act"), ans = box().querySelector("#ld-ds-ans");
    let shown = false;
    function rate(ok) {
      if (!shown) return;
      srsUpdate(it.card, ok); saveSets();
      S.revDone++; if (ok) S.revKnown++; else S.wrongCards.push({ set: it.set, card: it.card });
      S.i++; S.i < st.items.length ? renderReview(st) : nextStep();
    }
    function reveal() {
      if (shown) return; shown = true;
      ans.innerHTML = `<div class="ld-ds-answer">${esc(it.card[it.ns])}</div>`;
      act.innerHTML = `<button type="button" class="ld-ds-no" id="ld-ds-no">Nie znam ✕</button><button type="button" class="ld-ds-yes" id="ld-ds-yes">Znam ✓</button>`;
      act.querySelector("#ld-ds-no").addEventListener("click", () => rate(false));
      act.querySelector("#ld-ds-yes").addEventListener("click", () => rate(true));
    }
    box().querySelector("#ld-ds-reveal").addEventListener("click", reveal);
    setKeys((e) => {
      if (e.key === "Escape") return closeSession();
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); reveal(); }
      else if (shown && (e.key === "1" || e.key === "ArrowLeft")) rate(false);
      else if (shown && (e.key === "2" || e.key === "ArrowRight")) rate(true);
    });
  }

  function renderQuiz(st) {
    const q = st.items[S.i];
    let answered = false;
    box().innerHTML = `${header()}
      <p class="ld-ds-count">Pytanie ${S.i + 1} z ${st.items.length}</p>
      <div class="ld-ds-big">${esc(q.prompt)}</div>
      <div>${q.options.map((o, k) => `<button type="button" class="ld-ds-opt" data-k="${k}"><span>${"ABCD"[k]}</span>${esc(o)}</button>`).join("")}</div>
      <div class="ld-ds-actions"><button type="button" class="primary-button" id="ld-ds-next" hidden>${S.i === st.items.length - 1 ? "Dalej" : "Następne pytanie"} <span>→</span></button></div>`;
    wire();
    const btns = [...box().querySelectorAll(".ld-ds-opt")], next = box().querySelector("#ld-ds-next");
    function pick(k) {
      if (answered || !btns[k]) return; answered = true;
      const ok = k === q.correct;
      S.quizTotal++; if (ok) S.quizScore++; else S.wrongCards.push({ set: q.set, card: q.card });
      srsUpdate(q.card, ok); saveSets();
      btns.forEach((b, i) => { b.disabled = true; if (i === q.correct) b.classList.add("is-correct"); else if (i === k) b.classList.add("is-wrong"); });
      next.hidden = false; next.focus();
    }
    const go = () => { S.i++; S.i < st.items.length ? renderQuiz(st) : nextStep(); };
    btns.forEach((b, k) => b.addEventListener("click", () => pick(k)));
    next.addEventListener("click", go);
    setKeys((e) => {
      if (e.key === "Escape") return closeSession();
      const idx = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
      if (!answered && idx >= 0 && idx < btns.length) { e.preventDefault(); pick(idx); }
      else if (answered && (e.key === "Enter" || e.key === " ") && document.activeElement !== next) { e.preventDefault(); go(); }
    });
  }

  function addWordToSet(lang, w) {
    const sets = getSets();
    let set = sets.find((s) => s.name === "Słówka dnia");
    if (!set) {
      set = { id: String(Date.now()), name: "Słówka dnia", description: "Słówka zapisane z sesji dziennej", cards: [], createdAt: new Date().toISOString(), quizHistory: [] };
      sets.unshift(set);
    }
    if (!set.cards.some((c) => c.front === w.word)) set.cards.push({ front: w.word, back: w.translation, known: false });
    const tools = read(TOOLS, {}); tools[set.id] = { lang, side: "front" }; write(TOOLS, tools);
    saveSets();
    if (typeof ldSetsRenderLibrary === "function" && typeof ldActiveSetId !== "undefined" && !ldActiveSetId) ldSetsRenderLibrary();
  }

  function renderWord(st) {
    const { lang, word } = st.wod;
    S.wordSeen = true;
    box().innerHTML = `${header()}
      <p class="ld-ds-count">Słówko dnia · ${esc(LANG_NAMES[lang] || lang)}</p>
      <div class="ld-ds-big">${esc(word.word)}</div>
      <p class="ld-ds-sub">${esc(word.part || "")}</p>
      <div class="ld-ds-answer">${esc(word.translation)}</div>
      <p class="ld-ds-sub" style="margin-top:16px"><b>${esc(word.sentence)}</b><br>${esc(word.sentenceTranslation)}</p>
      <div class="ld-ds-actions">
        <button type="button" class="secondary-button" id="ld-ds-add">${S.wordAdded ? "Dodano do zestawu ✓" : "Dodaj do zestawu „Słówka dnia”"}</button>
        <button type="button" class="primary-button" id="ld-ds-finish">Zakończ sesję <span>→</span></button>
      </div>`;
    wire();
    const add = box().querySelector("#ld-ds-add");
    if (S.wordAdded) add.disabled = true;
    add.addEventListener("click", () => { addWordToSet(lang, word); S.wordAdded = true; add.textContent = "Dodano do zestawu ✓"; add.disabled = true; });
    box().querySelector("#ld-ds-finish").addEventListener("click", nextStep);
    setKeys((e) => { if (e.key === "Escape") closeSession(); else if (e.key === "Enter") { e.preventDefault(); nextStep(); } });
  }

  function finish() {
    S.finished = true;
    setKeys(null);
    logActivity();
    const rec = { date: todayKey(), done: true, reviewed: S.revDone, known: S.revKnown, quizScore: S.quizScore, quizTotal: S.quizTotal, word: S.wordSeen, ts: Date.now() };
    write(KEY, rec);
    const log = read(LOGK, []); log.push(rec); write(LOGK, log.slice(-120));
    const streak = streakNow();
    const total = S.revDone + S.quizTotal;
    const good = total ? Math.round(((S.revKnown + S.quizScore) / total) * 100) : 100;
    const title = good >= 80 ? "Świetna sesja!" : good >= 50 ? "Dobra robota!" : "Każda powtórka się liczy!";
    box().innerHTML = `${header()}
      <div style="text-align:center;font-size:44px;margin-top:6px">${good >= 80 ? "🏆" : good >= 50 ? "✨" : "💪"}</div>
      <h2>${title}</h2>
      <p class="ld-ds-sub">Dzisiejsza nauka zaliczona.</p>
      <div class="ld-ds-tiles">
        <div><strong>${S.revDone}</strong><span>Powtórzone fiszki</span></div>
        <div><strong>${S.quizTotal ? `${S.quizScore}/${S.quizTotal}` : "—"}</strong><span>Mini-test</span></div>
        <div><strong>${streak}</strong><span>${plural(streak, "dzień", "dni", "dni")} z rzędu</span></div>
      </div>
      <div class="ld-ds-actions"><button type="button" class="primary-button" id="ld-ds-done">Wróć do panelu</button></div>`;
    wire();
    box().querySelector("#ld-ds-done").addEventListener("click", closeSession);
    setKeys((e) => { if (e.key === "Escape" || e.key === "Enter") closeSession(); });
  }

  /* ---------- ODŚWIEŻANIE KARTY ---------- */
  renderCard();
  setTimeout(renderCard, 300);
  new MutationObserver(() => { if (dash.classList.contains("active") && !overlay) renderCard(); }).observe(dash, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("storage", () => { if (!overlay) renderCard(); });
})();
