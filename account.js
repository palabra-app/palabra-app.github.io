/* Palabra – konto, logowanie i synchronizacja (account.js) – Supabase
   Wymaga pliku supabase-config.js (adres projektu + klucz "anon/publishable").
   Ładuj PO script.js:  <script src="supabase-config.js"></script>  <script src="account.js"></script> */
(() => {
  const CFG = window.LD_SUPABASE || {};
  const CONFIGURED = !!(CFG.url && CFG.anonKey) && !/TWOJ|YOUR|xxxx/i.test(String(CFG.url) + String(CFG.anonKey));
  const TABLE = CFG.table || "user_data";
  const META = "ld_sync_meta";
  const SYNC_RE = /^(linguadesk-|ld_)/;
  const SKIP = new Set([META, "ld_wr_panel"]);
  const MAX_BYTES = 6 * 1024 * 1024;

  const LS = window.localStorage;
  const rawGet = Storage.prototype.getItem, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const J = (s, f) => { try { const v = JSON.parse(s); return v == null ? f : v; } catch { return f; } };
  const isSync = (k) => typeof k === "string" && SYNC_RE.test(k) && !SKIP.has(k);
  const siteUrl = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const fmt = (iso) => { try { return new Date(iso).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };

  let sb = null, user = null, applying = false, busy = false, pushTimer = null, lastRemoteCheck = 0;
  let status = { state: "off", text: "" };
  let overlay = null;

  /* ---------- META (stan synchronizacji tego urządzenia) ---------- */
  const meta = () => J(rawGet.call(LS, META), {});
  const saveMeta = (m) => rawSet.call(LS, META, JSON.stringify(m));

  /* ---------- PRZECHWYTYWANIE ZMIAN W localStorage ---------- */
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === LS && isSync(k)) changed(); };
  Storage.prototype.removeItem = function (k) { rawRemove.call(this, k); if (this === LS && isSync(k)) changed(); };
  function changed() {
    if (applying) return;
    const m = meta(); m.dirty = true; saveMeta(m);
    if (user) { setStatus("pending"); schedulePush(); }
  }
  function schedulePush() { clearTimeout(pushTimer); pushTimer = setTimeout(() => push(false), 4000); }

  function collectLocal() {
    const out = {};
    for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (isSync(k)) out[k] = rawGet.call(LS, k); }
    return out;
  }
  const isDefaultNote = (n) => !!n && n.title === "Pierwsza notatka" && /^Dodaj własną kategorię/.test(n.body || "") && !(n.attachments || []).length;
  /* Czy na tym urządzeniu są prawdziwe dane użytkownika (a nie tylko domyślne wartości aplikacji)? */
  function hasLocalData() {
    const get = (k, f) => J(rawGet.call(LS, k), f);
    if ((get("linguadesk-study-sets-v2", [])).length) return true;
    if ((get("linguadesk-calendar-events", [])).length) return true;
    if (Object.keys(get("linguadesk-review-log", {})).length) return true;
    if (Object.keys(get("linguadesk-learning-activity", {})).length) return true;
    if (Object.values(get("linguadesk-learning-progress", {})).some((x) => Array.isArray(x) && x.length)) return true;
    if ((get("linguadesk-daily-word-saved", [])).length) return true;
    if ((get("ld_exercise_history", [])).length || (get("ld_daily_session_log", [])).length) return true;
    if (((get("ld_wr_stats", { history: [] })).history || []).length) return true;
    const notes = get("ld_notes_v6", []);
    if (notes.some((n) => !isDefaultNote(n))) return true;
    return false;
  }

  /* ---------- SCALANIE ---------- */
  const uniqBy = (arr, keyFn) => { const seen = new Set(), out = []; arr.forEach((x) => { const k = keyFn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }); return out; };
  const MERGE = {
    "linguadesk-study-sets-v2": (a, b) => {
      const A = J(a, []), B = J(b, []), byId = new Map();
      A.forEach((s) => byId.set(String(s.id), s));
      B.forEach((s) => {
        const id = String(s.id), mine = byId.get(id);
        if (!mine) { byId.set(id, s); return; }
        const cards = new Map();
        [...(s.cards || []), ...(mine.cards || [])].forEach((c) => {
          const k = c.front + "\u0001" + c.back, prev = cards.get(k);
          if (!prev || (Number(c.srsReviews) || 0) > (Number(prev.srsReviews) || 0)) cards.set(k, c);
        });
        const qh = uniqBy([...(mine.quizHistory || []), ...(s.quizHistory || [])], (q) => q.date + "|" + q.score + "|" + q.total);
        byId.set(id, Object.assign({}, s, mine, { cards: [...cards.values()], quizHistory: qh }));
      });
      return JSON.stringify([...byId.values()]);
    },
    "linguadesk-review-log": (a, b) => { const A = J(a, {}), B = J(b, {}), o = Object.assign({}, B); Object.keys(A).forEach((d) => { o[d] = Math.max(Number(A[d]) || 0, Number(B[d]) || 0); }); return JSON.stringify(o); },
    "linguadesk-learning-activity": (a, b) => { const A = J(a, {}), B = J(b, {}), o = {}; new Set([...Object.keys(A), ...Object.keys(B)]).forEach((d) => { o[d] = [...new Set([...(A[d] || []), ...(B[d] || [])])]; }); return JSON.stringify(o); },
    "linguadesk-learning-progress": (a, b) => { const A = J(a, {}), B = J(b, {}), o = {}; new Set([...Object.keys(A), ...Object.keys(B)]).forEach((l) => { o[l] = [...new Set([...(A[l] || []), ...(B[l] || [])])].sort((x, y) => x - y); }); return JSON.stringify(o); },
    "linguadesk-calendar-events": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (e) => String(e.id))),
    "ld_notes_v6": (a, b) => { const all = uniqBy([...J(a, []), ...J(b, [])], (n) => String(n.id)); return JSON.stringify(all.some((n) => !isDefaultNote(n)) ? all.filter((n) => !isDefaultNote(n)) : all.slice(0, 1)); },
    "ld_note_cats_v4": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (c) => c.name)),
    "linguadesk-daily-word-saved": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (w) => [w.language, w.date, w.word].join("|"))),
    "linguadesk-recent-activity": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (h) => [h.date, h.level, h.topicIndex].join("|")).slice(0, 30)),
    "ld_daily_session_log": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (r) => r.ts).sort((x, y) => x.ts - y.ts).slice(-120)),
    "ld_exercise_history": (a, b) => JSON.stringify(uniqBy([...J(a, []), ...J(b, [])], (h) => JSON.stringify(h)).slice(-300)),
    "ld_wr_stats": (a, b) => { const A = J(a, { history: [] }), B = J(b, { history: [] }); return JSON.stringify(Object.assign({}, B, A, { history: uniqBy([...(A.history || []), ...(B.history || [])], (h) => JSON.stringify(h)) })); },
    "ld_set_tools": (a, b) => JSON.stringify(Object.assign({}, J(b, {}), J(a, {}))),
    "ld_daily_session": (a, b) => { const A = J(a, {}), B = J(b, {}); return JSON.stringify((A.ts || 0) >= (B.ts || 0) ? A : B); }
  };
  function mergeAll(local, cloud) {
    const out = {};
    new Set([...Object.keys(local), ...Object.keys(cloud)]).forEach((k) => {
      const a = local[k], b = cloud[k];
      if (a == null) out[k] = b; else if (b == null) out[k] = a;
      else if (a === b) out[k] = a;
      else out[k] = MERGE[k] ? MERGE[k](a, b) : a;
    });
    return out;
  }

  /* ---------- OPERACJE W CHMURZE ---------- */
  async function pull() {
    const r = await sb.from(TABLE).select("data,updated_at").eq("user_id", user.id).maybeSingle();
    if (r.error) throw r.error;
    return r.data || null;
  }
  function applyKeys(keys, removeMissing) {
    applying = true;
    try {
      if (removeMissing) { const del = []; for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (isSync(k) && !(k in keys)) del.push(k); } del.forEach((k) => rawRemove.call(LS, k)); }
      Object.keys(keys).forEach((k) => { if (isSync(k)) rawSet.call(LS, k, keys[k]); });
    } finally { applying = false; }
  }
  function reloadSoon(text) { toast(text); setTimeout(() => location.reload(), 1100); }

  async function push(force) {
    if (!sb || !user || busy) return;
    busy = true; setStatus("syncing");
    try {
      const payload = { version: 1, keys: collectLocal() };
      if (JSON.stringify(payload).length > MAX_BYTES) throw new Error("Dane są zbyt duże do synchronizacji (limit ok. 6 MB). Usuń duże załączniki z notatek.");
      if (!force) {
        const r = await sb.from(TABLE).select("updated_at").eq("user_id", user.id).maybeSingle();
        if (r.error) throw r.error;
        if (r.data && r.data.updated_at !== meta().cloudStamp) { busy = false; return await autoMerge(); }
      }
      const stamp = new Date().toISOString();
      const res = await sb.from(TABLE).upsert({ user_id: user.id, data: payload, updated_at: stamp }, { onConflict: "user_id" }).select("updated_at").single();
      if (res.error) throw res.error;
      const m = meta(); m.userId = user.id; m.cloudStamp = res.data.updated_at; m.dirty = false; m.lastSync = new Date().toISOString(); saveMeta(m);
      setStatus("ok");
    } catch (e) { setStatus("error", errText(e)); }
    finally { busy = false; }
  }

  async function autoMerge() {
    if (!sb || !user) return;
    busy = true; setStatus("syncing");
    try {
      const cloud = await pull();
      const merged = mergeAll(collectLocal(), cloud ? cloud.data.keys || {} : {});
      applyKeys(merged, false);
      busy = false;
      await push(true);
      reloadSoon("Połączono dane z innego urządzenia.");
    } catch (e) { busy = false; setStatus("error", errText(e)); }
  }
  async function useCloud(cloud) {
    applyKeys(cloud.data.keys || {}, true);
    const m = meta(); m.userId = user.id; m.cloudStamp = cloud.updated_at; m.dirty = false; m.lastSync = new Date().toISOString(); saveMeta(m);
    reloadSoon("Wczytano dane z chmury.");
  }

  async function reconcile() {
    if (!sb || !user || busy) return;
    busy = true; setStatus("syncing");
    try {
      const cloud = await pull();
      const m = meta(), same = m.userId === user.id;
      busy = false;
      if (!cloud) { if (hasLocalData()) await push(true); else { const mm = meta(); mm.userId = user.id; mm.dirty = false; saveMeta(mm); setStatus("ok"); } return; }
      if (same && m.cloudStamp === cloud.updated_at) { if (m.dirty) await push(false); else setStatus("ok"); return; }
      if (same && !m.dirty) return useCloud(cloud);
      if (!hasLocalData()) return useCloud(cloud);
      setStatus("conflict");
      openConflict(cloud);
    } catch (e) { busy = false; setStatus("error", errText(e)); }
  }

  async function checkRemote() {
    if (!sb || !user || busy || Date.now() - lastRemoteCheck < 15000) return;
    lastRemoteCheck = Date.now();
    try {
      const r = await sb.from(TABLE).select("updated_at").eq("user_id", user.id).maybeSingle();
      if (r.error || !r.data) return;
      const m = meta();
      if (r.data.updated_at !== m.cloudStamp) { if (m.dirty) await autoMerge(); else { const cloud = await pull(); if (cloud) await useCloud(cloud); } }
    } catch { /* offline */ }
  }

  /* ---------- KOMUNIKATY / STATUS ---------- */
  function errText(e) {
    const m = String((e && (e.message || e.error_description)) || e || "");
    if (/Invalid login credentials/i.test(m)) return "Nieprawidłowy e-mail lub hasło.";
    if (/Email not confirmed/i.test(m)) return "Potwierdź adres e-mail (link jest w skrzynce) i zaloguj się ponownie.";
    if (/already registered|already been registered/i.test(m)) return "Konto z tym adresem e-mail już istnieje. Spróbuj się zalogować.";
    if (/at least \d+ characters/i.test(m)) return "Hasło jest za krótkie (minimum 6 znaków, zalecane 8+).";
    if (/rate limit|too many/i.test(m)) return "Za dużo prób. Poczekaj chwilę i spróbuj ponownie.";
    if (/Failed to fetch|NetworkError|network/i.test(m)) return "Brak połączenia z internetem. Zmiany wyślą się, gdy wróci sieć.";
    if (/relation .* does not exist|schema cache/i.test(m)) return "W bazie brak tabeli „" + TABLE + "”. Uruchom skrypt SQL z instrukcji.";
    return m || "Coś poszło nie tak.";
  }
  function toast(text) {
    let t = document.getElementById("ld-acc-toast");
    if (!t) { t = document.createElement("div"); t.id = "ld-acc-toast"; document.body.appendChild(t); }
    t.textContent = text; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200);
  }
  function setStatus(state, text) {
    status = { state, text: text || "" };
    refreshSettingsCard();
    const box = overlay && overlay.querySelector("[data-acc-status]");
    if (box) box.textContent = statusLine();
  }
  function statusLine() {
    const m = meta();
    switch (status.state) {
      case "syncing": return "Synchronizacja…";
      case "pending": return "Zmiany czekają na wysłanie…";
      case "error": return "Błąd: " + status.text;
      case "conflict": return "Dane na tym urządzeniu i w chmurze różnią się.";
      case "ok": return m.lastSync ? "Zsynchronizowano " + fmt(m.lastSync) : "Zsynchronizowano";
      default: return user ? "Połączono z kontem." : "Nie jesteś zalogowany.";
    }
  }

  /* ---------- STYL ---------- */
  const st = document.createElement("style");
  st.textContent = `
  #ld-acc-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);z-index:10010;background:#1f2430;color:#fff;padding:12px 18px;border-radius:12px;font-size:14px;opacity:0;pointer-events:none;transition:all .25s;max-width:calc(100vw - 32px);text-align:center}
  #ld-acc-toast.show{opacity:1;transform:translate(-50%,0)}
  #ld-acc-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,24,38,.55);backdrop-filter:blur(6px);overflow-y:auto}
  #ld-acc-overlay .ld-acc-box{width:100%;max-width:460px;max-height:calc(100vh - 32px);overflow-y:auto;box-sizing:border-box;background:var(--surface,#fff);color:var(--text);border-radius:24px;padding:26px;box-shadow:0 24px 70px rgba(0,0,0,.28)}
  #ld-acc-overlay h2{margin:0 0 4px;font-size:22px}
  #ld-acc-overlay .ld-acc-sub{margin:0 0 18px;color:var(--muted);font-size:14px;line-height:1.55}
  #ld-acc-overlay .ld-acc-close{float:right;border:0;background:transparent;color:var(--muted);font:inherit;font-size:14px;cursor:pointer;padding:4px}
  #ld-acc-overlay .ld-acc-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;background:var(--surface-secondary,rgba(128,128,128,.12));margin-bottom:18px}
  #ld-acc-overlay .ld-acc-tabs button{flex:1;border:0;background:transparent;color:var(--muted);font:inherit;font-size:14px;font-weight:600;padding:10px;border-radius:10px;cursor:pointer}
  #ld-acc-overlay .ld-acc-tabs button.on{background:var(--surface,#fff);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.08)}
  #ld-acc-overlay label{display:block;font-size:13px;font-weight:600;margin:12px 0 6px}
  #ld-acc-overlay input[type=email],#ld-acc-overlay input[type=password]{width:100%;box-sizing:border-box;min-height:48px;padding:0 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text);font:inherit;font-size:16px}
  #ld-acc-overlay input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}
  #ld-acc-overlay .ld-acc-btn{width:100%;min-height:50px;margin-top:16px}
  #ld-acc-overlay .ld-acc-alt{width:100%;min-height:46px;margin-top:10px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text);font:inherit;font-weight:600;cursor:pointer}
  #ld-acc-overlay .ld-acc-link{border:0;background:transparent;color:var(--accent);font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:10px 0 0}
  #ld-acc-overlay .ld-acc-msg{margin-top:14px;padding:12px 14px;border-radius:12px;font-size:13px;line-height:1.5;display:none}
  #ld-acc-overlay .ld-acc-msg.err{display:block;background:rgba(227,107,107,.12);color:#d65f5f}
  #ld-acc-overlay .ld-acc-msg.ok{display:block;background:rgba(69,185,149,.13);color:#299b79}
  #ld-acc-overlay ul.ld-acc-perks{margin:0 0 4px;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.8}
  #ld-acc-overlay .ld-acc-who{display:flex;align-items:center;gap:14px;margin:6px 0 16px}
  #ld-acc-overlay .ld-acc-av{width:50px;height:50px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;font-weight:700;font-size:20px}
  #ld-acc-overlay .ld-acc-who strong{display:block;overflow-wrap:anywhere}
  #ld-acc-overlay .ld-acc-who span{font-size:13px;color:var(--muted)}
  #ld-acc-overlay details{margin-top:16px;font-size:13px;color:var(--muted)}
  #ld-acc-overlay details summary{cursor:pointer;font-weight:600}
  #ld-acc-overlay code{font-size:12px;background:var(--surface-secondary,rgba(128,128,128,.14));padding:2px 6px;border-radius:6px}
  #ld-acc-settings-card{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 20px}
  #ld-acc-settings-card .ld-acc-set-body{flex:1 1 240px}
  #ld-acc-settings-card h3{margin:0 0 4px}
  #ld-acc-settings-card p{margin:0;color:var(--muted);font-size:14px}`;
  document.head.appendChild(st);

  /* ---------- OKNO KONTA ---------- */
  function openOverlay(html) {
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ld-acc-overlay";
      overlay.innerHTML = '<div class="ld-acc-box" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(overlay);
      overlay.addEventListener("click", (e) => { if (e.target === overlay) closeOverlay(); });
    }
    overlay.querySelector(".ld-acc-box").innerHTML = html;
    const x = overlay.querySelector(".ld-acc-close"); if (x) x.addEventListener("click", closeOverlay);
    return overlay.querySelector(".ld-acc-box");
  }
  function closeOverlay() { if (overlay) overlay.remove(); overlay = null; }
  const msgBox = () => overlay && overlay.querySelector(".ld-acc-msg");
  function showMsg(kind, text) { const m = msgBox(); if (m) { m.className = "ld-acc-msg " + kind; m.textContent = text; } }

  function openAccount() {
    if (!CONFIGURED) return openSetupHelp();
    if (!sb) { openOverlay('<button class="ld-acc-close">✕</button><h2>Konto</h2><p class="ld-acc-sub">Ładowanie…</p>'); return loadLib().then(() => openAccount()).catch(() => openOverlay('<button class="ld-acc-close">✕</button><h2>Konto</h2><p class="ld-acc-sub">Nie udało się wczytać modułu logowania. Sprawdź połączenie z internetem.</p>')); }
    user ? renderLoggedIn() : renderAuth("login");
  }
  function openSetupHelp() {
    openOverlay(`<button class="ld-acc-close">✕</button><h2>Konto i synchronizacja</h2>
      <p class="ld-acc-sub">Logowanie nie jest jeszcze skonfigurowane. Uzupełnij plik <code>supabase-config.js</code> adresem projektu i kluczem publicznym z Supabase (Project Settings → API), a potem odśwież stronę.</p>
      <ul class="ld-acc-perks"><li>synchronizacja fiszek, wyników i serii między urządzeniami,</li><li>kopia zapasowa danych w chmurze,</li><li>wejście do przyszłych funkcji dla zalogowanych (np. asystent AI).</li></ul>`);
  }

  function renderAuth(mode) {
    const reg = mode === "register";
    const box = openOverlay(`<button class="ld-acc-close">✕</button>
      <h2>${reg ? "Załóż konto" : "Zaloguj się"}</h2>
      <p class="ld-acc-sub">Konto synchronizuje Twoje zestawy, wyniki, notatki i kalendarz między telefonem a komputerem i działa jak kopia zapasowa.</p>
      <div class="ld-acc-tabs"><button type="button" data-mode="login" class="${reg ? "" : "on"}">Logowanie</button><button type="button" data-mode="register" class="${reg ? "on" : ""}">Rejestracja</button></div>
      <form id="ld-acc-form" novalidate>
        <label for="ld-acc-email">Adres e-mail</label>
        <input id="ld-acc-email" type="email" autocomplete="email" inputmode="email" required>
        <label for="ld-acc-pass">Hasło</label>
        <input id="ld-acc-pass" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required>
        ${reg ? '<label for="ld-acc-pass2">Powtórz hasło</label><input id="ld-acc-pass2" type="password" autocomplete="new-password" required>' : ""}
        ${reg ? '<div class="ld-acc-roles-title">Jestem</div><div class="ld-acc-roles"><label class="ld-acc-role"><input type="radio" name="ld-acc-role" value="student" checked><span>Uczeń</span></label><label class="ld-acc-role"><input type="radio" name="ld-acc-role" value="teacher"><span>Nauczyciel</span></label></div>' : ""}
        <button class="primary-button ld-acc-btn" type="submit">${reg ? "Utwórz konto" : "Zaloguj się"}</button>
      </form>
      ${CFG.google ? '<button type="button" class="ld-acc-alt" id="ld-acc-google">Kontynuuj przez Google</button>' : ""}
      ${reg ? "" : '<button type="button" class="ld-acc-link" id="ld-acc-forgot">Nie pamiętam hasła</button>'}
      <div class="ld-acc-msg"></div>`);
    box.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => renderAuth(b.dataset.mode)));
    box.querySelector("#ld-acc-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = box.querySelector("#ld-acc-email").value.trim(), pass = box.querySelector("#ld-acc-pass").value;
      if (!email || !pass) return showMsg("err", "Wpisz e-mail i hasło.");
      const btn = box.querySelector(".ld-acc-btn"); btn.disabled = true;
      try {
        if (reg) {
          if (pass.length < 8) throw new Error("Hasło powinno mieć co najmniej 8 znaków.");
          if (pass !== box.querySelector("#ld-acc-pass2").value) throw new Error("Hasła nie są takie same.");
          const { data, error } = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: siteUrl(), data: { role: ((box.querySelector('input[name="ld-acc-role"]:checked') || {}).value === "teacher") ? "teacher" : "student" } } });
          if (error) throw error;
          if (!data.session) showMsg("ok", "Konto utworzone. Kliknij link potwierdzający w wiadomości e-mail, a potem zaloguj się.");
          else closeOverlay();
        } else {
          const { error } = await sb.auth.signInWithPassword({ email, password: pass });
          if (error) throw error;
        }
      } catch (err) { showMsg("err", errText(err)); }
      btn.disabled = false;
    });
    const g = box.querySelector("#ld-acc-google");
    if (g) g.addEventListener("click", () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: siteUrl() } }));
    const f = box.querySelector("#ld-acc-forgot");
    if (f) f.addEventListener("click", async () => {
      const email = box.querySelector("#ld-acc-email").value.trim();
      if (!email) return showMsg("err", "Wpisz najpierw adres e-mail.");
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
      error ? showMsg("err", errText(error)) : showMsg("ok", "Wysłaliśmy link do ustawienia nowego hasła (jeśli konto istnieje).");
    });
    setTimeout(() => { const i = box.querySelector("#ld-acc-email"); if (i) i.focus(); }, 50);
  }

  function renderRecovery() {
    const box = openOverlay(`<button class="ld-acc-close">✕</button><h2>Nowe hasło</h2><p class="ld-acc-sub">Ustaw nowe hasło do swojego konta.</p>
      <form id="ld-acc-form" novalidate><label for="ld-acc-pass">Nowe hasło</label><input id="ld-acc-pass" type="password" autocomplete="new-password" required>
      <button class="primary-button ld-acc-btn" type="submit">Zapisz hasło</button></form><div class="ld-acc-msg"></div>`);
    box.querySelector("#ld-acc-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const p = box.querySelector("#ld-acc-pass").value;
      if (p.length < 8) return showMsg("err", "Hasło powinno mieć co najmniej 8 znaków.");
      const { error } = await sb.auth.updateUser({ password: p });
      if (error) showMsg("err", errText(error)); else { showMsg("ok", "Hasło zmienione."); setTimeout(closeOverlay, 1200); }
    });
  }

  function renderLoggedIn() {
    const email = user.email || "konto";
    const box = openOverlay(`<button class="ld-acc-close">✕</button><h2>Moje konto</h2>
      <div class="ld-acc-who"><div class="ld-acc-av">${esc(email.charAt(0).toUpperCase())}</div><div><strong>${esc(email)}</strong><span data-acc-status>${esc(statusLine())}</span></div></div>
      <ul class="ld-acc-perks"><li>Fiszki, wyniki, notatki, kalendarz i seria są synchronizowane automatycznie.</li><li>Dane są też kopią zapasową w chmurze.</li></ul>
      <button class="primary-button ld-acc-btn" id="ld-acc-sync" type="button">Synchronizuj teraz</button>
      <button class="ld-acc-alt" id="ld-acc-out" type="button">Wyloguj się</button>
      <details><summary>Zaawansowane</summary>
        <button class="ld-acc-alt" id="ld-acc-up" type="button">Nadpisz chmurę danymi z tego urządzenia</button>
        <button class="ld-acc-alt" id="ld-acc-down" type="button">Nadpisz to urządzenie danymi z chmury</button>
        <button class="ld-acc-alt" id="ld-acc-wipe" type="button">Usuń moje dane z chmury</button>
      </details><div class="ld-acc-msg"></div>`);
    box.querySelector("#ld-acc-sync").addEventListener("click", async () => { showMsg("ok", "Synchronizuję…"); await push(false); showMsg(status.state === "error" ? "err" : "ok", statusLine()); });
    box.querySelector("#ld-acc-out").addEventListener("click", async () => { await sb.auth.signOut(); closeOverlay(); toast("Wylogowano. Dane zostają na tym urządzeniu."); });
    box.querySelector("#ld-acc-up").addEventListener("click", async () => { if (confirm("Nadpisać dane w chmurze danymi z tego urządzenia?")) { await push(true); showMsg(status.state === "error" ? "err" : "ok", statusLine()); } });
    box.querySelector("#ld-acc-down").addEventListener("click", async () => { if (!confirm("Nadpisać dane na tym urządzeniu danymi z chmury? Lokalne zmiany zostaną utracone.")) return; try { const c = await pull(); c ? await useCloud(c) : showMsg("err", "W chmurze nie ma jeszcze danych."); } catch (e) { showMsg("err", errText(e)); } });
    box.querySelector("#ld-acc-wipe").addEventListener("click", async () => { if (!confirm("Usunąć dane z chmury? Dane na tym urządzeniu pozostaną.")) return; const r = await sb.from(TABLE).delete().eq("user_id", user.id); if (r.error) showMsg("err", errText(r.error)); else { const m = meta(); m.cloudStamp = null; m.dirty = true; saveMeta(m); showMsg("ok", "Usunięto dane z chmury."); } });
  }

  function openConflict(cloud) {
    const when = fmt(cloud.updated_at);
    const box = openOverlay(`<h2>Wykryto dwie wersje danych</h2>
      <p class="ld-acc-sub">Na tym urządzeniu i w chmurze (z ${esc(when)}) są różne dane. Co zrobić?</p>
      <button class="primary-button ld-acc-btn" id="ld-c-merge" type="button">Połącz dane (zalecane)</button>
      <button class="ld-acc-alt" id="ld-c-cloud" type="button">Użyj danych z chmury</button>
      <button class="ld-acc-alt" id="ld-c-local" type="button">Użyj danych z tego urządzenia</button>
      <p class="ld-acc-sub" style="margin-top:14px">„Połącz” zachowuje fiszki, wyniki, notatki i wydarzenia z obu stron, bez usuwania niczego.</p>`);
    box.querySelector("#ld-c-merge").addEventListener("click", () => autoMerge());
    box.querySelector("#ld-c-cloud").addEventListener("click", () => useCloud(cloud));
    box.querySelector("#ld-c-local").addEventListener("click", async () => { closeOverlay(); await push(true); toast("Chmura zaktualizowana."); });
  }

  /* ---------- KARTA W USTAWIENIACH + AWATAR ---------- */
  let avatarOriginal = null;
  function refreshSettingsCard() {
    let card = document.getElementById("ld-acc-settings-card");
    const host = document.getElementById("settings");
    if (!host) return;
    if (!card) {
      card = document.createElement("div"); card.id = "ld-acc-settings-card"; card.className = "surface-card";
      const intro = host.querySelector(".page-intro");
      if (intro) intro.insertAdjacentElement("afterend", card); else host.prepend(card);
    }
    const line = !CONFIGURED ? "Logowanie nie jest jeszcze skonfigurowane." : user ? `${user.email} · ${statusLine()}` : "Zaloguj się, aby synchronizować dane między urządzeniami.";
    card.innerHTML = `<div class="ld-acc-set-body"><span class="small-label">KONTO</span><h3>${user ? "Moje konto" : "Konto i synchronizacja"}</h3><p>${esc(line)}</p></div><button type="button" class="${user ? "secondary-button" : "primary-button"}" id="ld-acc-open">${user ? "Zarządzaj" : "Zaloguj się"}</button>`;
    card.querySelector("#ld-acc-open").addEventListener("click", openAccount);
    const av = document.querySelector(".topbar .avatar");
    if (av) { if (avatarOriginal === null) avatarOriginal = av.textContent; av.textContent = user ? (user.email || "?").charAt(0).toUpperCase() : avatarOriginal; }
  }
  document.addEventListener("click", (e) => {
    const item = e.target.closest && e.target.closest('.ld-avatar-menu-item[data-action="account"]');
    if (!item) return;
    e.preventDefault(); e.stopImmediatePropagation();
    document.querySelectorAll(".ld-avatar-wrap.is-open").forEach((w) => w.classList.remove("is-open"));
    openAccount();
  }, true);

  /* ---------- BIBLIOTEKA I START ---------- */
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = CFG.cdn || "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    }).then(() => { if (!(window.supabase && window.supabase.createClient)) throw new Error("no lib"); });
  }
  async function start() {
    refreshSettingsCard();
    if (!CONFIGURED) return;
    try { await loadLib(); } catch { setStatus("error", "Nie udało się wczytać modułu logowania."); return; }
    sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    sb.auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        const prev = user && user.id;
        user = session ? session.user : null;
        if (event === "PASSWORD_RECOVERY") return renderRecovery();
        if (user && user.id !== prev) { closeOverlayIfAuth(); refreshSettingsCard(); reconcile(); }
        else if (!user && prev) { setStatus("off"); refreshSettingsCard(); }
        else refreshSettingsCard();
      }, 0);
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkRemote(); });
    window.addEventListener("focus", checkRemote);
    window.addEventListener("online", () => { if (user && meta().dirty) push(false); });
  }
  function closeOverlayIfAuth() { if (overlay && overlay.querySelector("#ld-acc-form")) closeOverlay(); }
  window.addEventListener("beforeunload", () => { /* zmiany z ostatnich sekund wysyłamy przy następnym wejściu (znacznik dirty) */ });

  window.LDAccount = { open: openAccount, syncNow: () => push(false), get user() { return user; } };
  start();
})();

document.addEventListener("DOMContentLoaded", () => {
  const sidebarAvatar = document.querySelector(".sidebar .avatar, aside .avatar");
  const profileBox = sidebarAvatar ? sidebarAvatar.parentElement : null;
  if (!profileBox) return;

  profileBox.style.cursor = "pointer";
  profileBox.title = "Moje konto";

  profileBox.addEventListener("click", (e) => {
    e.preventDefault();
    const accountBtn = document.querySelector('[data-action="account"]');
    if (accountBtn) accountBtn.click();
  });
});

(() => {
  const globeIcon = `
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9"/>
      <path d="M3 12h18"/>
      <path d="M12 3a14 14 0 0 1 0 18"/>
      <path d="M12 3a14 14 0 0 0 0 18"/>
    </svg>
  `;

  function applyGuestAvatar() {
    document.querySelectorAll(".avatar, .topbar-avatar, .user-avatar").forEach((el) => {
      if (el.textContent.trim() === "U") {
        el.innerHTML = globeIcon;
        el.style.display = "inline-flex";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyGuestAvatar();
    setTimeout(applyGuestAvatar, 300);
  });
})();