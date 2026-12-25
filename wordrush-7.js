/* LinguaDesk – WordRush 2.0 (wordrush.js)
   Wybór języka, długości słowa (4-7), liczby prób, słowo dnia, statystyki. */
(() => {
  const WORDS = window.LD_WR_WORDS;
  const section = document.getElementById("wordrush");
  const card = section && section.querySelector(".ld-wordle-card");
  if (!WORDS || !card) return;

  const LANGS = {
    en: { flag: "🇬🇧", name: "Angielski" },
    es: { flag: "🇪🇸", name: "Hiszpański" },
    de: { flag: "🇩🇪", name: "Niemiecki" },
    pl: { flag: "🇵🇱", name: "Polski" }
  };
  const LENS = [4, 5, 6, 7];
  const TRIES = [4, 5, 6, 7, 8, 10];
  const KB = {
    en: [["Q","W","E","R","T","Y","U","I","O","P","⌫"],["A","S","D","F","G","H","J","K","L"],["Z","X","C","V","B","N","M","ENTER"]],
    pl: [["Ą","Ć","Ę","Ł","Ń","Ó","Ś","Ź","Ż"],["Q","W","E","R","T","Y","U","I","O","P","⌫"],["A","S","D","F","G","H","J","K","L"],["Z","X","C","V","B","N","M","ENTER"]],
    es: [["Q","W","E","R","T","Y","U","I","O","P","⌫"],["A","S","D","F","G","H","J","K","L","Ñ"],["Z","X","C","V","B","N","M","ENTER"]],
    de: [["Q","W","E","R","T","Y","U","I","O","P","⌫"],["A","S","D","F","G","H","J","K","L","Ä","Ö","Ü"],["Z","X","C","V","B","N","M","ß","ENTER"]]
  };
  const LETTER = { en: /^[A-Z]$/, pl: /^[A-ZĄĆĘŁŃÓŚŹŻ]$/, es: /^[A-ZÑ]$/, de: /^[A-ZÄÖÜß]$/ };
  const VOWELS = /[AEIOUYĄĘÓÄÖÜ]/;

  const CFG_KEY = "ld_wr_cfg", STATS_KEY = "ld_wr_stats", DAILY_KEY = "ld_wr_daily";
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const pad = (n) => String(n).padStart(2, "0");
  const lit = (n) => (n < 5 ? "litery" : "liter");
  const pr = (n) => (n < 5 ? "próby" : "prób");
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));

  let cfg = Object.assign({ lang: "en", len: 5, tries: 6, mode: "random" }, read(CFG_KEY, {}));
  if (!LANGS[cfg.lang]) cfg.lang = "en";
  if (!LENS.includes(cfg.len)) cfg.len = 5;
  if (!TRIES.includes(cfg.tries)) cfg.tries = 6;
  if (cfg.mode !== "daily") cfg.mode = "random";

  let stats = Object.assign({ played: 0, won: 0, streak: 0, best: 0, dist: {}, history: [] }, read(STATS_KEY, {}));

  const css = `
  .wr2-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
  .wr2-top h3{margin:0 0 2px}
  .wr2-top p{margin:0;font-size:12.5px;color:var(--muted,#8b93a1)}
  .wr2-actions{display:flex;align-items:center;gap:8px}
  .wr2-ibtn{width:38px;height:38px;border-radius:12px;border:1px solid var(--border,rgba(128,128,128,.25));background:transparent;color:inherit;display:inline-flex;align-items:center;justify-content:center;font-size:17px;line-height:1;cursor:pointer;padding:0;transition:background .15s,transform .15s}
  .wr2-ibtn:hover:not(:disabled){background:rgba(128,128,128,.14);transform:translateY(-1px)}
  .wr2-ibtn:disabled{opacity:.35;cursor:default}
  .wr2-ibtn.is-muted{opacity:.55}
  .wr2-ibtn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
  .wr2-ibtn.on{background:color-mix(in srgb,var(--accent,#7c6cf0) 16%,transparent);color:var(--accent,#7c6cf0);border-color:var(--accent,#7c6cf0)}
  .wr2-btn{height:38px;padding:0 16px;border-radius:12px;border:0;background:var(--accent,#7c6cf0);color:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
  .wr2-btn:hover{filter:brightness(1.07)}
  .wr2-panel{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px 18px;padding:14px;border-radius:16px;background:rgba(128,128,128,.07);margin-bottom:16px}
  .wr2-panel[hidden]{display:none}
  .wr2-group label{display:block;margin-bottom:7px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#8b93a1)}
  .wr2-seg{display:flex;gap:4px;padding:4px;border-radius:12px;background:rgba(128,128,128,.15)}
  .wr2-seg button{flex:1;min-width:0;border:0;border-radius:9px;padding:8px 4px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .15s,color .15s}
  .wr2-seg button:not(.on):hover{background:rgba(128,128,128,.2)}
  .wr2-seg button.on{background:var(--accent,#7c6cf0);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.2)}
  .wr2-statsbox{margin-top:16px;padding:16px;border-radius:14px;background:rgba(128,128,128,.08)}
  .wr2-statgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 14px}
  .wr2-statgrid div{padding:10px 4px;border-radius:12px;background:rgba(128,128,128,.12);text-align:center;font-size:11px}
  .wr2-statgrid strong{display:block;font-size:20px}
  .wr2-dist{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px}
  .wr2-dist b{width:14px;text-align:right}
  .wr2-dist i{display:block;height:16px;min-width:18px;border-radius:5px;background:var(--accent,#7c6cf0);color:#fff;font-style:normal;font-size:11px;line-height:16px;padding:0 6px;text-align:right}
  .wr2-modal-extra{display:flex;gap:8px;margin-top:10px}
  .wr2-modal-extra .ld-wr-modal-btn{flex:1}
  @media(max-width:560px){.wr2-actions{width:100%;justify-content:space-between}.wr2-btn{margin-left:auto}.wr2-statgrid{grid-template-columns:repeat(2,1fr)}}
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  const SOUND_ON = `<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;
  const SOUND_OFF = `<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;
  const ICON_CFG = `<svg viewBox="0 0 24 24"><path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/></svg>`;
  const ICON_HINT = `<svg viewBox="0 0 24 24"><path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.7 10.7c.8.6 1.2 1.4 1.2 2.3h5c0-.9.4-1.7 1.2-2.3A6 6 0 0 0 12 3z"/></svg>`;
  const ICON_STATS = `<svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>`;

  const seg = (id, label, items, cur) => `
    <div class="wr2-group">
      <label id="${id}-l">${label}</label>
      <div class="wr2-seg" id="${id}" role="radiogroup" aria-labelledby="${id}-l">
        ${items.map(([v, t]) => `<button type="button" role="radio" data-v="${v}" class="${String(v) === String(cur) ? "on" : ""}" aria-checked="${String(v) === String(cur)}">${t}</button>`).join("")}
      </div>
    </div>`;
  const panelOpen = localStorage.getItem("ld_wr_panel") !== "0";
  card.innerHTML = `
    <div class="wr2-top">
      <div>
        <h3>Zagraj rundę</h3>
        <p id="wr2-sub"></p>
      </div>
      <div class="wr2-actions">
        <button type="button" id="wr2-cfg-btn" class="wr2-ibtn${panelOpen ? " on" : ""}" title="Ustawienia gry" aria-label="Ustawienia gry" aria-pressed="${panelOpen}">${ICON_CFG}</button>
        <button type="button" id="wr2-sound" class="wr2-ibtn" title="Dźwięki" aria-label="Dźwięki"></button>
        <button type="button" id="wr2-hint" class="wr2-ibtn" title="Podpowiedź" aria-label="Podpowiedź" aria-pressed="false">${ICON_HINT}</button>
        <button type="button" id="wr2-stats-btn" class="wr2-ibtn" title="Statystyki" aria-label="Statystyki" aria-pressed="false">${ICON_STATS}</button>
        <button type="button" id="wr2-new" class="wr2-btn">↻ Nowa gra</button>
      </div>
    </div>
    <div id="wr2-panel" class="wr2-panel"${panelOpen ? "" : " hidden"}>
      ${seg("wr2-lang", "Język", Object.keys(LANGS).map((k) => [k, `${LANGS[k].flag} ${k.toUpperCase()}`]), cfg.lang)}
      ${seg("wr2-len", "Liczba liter", LENS.map((n) => [n, n]), cfg.len)}
      ${seg("wr2-tries", "Liczba prób", TRIES.map((n) => [n, n]), cfg.tries)}
      ${seg("wr2-mode", "Tryb", [["random", "Losowe"], ["daily", "Słowo dnia"]], cfg.mode)}
    </div>
    <div id="wr2-status" class="ld-wordle-status" aria-live="polite"></div>
    <div id="wr2-hintbox" class="ld-wordle-hint-box" hidden></div>
    <div id="wr2-board" class="ld-wordle-board"></div>
    <div id="wr2-kb" class="ld-wordle-keyboard"></div>
    <div id="wr2-statsbox" class="wr2-statsbox" hidden></div>`;

  const $ = (id) => document.getElementById(id);
  const setOn = (btn, on) => { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); };
  const board = $("wr2-board"), kbEl = $("wr2-kb"), statusEl = $("wr2-status"), hintBox = $("wr2-hintbox");
  const hintBtn = $("wr2-hint"), soundBtn = $("wr2-sound"), statsBox = $("wr2-statsbox");

  const intro = section.querySelector(".page-intro p");
  if (intro) intro.textContent = "Wybierz język, długość słowa i liczbę prób. Graj bez limitów albo spróbuj słowa dnia.";
  const promoP = document.querySelector(".wordrush-promo-content p");
  if (promoP) promoP.textContent = "Odgaduj słowa o 4–7 literach w wybranej liczbie prób. Graj bez limitów albo sprawdź słowo dnia.";

  let soundEnabled = localStorage.getItem("ld_wr_sound") !== "off";
  const SR = 22050;
  const SOUNDS = {};
  let soundWarned = false;
  function wavUri(parts) {
    const total = Math.max(...parts.map((q) => q.at + q.d));
    const n = Math.ceil(total * SR);
    const data = new Float32Array(n);
    parts.forEach((q) => {
      const start = Math.floor(q.at * SR), len = Math.floor(q.d * SR);
      for (let i = 0; i < len; i++) {
        const t = i / SR, ph = (q.f * t) % 1;
        const x = q.type === "sawtooth" ? 2 * ph - 1 : q.type === "triangle" ? 4 * Math.abs(ph - 0.5) - 1 : Math.sin(2 * Math.PI * q.f * t);
        const env = Math.min(1, i / (SR * 0.004)) * Math.pow(1 - i / len, 1.6);
        data[start + i] += x * env * q.v;
      }
    });
    const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
    const str = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)); };
    str(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, SR, true); dv.setUint32(28, SR * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    str(36, "data"); dv.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return "data:audio/wav;base64," + btoa(bin);
  }
  const DEFS = {
    key: [{ f: 620, d: 0.07, type: "triangle", v: 0.5, at: 0 }],
    del: [{ f: 380, d: 0.07, type: "triangle", v: 0.5, at: 0 }],
    error: [{ f: 190, d: 0.22, type: "sawtooth", v: 0.35, at: 0 }],
    win: [{ f: 523.25, d: 0.18, type: "sine", v: 0.6, at: 0 }, { f: 659.25, d: 0.18, type: "sine", v: 0.6, at: 0.13 }, { f: 783.99, d: 0.34, type: "sine", v: 0.6, at: 0.26 }],
    lose: [{ f: 300, d: 0.24, type: "triangle", v: 0.5, at: 0 }, { f: 220, d: 0.34, type: "triangle", v: 0.5, at: 0.2 }]
  };
  const POOL = {};
  function getPool(kind) {
    if (!POOL[kind]) {
      const uri = wavUri(DEFS[kind]);
      const size = kind === "key" || kind === "del" ? 8 : 2;
      POOL[kind] = {
        i: 0,
        list: Array.from({ length: size }, () => { const a = new Audio(uri); a.preload = "auto"; a.volume = 1; return a; })
      };
    }
    return POOL[kind];
  }
  setTimeout(() => Object.keys(DEFS).forEach(getPool), 300);
  function sound(kind) {
    if (!soundEnabled || !DEFS[kind]) return;
    try {
      const pool = getPool(kind);
      const a = pool.list[pool.i];
      pool.i = (pool.i + 1) % pool.list.length;
      a.currentTime = 0;
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => {
        if (!soundWarned) { soundWarned = true; setStatus("Przeglądarka zablokowała dźwięk. Kliknij ikonę głośnika, aby go odblokować.", true, true); }
      });
    } catch {}
  }
  function updateSoundBtn() { soundBtn.innerHTML = soundEnabled ? SOUND_ON : SOUND_OFF; soundBtn.classList.toggle("is-muted", !soundEnabled); }
  updateSoundBtn();
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("ld_wr_sound", soundEnabled ? "on" : "off");
    updateSoundBtn();
    if (soundEnabled) sound("key");
    soundBtn.blur();
  });

  const getList = () => ((WORDS[cfg.lang] && WORDS[cfg.lang][cfg.len]) || []).map((x) => ({ w: x[0], h: x[1] }));
  const hashStr = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const dailyId = () => `${todayKey()}|${cfg.lang}|${cfg.len}|${cfg.tries}`;

  let secret = null, answerSet = new Set();
  let row = 0, col = 0, guesses = [], results = [], greens = [], keyStates = {};
  let hintUsed = false;
  let over = false, busy = false, startTime = Date.now(), finalTries = 0, statusTimer = null;

  function setStatus(msg, isError = false, autoReset = false) {
    clearTimeout(statusTimer);
    statusEl.textContent = msg;
    statusEl.classList.toggle("is-error", isError);
    if (autoReset) statusTimer = setTimeout(() => { if (!over) { statusEl.classList.remove("is-error"); statusEl.textContent = idleText(); } }, 1800);
  }
  const idleText = () => `Zgadnij słowo ${LANGS[cfg.lang].flag} · ${cfg.len} ${lit(cfg.len)} · ${cfg.tries} ${pr(cfg.tries)}${cfg.mode === "daily" ? " · słowo dnia" : ""}`;
  const updateSub = () => { $("wr2-sub").textContent = `${LANGS[cfg.lang].flag} ${LANGS[cfg.lang].name} · ${cfg.len} ${lit(cfg.len)} · ${cfg.tries} ${pr(cfg.tries)}`; };

  function buildBoard() {
    const L = cfg.len, T = cfg.tries;
    board.innerHTML = "";
    board.style.setProperty("max-width", `${L * 58 + (L - 1) * 6}px`, "important");
    board.style.setProperty("grid-template-rows", `repeat(${T}, auto)`, "important");
    for (let r = 0; r < T; r++) {
      const rowEl = document.createElement("div");
      rowEl.className = "ld-wrow";
      rowEl.id = `wr2-row-${r}`;
      rowEl.style.setProperty("grid-template-columns", `repeat(${L}, 1fr)`, "important");
      for (let c = 0; c < L; c++) {
        const t = document.createElement("div");
        t.className = "ld-wtile";
        t.id = `wr2-t-${r}-${c}`;
        if (L >= 6) t.style.setProperty("font-size", "clamp(15px, 4.6vw, 20px)", "important");
        rowEl.appendChild(t);
      }
      board.appendChild(rowEl);
    }
  }

  function buildKeyboard() {
    kbEl.innerHTML = "";
    (KB[cfg.lang] || KB.en).forEach((keys) => {
      const rowEl = document.createElement("div");
      rowEl.className = "ld-wkrow";
      keys.forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ld-wkey" + (k === "ENTER" ? " wide key-enter" : k === "⌫" ? " wide" : "");
        b.textContent = k;
        b.dataset.key = k;
        b.addEventListener("click", () => { handleKey(k); b.blur(); });
        rowEl.appendChild(b);
      });
      kbEl.appendChild(rowEl);
    });
  }

  function keyColor(letter, state) {
    const rank = { absent: 1, present: 2, correct: 3 };
    if (!keyStates[letter] || rank[state] > rank[keyStates[letter]]) {
      keyStates[letter] = state;
      const b = kbEl.querySelector(`[data-key="${letter}"]`);
      if (b) { b.classList.remove("absent", "present", "correct"); b.classList.add(state); }
    }
  }

  function evaluate(guess) {
    const L = cfg.len, target = secret.w;
    const res = Array(L).fill("absent");
    const rest = target.split("");
    for (let i = 0; i < L; i++) if (guess[i] === target[i]) { res[i] = "correct"; rest[i] = null; }
    for (let i = 0; i < L; i++) {
      if (res[i] === "correct") continue;
      const idx = rest.indexOf(guess[i]);
      if (idx !== -1) { res[i] = "present"; rest[idx] = null; }
    }
    return res;
  }

  function paintRow(r, arr) {
    const res = evaluate(arr.join(""));
    res.forEach((state, i) => {
      const t = $(`wr2-t-${r}-${i}`);
      if (!t) return;
      t.textContent = arr[i];
      t.classList.add("filled", state);
      keyColor(arr[i], state);
      if (state === "correct") greens[i] = true;
    });
    return res;
  }

  function newGame() {
    const list = getList();
    if (!list.length) { setStatus("Brak słów dla tej kombinacji."); return; }
    answerSet = new Set(list.map((x) => x.w));
    secret = cfg.mode === "daily" ? list[hashStr(dailyId()) % list.length] : list[Math.floor(Math.random() * list.length)];
    row = 0; col = 0; over = false; busy = false; finalTries = 0;
    guesses = Array.from({ length: cfg.tries }, () => []);
    results = []; greens = Array(cfg.len).fill(false); keyStates = {};
    startTime = Date.now();
    hintBox.hidden = true; hintBox.textContent = "";
    hintBtn.disabled = false; hintUsed = false; setOn(hintBtn, false);
    updateSub();
    buildBoard();
    buildKeyboard();

    if (cfg.mode === "daily") {
      const rec = read(DAILY_KEY, {})[dailyId()];
      if (rec && Array.isArray(rec.guesses)) {
        rec.guesses.forEach((g) => { guesses[row] = g.split(""); results.push(paintRow(row, guesses[row])); row++; });
        if (rec.done) {
          over = true;
          finalTries = rec.won ? row : cfg.tries;
          hintBtn.disabled = true;
          setStatus(rec.won ? `Dzisiejsze słowo rozwiązane: „${secret.w}”. Wróć jutro!` : `Dzisiejsze słowo to „${secret.w}”. Wróć jutro!`);
          return;
        }
      }
    }
    setStatus(idleText());
  }

  function saveDaily(done, won) {
    const all = read(DAILY_KEY, {});
    const keep = {};
    Object.keys(all).forEach((k) => { if (k.startsWith(todayKey())) keep[k] = all[k]; });
    keep[dailyId()] = { guesses: results.map((_, i) => guesses[i].join("")), done: !!done, won: !!won };
    write(DAILY_KEY, keep);
  }

  const cache = new Map();
  async function isValid(g) {
    if (answerSet.has(g)) return true;
    if (!VOWELS.test(g) || /(.)\1\1/.test(g) || new Set(g).size < 3) return false;
    if (cfg.lang === "en") {
      if (cache.has(g)) return cache.get(g);
      try {
        const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${g.toLowerCase()}`);
        cache.set(g, r.ok);
        return r.ok;
      } catch { return true; }
    }
    return !/[^AEIOUYĄĘÓÄÖÜ]{5,}/.test(g);
  }

  function shake() {
    const el = $(`wr2-row-${row}`);
    if (!el) return;
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  }

  async function submit() {
    if (busy || over) return;
    if (col < cfg.len) { shake(); sound("error"); setStatus(`Wpisz ${cfg.len} ${lit(cfg.len)}!`, true, true); return; }
    busy = true;
    const arr = guesses[row];
    const guess = arr.join("");
    const ok = await isValid(guess);
    if (!ok) { shake(); sound("error"); setStatus("Słowo nie istnieje!", true, true); busy = false; return; }
    results.push(paintRow(row, arr));
    if (cfg.mode === "daily") saveDaily(false, false);
    if (guess === secret.w) { finish(true); }
    else {
      row++; col = 0;
      if (row >= cfg.tries) finish(false);
      else setStatus(idleText());
    }
    busy = false;
  }

  function recordResult(won, tries, secs) {
    stats.played++;
    if (won) { stats.won++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); stats.dist[tries] = (stats.dist[tries] || 0) + 1; }
    else stats.streak = 0;
    stats.history.push({ d: todayKey(), t: Date.now(), lang: cfg.lang, len: cfg.len, max: cfg.tries, tries, won, secs, mode: cfg.mode });
    if (stats.history.length > 300) stats.history = stats.history.slice(-300);
    write(STATS_KEY, stats);
    if (won) {
      const wins = (Number(localStorage.getItem("ldwrwins")) || 0) + 1;
      localStorage.setItem("ldwrwins", String(wins));
      const pill = document.querySelector(".ld-dash-pill");
      if (pill) pill.textContent = `Wygrane rundy: ${wins}`;
    }
  }

  function finish(won) {
    over = true;
    finalTries = won ? row + 1 : cfg.tries;
    hintBtn.disabled = true; setOn(hintBtn, false);
    sound(won ? "win" : "lose");
    const secs = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
    recordResult(won, finalTries, secs);
    if (cfg.mode === "daily") saveDaily(true, won);
    setStatus(won ? `Brawo! „${secret.w}”` : `Hasło: „${secret.w}”`);
    if (!statsBox.hidden) renderStats();
    setTimeout(() => showModal(won, secs), 250);
  }

  const fmtTime = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

  function confetti() {
    const colors = ["#22c55e", "#f59e0b", "#7c6cf0", "#007aff", "#ff2d55", "#ffcc00"];
    for (let i = 0; i < 65; i++) {
      const p = document.createElement("div");
      p.className = "ld-wr-confetti";
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDuration = 1.8 + Math.random() * 1.4 + "s";
      p.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 3600);
    }
  }

  function shareText(won) {
    const cvd = document.documentElement.getAttribute("data-cvd") === "on";
    const map = { correct: cvd ? "🟦" : "🟩", present: cvd ? "🟧" : "🟨", absent: "⬛" };
    const grid = results.map((r) => r.map((x) => map[x]).join("")).join("\n");
    return `LinguaDesk WordRush ${LANGS[cfg.lang].flag} ${cfg.len} ${lit(cfg.len)}${cfg.mode === "daily" ? " · słowo dnia " + todayKey() : ""}\n${won ? finalTries : "X"}/${cfg.tries}\n${grid}`;
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = document.createElement("textarea");
      t.value = text; document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
  }

  function showModal(won, secs) {
    $("ld-wr-modal-backdrop")?.remove();
    if (won) confetti();
    const daily = cfg.mode === "daily";
    const b = document.createElement("div");
    b.id = "ld-wr-modal-backdrop";
    b.className = "ld-wr-modal-backdrop";
    b.innerHTML = `
      <div class="ld-wr-modal">
        <div class="ld-wr-modal-emoji">${won ? "🎉" : "😔"}</div>
        <h3>${won ? "Dobra robota!" : "Nie tym razem!"}</h3>
        <p>${won ? "Udało Ci się odgadnąć hasło." : "Zabrakło prób — poniżej poprawne słowo:"}</p>
        <div class="ld-wr-answer-box">${esc(secret.w)}</div>
        <p style="margin-top:-8px;margin-bottom:18px;font-weight:600;">Znaczenie: ${esc(secret.h)}</p>
        <div class="ld-wr-stats">
          <div class="ld-wr-stat"><strong>${won ? finalTries : "—"} / ${cfg.tries}</strong><span>Próby</span></div>
          <div class="ld-wr-stat"><strong>${fmtTime(secs)}</strong><span>Czas</span></div>
        </div>
        <div class="wr2-modal-extra">
          <button type="button" class="ld-wr-modal-btn" id="wr2-share">Kopiuj wynik</button>
          <button type="button" class="ld-wr-modal-btn" id="wr2-again">${daily ? "Zamknij" : won ? "Zagraj ponownie" : "Spróbuj jeszcze raz"}</button>
        </div>
      </div>`;
    document.body.appendChild(b);
    $("wr2-share").addEventListener("click", async (e) => { await copyText(shareText(won)); e.target.textContent = "✓ Skopiowano"; });
    $("wr2-again").addEventListener("click", () => { b.remove(); if (!daily) newGame(); });
    b.addEventListener("click", (e) => { if (e.target === b) b.remove(); });
  }

  function renderStats() {
    const s = stats;
    const pct = s.played ? Math.round((s.won / s.played) * 100) : 0;
    const maxKey = Math.max(cfg.tries, ...Object.keys(s.dist).map(Number), 1);
    const maxVal = Math.max(1, ...Object.values(s.dist));
    let dist = "";
    for (let i = 1; i <= maxKey; i++) {
      const v = s.dist[i] || 0;
      dist += `<div class="wr2-dist"><b>${i}</b><i style="width:${Math.max(8, Math.round((v / maxVal) * 100))}%">${v}</i></div>`;
    }
    statsBox.innerHTML = `
      <strong>Twoje statystyki WordRush</strong>
      <div class="wr2-statgrid">
        <div><strong>${s.played}</strong>Rozegrane</div>
        <div><strong>${pct}%</strong>Wygrane</div>
        <div><strong>${s.streak}</strong>Seria</div>
        <div><strong>${s.best}</strong>Najlepsza seria</div>
      </div>
      <div style="font-size:12px;opacity:.7;margin-bottom:6px">Rozkład prób w wygranych grach</div>
      ${dist}
      <button type="button" class="ld-wordle-hint-btn" id="wr2-reset-stats" style="margin-top:12px">Wyczyść statystyki</button>`;
    $("wr2-reset-stats").addEventListener("click", () => {
      if (!confirm("Wyczyścić statystyki WordRush?")) return;
      stats = { played: 0, won: 0, streak: 0, best: 0, dist: {}, history: [] };
      write(STATS_KEY, stats);
      renderStats();
    });
  }

  $("wr2-stats-btn").addEventListener("click", (e) => {
    statsBox.hidden = !statsBox.hidden;
    setOn(e.currentTarget, !statsBox.hidden);
    if (!statsBox.hidden) { renderStats(); statsBox.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
    e.currentTarget.blur();
  });

  hintBtn.addEventListener("click", () => {
    if (over || !secret) return;
    if (hintUsed) {
      hintBox.hidden = !hintBox.hidden;
      setOn(hintBtn, !hintBox.hidden);
      hintBtn.blur();
      return;
    }
    const unknown = [];
    for (let i = 0; i < cfg.len; i++) if (!greens[i]) unknown.push(i);
    if (!unknown.length) hintBox.textContent = "💡 Masz już wszystkie litery na zielono!";
    else { const p = unknown[Math.floor(Math.random() * unknown.length)]; hintBox.textContent = `💡 Podpowiedź: ${p + 1}. litera to „${secret.w[p]}”`; }
    hintUsed = true;
    hintBox.hidden = false;
    setOn(hintBtn, true);
    hintBtn.blur();
  });

  function handleKey(key) {
    if (over || busy) return;
    if (key === "ENTER") { submit(); return; }
    if (key === "⌫" || key === "BACKSPACE") {
      if (col > 0) {
        col--; guesses[row].pop();
        const t = $(`wr2-t-${row}-${col}`);
        t.textContent = ""; t.classList.remove("filled");
        sound("del");
      }
      return;
    }
    if ((LETTER[cfg.lang] || LETTER.en).test(key) && col < cfg.len) {
      guesses[row][col] = key;
      const t = $(`wr2-t-${row}-${col}`);
      t.textContent = key; t.classList.add("filled");
      sound("key");
      col++;
    }
  }

  window.addEventListener("keydown", (e) => {
    if (!section.classList.contains("active")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key === "ß" ? "ß" : e.key.toUpperCase();
    const isGameKey = k === "ENTER" || k === "BACKSPACE" || (LETTER[cfg.lang] || LETTER.en).test(k);
    if (!isGameKey) return;
    e.stopImmediatePropagation();
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if ($("ld-wr-modal-backdrop")) return;
    e.preventDefault();
    handleKey(k);
  }, true);

  function markSeg(id, v) {
    $(id).querySelectorAll("button").forEach((b) => {
      const on = b.dataset.v === String(v);
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", String(on));
    });
  }
  function bindSeg(id, key, conv) {
    $(id).addEventListener("click", (e) => {
      const b = e.target.closest("button[data-v]");
      if (!b) return;
      cfg[key] = conv(b.dataset.v);
      write(CFG_KEY, cfg);
      markSeg(id, b.dataset.v);
      b.blur();
      newGame();
    });
  }
  bindSeg("wr2-lang", "lang", String);
  bindSeg("wr2-len", "len", Number);
  bindSeg("wr2-tries", "tries", Number);
  bindSeg("wr2-mode", "mode", String);

  $("wr2-cfg-btn").addEventListener("click", (e) => {
    const panel = $("wr2-panel");
    panel.hidden = !panel.hidden;
    setOn(e.currentTarget, !panel.hidden);
    localStorage.setItem("ld_wr_panel", panel.hidden ? "0" : "1");
    e.currentTarget.blur();
  });

  $("wr2-new").addEventListener("click", (e) => {
    if (cfg.mode === "daily" && over) { setStatus("Słowo dnia można zagrać raz dziennie. Zmień tryb na „Losowe”.", true, true); e.currentTarget.blur(); return; }
    newGame();
    e.currentTarget.blur();
  });

  newGame();
})();
