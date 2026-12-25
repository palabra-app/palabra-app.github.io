/* LinguaDesk – narzędzia nauki (study-tools.js)
   Wymowa (czytanie na głos), tryb pisania odpowiedzi, import i eksport fiszek (CSV/TSV). */
(() => {
  const sec = document.getElementById("sets");
  if (!sec) return;

  const LANGS = {
    es: { flag: "🇪🇸", name: "Hiszpański", code: "es-ES", keys: ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"] },
    en: { flag: "🇬🇧", name: "Angielski", code: "en-GB", keys: [] },
    it: { flag: "🇮🇹", name: "Włoski", code: "it-IT", keys: ["à", "è", "é", "ì", "ò", "ù"] },
    de: { flag: "🇩🇪", name: "Niemiecki", code: "de-DE", keys: ["ä", "ö", "ü", "ß"] },
    fr: { flag: "🇫🇷", name: "Francuski", code: "fr-FR", keys: ["à", "â", "ç", "é", "è", "ê", "ë", "î", "ï", "ô", "ù", "û", "œ"] }
  };
  const TOOLS_KEY = "ld_set_tools", TYPING_KEY = "ld_typing_cfg", LOG_KEY = "linguadesk-review-log";
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  const getSets = () => (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) ? ldStudySets : read("linguadesk-study-sets-v2", []);
  const saveSets = () => { if (typeof ldSetsSave === "function") ldSetsSave(); else write("linguadesk-study-sets-v2", getSets()); };
  const activeSet = () => (typeof ldSetsGetActive === "function" ? ldSetsGetActive() : null);
  const addReviewLog = (n) => { const log = read(LOG_KEY, {}); const k = todayKey(); log[k] = (log[k] || 0) + n; write(LOG_KEY, log); };

  function guessLang(set) {
    const t = `${set.name || ""} ${set.description || ""}`.toLowerCase();
    if (/angiel|english/.test(t)) return "en";
    if (/włos|wlos|ital/.test(t)) return "it";
    if (/niemiec|deutsch|german/.test(t)) return "de";
    if (/francus|french/.test(t)) return "fr";
    return "es";
  }
  function getTools(set) {
    const saved = read(TOOLS_KEY, {})[set.id] || {};
    const t = Object.assign({ lang: guessLang(set), side: "front" }, saved);
    if (!LANGS[t.lang]) t.lang = "es";
    return t;
  }
  function setTools(set, patch) {
    const all = read(TOOLS_KEY, {});
    all[set.id] = Object.assign(getTools(set), patch);
    write(TOOLS_KEY, all);
  }

  /* ---------- WYMOWA ---------- */
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener("voiceschanged", loadVoices); }
  function pickVoice(lang) {
    const code = LANGS[lang].code.toLowerCase(), pre = code.slice(0, 2);
    return voices.find((v) => v.lang.toLowerCase().replace("_", "-") === code) || voices.find((v) => v.lang.toLowerCase().startsWith(pre)) || null;
  }
  const cleanSpeech = (t) => String(t).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  function speak(text, lang, btn) {
    const clean = cleanSpeech(text || "");
    if (!synth || !clean) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = LANGS[lang].code;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.9;
    if (btn) {
      btn.classList.add("is-speaking");
      const off = () => btn.classList.remove("is-speaking");
      u.onend = off; u.onerror = off;
    }
    setTimeout(() => synth.speak(u), 30);
  }
  const SPEAKER = `<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;
  function speakBtn(id, title) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ld-speak-btn"; b.title = title || "Posłuchaj wymowy"; b.setAttribute("aria-label", b.title);
    if (id) b.id = id;
    b.innerHTML = SPEAKER;
    return b;
  }

  /* ---------- STYLE ---------- */
  const css = `
  .ld-speak-btn{width:38px;height:38px;border-radius:50%;border:1px solid var(--border,rgba(128,128,128,.3));background:transparent;color:var(--accent,#7c6cf0);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex-shrink:0;transition:background .15s,transform .15s}
  .ld-speak-btn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
  .ld-speak-btn:hover{background:rgba(128,128,128,.14);transform:scale(1.06)}
  .ld-speak-btn.is-speaking{background:color-mix(in srgb,var(--accent,#7c6cf0) 18%,transparent);border-color:var(--accent,#7c6cf0)}
  .ld-speak-row{display:flex;justify-content:center;margin:12px 0 0}
  .ld-quiz-speak{margin:-8px 0 14px}
  #ld-review-overlay .ld-rv-card{position:relative}
  #ld-review-overlay .ld-rv-card .ld-speak-btn{position:absolute;top:10px;right:10px}
  .ld-st-bar{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:flex-end;margin:0 0 16px;padding:12px 14px;border-radius:14px;background:rgba(128,128,128,.07)}
  .ld-st-grp span.ld-st-lab{display:block;margin-bottom:6px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#8b93a1)}
  .ld-st-seg{display:flex;gap:4px;padding:4px;border-radius:12px;background:rgba(128,128,128,.15)}
  .ld-st-seg button{border:0;border-radius:9px;padding:7px 11px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
  .ld-st-seg button:not(.on):hover{background:rgba(128,128,128,.2)}
  .ld-st-seg button.on{background:var(--accent,#7c6cf0);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.18)}
  .ld-ty-box{max-width:650px;margin:0 auto;padding:26px;border-radius:18px;background:var(--white,#fff);border:1px solid var(--border,rgba(128,128,128,.25))}
  .ld-ty-box h3{margin:0 0 6px;font-size:20px}
  .ld-ty-box p.ld-ty-sub{margin:0 0 18px;color:var(--muted,#8b93a1);font-size:13px}
  .ld-ty-opts{display:grid;gap:14px;margin-bottom:20px}
  .ld-ty-top{display:flex;justify-content:space-between;font-size:12px;color:var(--muted,#8b93a1)}
  .ld-ty-prog{height:6px;border-radius:99px;background:rgba(128,128,128,.2);overflow:hidden;margin:10px 0 24px}
  .ld-ty-prog i{display:block;height:100%;background:var(--accent,#7c6cf0);transition:width .25s}
  .ld-ty-label{font-size:10.5px;font-weight:700;letter-spacing:.1em;color:var(--muted,#8b93a1)}
  .ld-ty-prompt{display:flex;align-items:center;gap:12px;margin:8px 0 18px;font-size:28px;font-weight:700;overflow-wrap:anywhere}
  .ld-ty-input{width:100%;box-sizing:border-box;padding:14px 16px;border-radius:12px;border:2px solid var(--border,rgba(128,128,128,.3));background:rgba(128,128,128,.08);color:inherit;font:inherit;font-size:18px;outline:none}
  .ld-ty-input:focus{border-color:var(--accent,#7c6cf0)}
  .ld-ty-input:disabled{opacity:.85}
  .ld-ty-keys{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .ld-ty-keys button{min-width:38px;height:36px;border-radius:9px;border:1px solid var(--border,rgba(128,128,128,.3));background:rgba(128,128,128,.1);color:inherit;font:inherit;font-size:16px;cursor:pointer}
  .ld-ty-fb{min-height:24px;margin:16px 0 4px;font-size:14px;line-height:1.5}
  .ld-ty-fb.ok{color:#1c9c55}.ld-ty-fb.bad{color:#d9423b}
  html[data-cvd="on"] .ld-ty-fb.ok{color:#0072B2}html[data-cvd="on"] .ld-ty-fb.bad{color:#D55E00}
  .ld-ty-fb b{color:inherit}
  .ld-ty-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
  .ld-ty-actions button{flex:1;min-width:140px}
  .ld-ty-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}
  .ld-ty-stats div{padding:14px 6px;border-radius:12px;background:rgba(128,128,128,.1);text-align:center;font-size:12px}
  .ld-ty-stats strong{display:block;font-size:24px}
  .ld-ty-miss{margin:14px 0;font-size:13px}
  .ld-ty-miss div{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border,rgba(128,128,128,.25))}
  .ld-ty-miss small{color:var(--muted,#8b93a1)}
  .ld-st-modal{position:fixed;inset:0;z-index:99995;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.5);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  .ld-st-dialog{width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px;padding:24px;background:#fff;color:#1d1d1f;box-shadow:0 24px 70px rgba(0,0,0,.35)}
  html[data-theme="dark"] .ld-st-dialog,body.dark-theme .ld-st-dialog{background:#1e1e22;color:#f5f5f7}
  .ld-st-dialog h3{margin:0 0 4px}
  .ld-st-dialog label{display:block;margin:14px 0 6px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;opacity:.65}
  .ld-st-dialog input[type=text],.ld-st-dialog select{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(128,128,128,.4);background:rgba(128,128,128,.1);color:inherit;font:inherit;font-size:14px}
  .ld-st-row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .ld-st-check{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13px}
  .ld-st-prev{margin-top:14px;border-radius:12px;background:rgba(128,128,128,.1);padding:8px 12px;font-size:13px}
  .ld-st-prev div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid rgba(128,128,128,.2)}
  .ld-st-prev div:last-child{border:0}
  .ld-st-prev span:last-child{opacity:.7;text-align:right}
  .ld-st-actions{display:flex;gap:10px;margin-top:18px}
  .ld-st-actions button{flex:1}
  #ld-import-btn{margin-right:8px}
  @media(max-width:520px){.ld-ty-box{padding:18px}.ld-ty-prompt{font-size:22px}.ld-st-row2{grid-template-columns:1fr}}
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------- WSTRZYKIWANIE ELEMENTÓW DO UI ZESTAWÓW ---------- */
  function segHtml(grp, items, cur) {
    return `<div class="ld-st-seg" data-grp="${grp}">${items.map(([v, t]) => `<button type="button" data-v="${v}" class="${v === cur ? "on" : ""}">${t}</button>`).join("")}</div>`;
  }

  function enhance() {
    const app = document.getElementById("ld-sets-app");
    if (!app) return;

    const toggle = document.getElementById("ld-toggle-create-form");
    if (toggle && !document.getElementById("ld-import-btn")) {
      const b = document.createElement("button");
      b.type = "button"; b.id = "ld-import-btn"; b.className = "secondary-button"; b.textContent = "Importuj z pliku";
      toggle.parentNode.insertBefore(b, toggle);
    }

    const ws = app.querySelector(".ld-set-workspace");
    const set = activeSet();
    if (!ws || !set) return;
    const tools = getTools(set);
    const sw = ws.querySelector(".ld-set-mode-switch");

    if (sw && !sw.querySelector("[data-typing-tab]")) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.typingTab = "1"; b.textContent = "Pisanie";
      sw.appendChild(b);
    }
    if (sw && !document.getElementById("ld-st-bar")) {
      const bar = document.createElement("div");
      bar.id = "ld-st-bar"; bar.className = "ld-st-bar";
      bar.innerHTML = `
        <div class="ld-st-grp"><span class="ld-st-lab">Język wymowy</span>${segHtml("lang", Object.keys(LANGS).map((k) => [k, `${LANGS[k].flag} ${k.toUpperCase()}`]), tools.lang)}</div>
        <div class="ld-st-grp"><span class="ld-st-lab">Język obcy jest na</span>${segHtml("side", [["front", "Przodzie"], ["back", "Tyle"]], tools.side)}</div>
        <button type="button" class="secondary-button" id="ld-st-export">Eksportuj CSV</button>`;
      sw.parentNode.insertBefore(bar, sw);
    }

    const fs = ws.querySelector(".ld-flashcard-section");
    if (fs && synth && !fs.querySelector("#ld-fc-speak")) {
      const scene = fs.querySelector(".ld-flashcard-scene");
      if (scene) {
        const row = document.createElement("div");
        row.className = "ld-speak-row";
        row.appendChild(speakBtn("ld-fc-speak"));
        scene.insertAdjacentElement("afterend", row);
      }
    }

    const qb = ws.querySelector(".ld-quiz-box");
    if (qb && synth && !qb.querySelector("#ld-quiz-speak")) {
      const h3 = qb.querySelector("h3");
      if (h3) {
        const row = document.createElement("div");
        row.className = "ld-quiz-speak";
        row.appendChild(speakBtn("ld-quiz-speak"));
        h3.insertAdjacentElement("afterend", row);
      }
    }
  }

  let raf = 0;
  const schedule = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; enhance(); }); };
  new MutationObserver(schedule).observe(sec, { childList: true, subtree: true });
  enhance();

  /* ---------- KLIKNIĘCIA (delegacja) ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;

    const speakFc = t.closest("#ld-fc-speak");
    if (speakFc) {
      const set = activeSet(); if (!set) return;
      const tools = getTools(set);
      const el = document.querySelector(tools.side === "front" ? ".ld-flashcard-front strong" : ".ld-flashcard-back strong");
      speak(el && el.textContent, tools.lang, speakFc);
      return;
    }
    const speakQz = t.closest("#ld-quiz-speak");
    if (speakQz) {
      const set = activeSet(); if (!set) return;
      const tools = getTools(set);
      const label = (document.querySelector(".ld-quiz-label") || {}).textContent || "";
      const questionIsFront = label.trim().toUpperCase().startsWith("HISZ");
      const foreignIsQuestion = (tools.side === "front") === questionIsFront;
      let text = "";
      if (foreignIsQuestion) text = (document.querySelector(".ld-quiz-box h3") || {}).textContent;
      else {
        const ok = document.querySelector(".ld-quiz-answer.correct");
        if (ok) text = Array.from(ok.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join("") || ok.textContent.replace(/^[A-D]/, "");
      }
      speak(text, tools.lang, speakQz);
      return;
    }

    const seg = t.closest("#ld-st-bar .ld-st-seg button");
    if (seg) {
      const set = activeSet(); if (!set) return;
      const grp = seg.parentNode.dataset.grp;
      setTools(set, { [grp]: seg.dataset.v });
      seg.parentNode.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === seg));
      return;
    }
    if (t.closest("#ld-st-export")) { exportSet(); return; }
    if (t.closest("#ld-import-btn")) { openImport(); return; }

    const tab = t.closest("[data-typing-tab]");
    if (tab) {
      tab.parentNode.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === tab));
      typingSetup();
    }
  });

  /* ---------- TRYB PISANIA ---------- */
  let ty = null;
  const tyCfg = () => Object.assign({ dir: "n2f", scope: "all" }, read(TYPING_KEY, {}));

  const stripAcc = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae");
  const baseNorm = (s) => String(s).toLowerCase().replace(/[.,!?¿¡;:"“”«»…]/g, " ").replace(/\s+/g, " ").trim();
  const noParens = (s) => s.replace(/\([^)]*\)/g, " ");
  const stripArticle = (s) => s.replace(/^(el|la|los|las|un|una|unos|unas|the|a|an|der|die|das|ein|eine|il|lo|gli|i|le|les|du|des|l'|un')\s*/i, "").trim();

  function candidates(expected) {
    const parts = String(expected).split(/\s*[\/;]\s*|\s*,\s*/).filter(Boolean);
    const all = [expected, noParens(expected), ...parts, ...parts.map(noParens)];
    const out = new Set();
    all.forEach((c) => { const n = baseNorm(c); if (n) { out.add(n); out.add(stripArticle(n)); } });
    return [...out].filter(Boolean);
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function judge(input, expected) {
    const given = baseNorm(input);
    if (!given) return "bad";
    const givens = new Set([given, stripArticle(given)]);
    const cands = candidates(expected);
    for (const c of cands) for (const g of givens) if (g === c) return "ok";
    for (const c of cands) for (const g of givens) if (stripAcc(g) === stripAcc(c)) return "accent";
    for (const c of cands) for (const g of givens) { const a = stripAcc(g), b = stripAcc(c); if (b.length >= 5 && lev(a, b) <= 1) return "typo"; }
    return "bad";
  }

  const workArea = () => document.getElementById("ld-set-work-area");
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function typingSetup() {
    const area = workArea(), set = activeSet();
    if (!area || !set) return;
    const cfg = tyCfg(), tools = getTools(set), L = LANGS[tools.lang];
    const total = (set.cards || []).length;
    const unknown = (set.cards || []).filter((c) => !c.known).length;
    area.innerHTML = `
      <div class="ld-ty-box">
        <h3>Pisanie odpowiedzi</h3>
        <p class="ld-ty-sub">Widzisz słowo w jednym języku i wpisujesz tłumaczenie. Brak akcentów i drobna literówka nie przekreślą odpowiedzi.</p>
        <div class="ld-ty-opts">
          <div class="ld-st-grp"><span class="ld-st-lab">Kierunek</span>${segHtml("dir", [["n2f", `Polski → ${L.name}`], ["f2n", `${L.name} → Polski`]], cfg.dir)}</div>
          <div class="ld-st-grp"><span class="ld-st-lab">Zakres</span>${segHtml("scope", [["all", `Wszystkie (${total})`], ["unknown", `Nieopanowane (${unknown})`]], cfg.scope)}</div>
        </div>
        <div class="ld-ty-actions"><button type="button" class="primary-button" id="ld-ty-start">Zacznij</button></div>
      </div>`;
    area.querySelectorAll(".ld-st-seg button").forEach((b) => b.addEventListener("click", () => {
      const grp = b.parentNode.dataset.grp, c = tyCfg();
      c[grp] = b.dataset.v; write(TYPING_KEY, c);
      b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    }));
    document.getElementById("ld-ty-start").addEventListener("click", () => typingStart(false));
  }

  function typingStart(onlyWrong) {
    const set = activeSet(); if (!set) return;
    const cfg = tyCfg();
    let pool;
    if (onlyWrong && ty) pool = ty.wrong.map((w) => w.card);
    else pool = (set.cards || []).filter((c) => cfg.scope === "all" || !c.known);
    if (!pool.length) { alert(cfg.scope === "unknown" && !onlyWrong ? "Wszystkie fiszki są już opanowane. Wybierz zakres „Wszystkie”." : "Brak fiszek do ćwiczenia."); return; }
    ty = { setId: set.id, dir: cfg.dir, queue: shuffle(pool), i: 0, score: 0, wrong: [], answered: false };
    typingQuestion();
  }

  function typingQuestion() {
    const area = workArea(), set = activeSet();
    if (!area || !set || !ty) return;
    if (ty.i >= ty.queue.length) { typingDone(); return; }
    const tools = getTools(set), L = LANGS[tools.lang];
    const card = ty.queue[ty.i];
    const foreign = tools.side === "front" ? card.front : card.back;
    const native = tools.side === "front" ? card.back : card.front;
    const promptIsForeign = ty.dir === "f2n";
    const prompt = promptIsForeign ? foreign : native;
    const expected = promptIsForeign ? native : foreign;
    ty.cur = { card, prompt, expected, foreign };
    ty.answered = false;
    const keys = promptIsForeign ? [] : L.keys;
    area.innerHTML = `
      <div class="ld-ty-box">
        <div class="ld-ty-top"><span>Pytanie ${ty.i + 1} z ${ty.queue.length}</span><span>Poprawne: ${ty.score}</span></div>
        <div class="ld-ty-prog"><i style="width:${Math.round((ty.i / ty.queue.length) * 100)}%"></i></div>
        <span class="ld-ty-label">${promptIsForeign ? L.name.toUpperCase() : "POLSKI"}</span>
        <div class="ld-ty-prompt"><span>${esc(prompt)}</span><span id="ld-ty-speak-slot"></span></div>
        <input id="ld-ty-input" class="ld-ty-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${promptIsForeign ? "Wpisz po polsku…" : `Wpisz po ${L.name.toLowerCase().replace(/ski$/, "sku")}…`}">
        ${keys.length ? `<div class="ld-ty-keys">${keys.map((k) => `<button type="button" data-ch="${k}">${k}</button>`).join("")}</div>` : ""}
        <div id="ld-ty-fb" class="ld-ty-fb" aria-live="polite"></div>
        <div class="ld-ty-actions"><button type="button" class="primary-button" id="ld-ty-check">Sprawdź</button></div>
      </div>`;
    const input = document.getElementById("ld-ty-input");
    if (promptIsForeign && synth) {
      const sb = speakBtn("ld-ty-speak-prompt");
      sb.addEventListener("click", () => speak(foreign, tools.lang, sb));
      document.getElementById("ld-ty-speak-slot").appendChild(sb);
    }
    area.querySelectorAll(".ld-ty-keys button").forEach((b) => {
      b.addEventListener("mousedown", (ev) => ev.preventDefault());
      b.addEventListener("click", () => {
        const s = input.selectionStart ?? input.value.length, e2 = input.selectionEnd ?? s;
        input.value = input.value.slice(0, s) + b.dataset.ch + input.value.slice(e2);
        input.setSelectionRange(s + 1, s + 1); input.focus();
      });
    });
    const go = () => (ty.answered ? typingNext() : typingCheck());
    document.getElementById("ld-ty-check").addEventListener("click", go);
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); go(); } });
    input.focus();
  }

  function applySrs(card, ok) {
    const now = new Date();
    card.srsLastReview = now.toISOString();
    card.srsReviews = (card.srsReviews || 0) + 1;
    if (ok) {
      card.known = true;
      const i = Number(card.srsInterval) || 0;
      card.srsInterval = i ? Math.min(i * 2, 30) : 1;
      const n = new Date(now); n.setDate(n.getDate() + card.srsInterval);
      card.srsNextReview = n.toISOString();
    } else {
      card.known = false; card.srsInterval = 0; card.srsNextReview = now.toISOString();
    }
    saveSets(); addReviewLog(1);
  }

  function typingCheck() {
    const input = document.getElementById("ld-ty-input"), fb = document.getElementById("ld-ty-fb"), btn = document.getElementById("ld-ty-check");
    if (!input || !ty || ty.answered) return;
    if (!input.value.trim()) { fb.className = "ld-ty-fb bad"; fb.textContent = "Wpisz odpowiedź."; input.focus(); return; }
    const { card, expected, foreign } = ty.cur;
    const verdict = judge(input.value, expected);
    const ok = verdict !== "bad";
    ty.answered = true;
    input.disabled = true;
    if (ok) ty.score++; else ty.wrong.push({ card, typed: input.value.trim(), expected });
    applySrs(card, ok);
    const msg = verdict === "ok" ? "Dobrze!" : verdict === "accent" ? "Dobrze! Uwaga na akcenty." : verdict === "typo" ? "Prawie! Zaliczone, ale to literówka." : "Niestety nie.";
    fb.className = "ld-ty-fb " + (ok ? "ok" : "bad");
    fb.innerHTML = `<b>${ok ? "✓" : "✗"} ${msg}</b>${verdict === "ok" ? "" : `<br>Poprawnie: <b>${esc(expected)}</b>`}`;
    btn.textContent = ty.i + 1 >= ty.queue.length ? "Zobacz wynik" : "Dalej";
    btn.focus();
    const set = activeSet();
    if (set && synth && ty.dir === "n2f") { const t = getTools(set); speak(foreign, t.lang); }
  }

  function typingNext() { ty.i++; typingQuestion(); }

  function typingDone() {
    const area = workArea(), set = activeSet();
    if (!area || !set || !ty) return;
    const total = ty.queue.length, pct = Math.round((ty.score / total) * 100);
    if (!Array.isArray(set.quizHistory)) set.quizHistory = [];
    set.quizHistory.push({ date: new Date().toISOString(), score: ty.score, total, percentage: pct, mode: "typing" });
    saveSets();
    area.innerHTML = `
      <div class="ld-ty-box">
        <h3>${pct >= 70 ? "Świetna robota!" : pct >= 40 ? "Całkiem nieźle!" : "Ćwicz dalej!"}</h3>
        <p class="ld-ty-sub">Pisanie odpowiedzi zakończone.</p>
        <div class="ld-ty-stats"><div><strong>${total}</strong>Pytań</div><div><strong>${ty.score}</strong>Poprawnych</div><div><strong>${pct}%</strong>Wynik</div></div>
        ${ty.wrong.length ? `<div class="ld-ty-miss"><strong>Do powtórki</strong>${ty.wrong.map((w) => `<div><span>${esc(w.typed)} <small>(Twoja odpowiedź)</small></span><span>${esc(w.expected)}</span></div>`).join("")}</div>` : ""}
        <div class="ld-ty-actions">
          ${ty.wrong.length ? `<button type="button" class="primary-button" id="ld-ty-again-wrong">Powtórz błędne (${ty.wrong.length})</button>` : ""}
          <button type="button" class="secondary-button" id="ld-ty-again">Jeszcze raz</button>
          <button type="button" class="secondary-button" id="ld-ty-back">Do fiszek</button>
        </div>
      </div>`;
    if (pct >= 70 && typeof ldSRSConfetti === "function") ldSRSConfetti();
    document.getElementById("ld-ty-again-wrong")?.addEventListener("click", () => typingStart(true));
    document.getElementById("ld-ty-again").addEventListener("click", typingSetup);
    document.getElementById("ld-ty-back").addEventListener("click", () => {
      const b = document.querySelector('#ld-sets-app [data-set-mode="cards"]');
      if (b) b.click();
    });
  }

  /* ---------- EKSPORT / IMPORT CSV ---------- */
  const csvCell = (v) => { const s = String(v ?? ""); return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function exportSet() {
    const set = activeSet(); if (!set) return;
    const lines = (set.cards || []).map((c) => `${csvCell(c.front)};${csvCell(c.back)}`);
    const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${(set.name || "zestaw").replace(/[^\p{L}\p{N}_-]+/gu, "_")}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parseDelimited(text, delim) {
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"' && cell === "") q = true;
      else if (text.startsWith(delim, i)) { row.push(cell); cell = ""; i += delim.length - 1; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.some((c) => c.trim() !== "")) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    return rows;
  }
  function detectDelim(text) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 30);
    if (!lines.length) return "\t";
    const score = (d) => lines.filter((l) => l.includes(d)).length;
    const opts = ["\t", ";", ","].map((d) => [d, score(d)]).sort((a, b) => b[1] - a[1]);
    if (opts[0][1] >= lines.length * 0.6) return opts[0][0];
    if (score(" - ") >= lines.length * 0.6) return " - ";
    return opts[0][1] ? opts[0][0] : "\t";
  }
  const HEADER_WORDS = /^(term|definition|front|back|word|translation|słowo|slowo|tłumaczenie|tlumaczenie|pojęcie|pojecie|definicja|przód|przod|tył|tyl|polski|polish|english|spanish|español)$/i;
  const looksLikeHeader = (row) => row.length >= 2 && row.slice(0, 2).every((c) => HEADER_WORDS.test(c.trim()));
  const DELIM_NAMES = { auto: "Wykryj automatycznie", "\t": "Tabulator", ";": "Średnik ( ; )", ",": "Przecinek ( , )", " - ": "Myślnik ( - )" };

  function openImport() {
    const picker = document.createElement("input");
    picker.type = "file"; picker.accept = ".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values";
    picker.addEventListener("change", () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { alert("Plik jest za duży (limit 2 MB)."); return; }
      const reader = new FileReader();
      reader.onload = () => showImport(file, String(reader.result).replace(/^\ufeff/, ""));
      reader.readAsText(file, "utf-8");
    });
    picker.click();
  }

  function showImport(file, text) {
    document.getElementById("ld-st-import-modal")?.remove();
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const wrap = document.createElement("div");
    wrap.id = "ld-st-import-modal"; wrap.className = "ld-st-modal";
    wrap.innerHTML = `
      <div class="ld-st-dialog" role="dialog" aria-label="Import fiszek">
        <h3>Import fiszek</h3>
        <div style="opacity:.65;font-size:13px">Plik: ${esc(file.name)}</div>
        <label for="ld-imp-name">Nazwa zestawu</label>
        <input type="text" id="ld-imp-name" maxlength="70" value="${esc(baseName)}">
        <div class="ld-st-row2">
          <div><label for="ld-imp-delim">Separator</label>
            <select id="ld-imp-delim">${Object.keys(DELIM_NAMES).map((k) => `<option value="${k === "\t" ? "\\t" : k}">${DELIM_NAMES[k]}</option>`).join("")}</select></div>
          <div><label for="ld-imp-lang">Język obcy (wymowa)</label>
            <select id="ld-imp-lang">${Object.keys(LANGS).map((k) => `<option value="${k}">${LANGS[k].flag} ${LANGS[k].name}</option>`).join("")}</select></div>
        </div>
        <label class="ld-st-check"><input type="checkbox" id="ld-imp-header"> Pierwszy wiersz to nagłówek (pomiń)</label>
        <div id="ld-imp-info" style="margin-top:12px;font-size:13px"></div>
        <div id="ld-imp-prev" class="ld-st-prev"></div>
        <div class="ld-st-actions">
          <button type="button" class="secondary-button" id="ld-imp-cancel">Anuluj</button>
          <button type="button" class="primary-button" id="ld-imp-ok">Importuj</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    const $ = (id) => document.getElementById(id);
    $("ld-imp-lang").value = guessLang({ name: baseName, description: "" });
    let cards = [], skipped = 0;
    $("ld-imp-header").checked = false;
    let headerTouched = false;

    function recompute() {
      let d = $("ld-imp-delim").value;
      if (d === "auto") d = detectDelim(text);
      if (d === "\\t") d = "\t";
      let rows;
      if (d === " - ") rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => { const i = l.indexOf(" - "); return i < 0 ? [l] : [l.slice(0, i), l.slice(i + 3)]; });
      else rows = parseDelimited(text, d);
      if (!headerTouched) $("ld-imp-header").checked = rows.length > 1 && looksLikeHeader(rows[0]);
      if ($("ld-imp-header").checked) rows = rows.slice(1);
      cards = []; skipped = 0;
      rows.forEach((r) => {
        const front = (r[0] || "").trim(), back = (r[1] || "").trim();
        if (front && back) cards.push({ front, back, known: false }); else skipped++;
      });
      if (cards.length > 5000) { skipped += cards.length - 5000; cards = cards.slice(0, 5000); }
      $("ld-imp-info").innerHTML = cards.length
        ? `Znaleziono <b>${cards.length}</b> fiszek${skipped ? `, pominięto ${skipped} niepełnych wierszy` : ""}.`
        : `Nie znaleziono żadnych par. Spróbuj zmienić separator.`;
      $("ld-imp-prev").innerHTML = cards.slice(0, 5).map((c) => `<div><span>${esc(c.front)}</span><span>${esc(c.back)}</span></div>`).join("");
      $("ld-imp-prev").style.display = cards.length ? "" : "none";
      $("ld-imp-ok").disabled = cards.length < 2;
    }
    $("ld-imp-delim").addEventListener("change", recompute);
    $("ld-imp-header").addEventListener("change", () => { headerTouched = true; recompute(); });
    $("ld-imp-cancel").addEventListener("click", () => wrap.remove());
    wrap.addEventListener("click", (e) => { if (e.target === wrap) wrap.remove(); });
    $("ld-imp-ok").addEventListener("click", () => {
      const name = $("ld-imp-name").value.trim();
      if (!name) { alert("Wpisz nazwę zestawu."); return; }
      if (cards.length < 2) return;
      const set = { id: String(Date.now()), name, description: `Zaimportowano z pliku ${file.name}`, cards, createdAt: new Date().toISOString(), quizHistory: [] };
      const all = read(TOOLS_KEY, {}); all[set.id] = { lang: $("ld-imp-lang").value, side: "front" }; write(TOOLS_KEY, all);
      if (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) {
        ldStudySets.unshift(set);
        saveSets();
        if (typeof ldSetsRenderLibrary === "function") ldSetsRenderLibrary();
      } else {
        const list = read("linguadesk-study-sets-v2", []); list.unshift(set); write("linguadesk-study-sets-v2", list); location.reload();
      }
      wrap.remove();
    });
    recompute();
  }

  /* ---------- SŁÓWKO DNIA I POWTÓRKA: PRZYCISKI WYMOWY ---------- */
  function initDailyWord() {
    const name = document.getElementById("daily-word-name"), langSel = document.getElementById("daily-word-language");
    if (!name || !langSel || !synth || document.getElementById("ld-dw-speak")) return;
    const mk = (id, target, title) => {
      const b = speakBtn(id, title);
      b.addEventListener("click", () => { const el = document.getElementById(target); speak(el && el.textContent, langSel.value in LANGS ? langSel.value : "es", b); });
      return b;
    };
    const b1 = mk("ld-dw-speak", "daily-word-name", "Posłuchaj słowa");
    b1.style.marginLeft = "12px"; b1.style.verticalAlign = "middle";
    name.insertAdjacentElement("afterend", b1);
    const sent = document.getElementById("daily-word-sentence");
    if (sent) { const b2 = mk("ld-dw-speak-s", "daily-word-sentence", "Posłuchaj zdania"); b2.style.marginLeft = "10px"; b2.style.verticalAlign = "middle"; sent.insertAdjacentElement("afterend", b2); }
  }
  initDailyWord();

  function enhanceReview(overlay) {
    if (!synth) return;
    const card = overlay.querySelector(".ld-rv-card");
    if (!card || card.querySelector(".ld-speak-btn")) return;
    const setName = ((overlay.querySelector(".ld-rv-top span") || {}).textContent || "").split(" · ")[0].trim();
    const set = getSets().find((s) => s.name === setName);
    if (!set) return;
    const tools = getTools(set);
    const b = speakBtn();
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const el = tools.side === "front" ? overlay.querySelector(".ld-rv-text") : overlay.querySelector(".ld-rv-answer");
      speak(el && el.textContent, tools.lang, b);
    });
    card.appendChild(b);
  }
  new MutationObserver(() => {
    const ov = document.getElementById("ld-review-overlay");
    if (!ov) return;
    enhanceReview(ov);
    if (!ov.dataset.ldObs) { ov.dataset.ldObs = "1"; new MutationObserver(() => enhanceReview(ov)).observe(ov, { childList: true, subtree: true }); }
  }).observe(document.body, { childList: true });
})();
