/* Palabra - Klasy (nauczyciel / uczen), etap 1 */
(function () {
  "use strict";
  const CFG = window.LD_SUPABASE || {};
  if (!CFG.url || !CFG.anonKey) return;

  const LANGS = ["Hiszpański", "Angielski", "Niemiecki", "Francuski", "Włoski", "Portugalski", "Polski"];
  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
  let sb = null, user = null, profile = null, classes = [], openId = null;
  let page = null, linkEl = null, listenerSet = false, diag = "";
  let lastMembers = [];
  let memberQuery = "";
  let memberSort = "name";

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const isTeacher = () => !!profile && profile.role === "teacher";
  const isOwner = (c) => !!user && c.teacher_id === user.id;
  const linkFor = (code) => location.origin + location.pathname + "?join=" + code;
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("pl-PL"); } catch (e) { return ""; } };

  function msg(kind, text) {
    const m = $("#ld-cls-msg");
    if (!m) return;
    m.className = "ld-cls-msg " + kind;
    m.textContent = text || "";
    m.style.display = text ? "block" : "none";
  }

  async function ensureSb() {
    if (sb) return sb;
    if (!(window.supabase && window.supabase.createClient)) {
      await loadScript(CFG.cdn || "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
    }
    sb = window.supabase.createClient(CFG.url, CFG.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    return sb;
  }

  function shrinkAvatar(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const S = 96, cv = document.createElement("canvas");
          cv.width = S; cv.height = S;
          const ctx = cv.getContext("2d");
          const m = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
          resolve(cv.toDataURL("image/jpeg", 0.8));
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function refresh() {
    await ensureSb();
    const s = await sb.auth.getSession();
    user = s.data && s.data.session ? s.data.session.user : null;
    if (!user) { profile = null; classes = []; return; }
    const p = await sb.from("profiles").select("role,display_name,avatar_url").eq("id", user.id).maybeSingle();
    profile = p.data || { role: "student" };
    try {
      let raw = localStorage.getItem("ld_user_display_name");
      if (raw) {
        try { const j = JSON.parse(raw); if (typeof j === "string") raw = j; } catch (e) { /* zwykły tekst */ }
        raw = String(raw).trim().slice(0, 40);
        if (raw && p.data && raw !== p.data.display_name) {
          const u = await sb.from("profiles").update({ display_name: raw }).eq("id", user.id);
          if (!u.error) profile.display_name = raw;
        }
      }
    } catch (e) { /* nazwa zostanie z profilu */ }
    try {
      let av = localStorage.getItem("ld_user_avatar");
      if (av) {
        try { const j = JSON.parse(av); if (typeof j === "string") av = j; } catch (e) { /* zwykły tekst */ }
        if (av && av.indexOf("data:image") === 0) {
          const small = await shrinkAvatar(av);
          if (small && (!p.data || small !== p.data.avatar_url)) {
            const u2 = await sb.from("profiles").update({ avatar_url: small }).eq("id", user.id);
            if (!u2.error) profile.avatar_url = small;
          }
        }
      }
    } catch (e) { /* bez zdjęcia */ }
    diag = "Zalogowano jako: " + user.email + " | rola: " + (p.data ? p.data.role : "brak profilu") + (p.error ? " | błąd: " + p.error.message : "");
    const c = await sb.from("classes").select("*, class_members(count)").order("created_at", { ascending: false });
    if (c.error) throw c.error;
    classes = c.data || [];
  }

  /* ---------- WIDOKI ---------- */
  function listHtml() {
    const teacher = isTeacher();
    let h = `<div class="page-intro"><h2>Klasy</h2><p>Dołączaj do klas kodem lub skanem QR${teacher ? " i twórz własne klasy dla uczniów" : ""}.</p></div>
      <div id="ld-cls-msg" class="ld-cls-msg"></div>
      ${/błąd|Błąd/.test(diag) ? '<div class="ld-cls-msg err" style="display:block">' + esc(diag) + '</div>' : ""}<div class="ld-cls-top">
        <div class="surface-card ld-cls-box">
          <h3>Dołącz do klasy</h3>
          <p class="ld-cls-muted">Wpisz kod od nauczyciela albo zeskanuj kod QR telefonem.</p>
          <form data-form="join" class="ld-cls-form-row">
            <input id="ld-cls-code" maxlength="12" autocomplete="off" placeholder="np. 7K3X9A">
            <button class="primary-button" type="submit">Dołącz</button>
          </form>
        </div>`;
    if (teacher) {
      h += `<div class="surface-card ld-cls-box">
          <h3>Nowa klasa</h3>
          <form data-form="create" class="ld-cls-form">
            <input name="cname" maxlength="80" placeholder="Nazwa klasy, np. Hiszpański 2B" required>
            <div class="ld-cls-form-row">
              <select name="clang">${LANGS.map((l) => `<option>${l}</option>`).join("")}</select>
              <select name="clevel">${LEVELS.map((l) => `<option>${l}</option>`).join("")}</select>
            </div>
            <input name="cdesc" maxlength="200" placeholder="Opis (opcjonalnie)">
            <button class="primary-button" type="submit">Utwórz klasę</button>
          </form>
        </div>`;
    }
    h += `</div>`;
    if (!classes.length) {
      h += `<div class="surface-card ld-cls-empty"><h3>Nie masz jeszcze żadnej klasy</h3><p class="ld-cls-muted">Dołącz kodem od nauczyciela${teacher ? " albo utwórz własną klasę powyżej" : ""}.</p></div>`;
    } else {
      h += `<div class="ld-cls-grid">` + classes.map((c) => {
        const owner = isOwner(c);
        const n = c.class_members && c.class_members[0] ? c.class_members[0].count : 0;
        return `<article class="surface-card ld-cls-card" data-open="${esc(c.id)}">
          <span class="ld-cls-badge">${owner ? "Nauczyciel" : "Uczeń"}</span>
          <h3>${esc(c.name)}</h3>
          <p class="ld-cls-muted">${esc([c.language, c.level].filter(Boolean).join(" · "))}</p>
          ${owner ? `<div class="ld-cls-meta">Uczniów: ${n}</div>` : ""}
        </article>`;
      }).join("") + `</div>`;
    }
    return h;
  }

  function detailHtml(c) {
    const owner = isOwner(c);
    const meta = [c.language, c.level].filter(Boolean).join(" · ");
    let h = `<div class="ld-cls-detail-top">
        <button class="secondary-button ld-cls-back" data-act="back">← Wszystkie klasy</button>
        ${owner ? `<button class="secondary-button" data-act="edit-class">✎ Edytuj klasę</button>` : ""}
      </div>
      <div class="page-intro"><h2>${esc(c.name)}</h2><p>${esc(meta)}${c.description ? " — " + esc(c.description) : ""}</p></div>
      <div id="ld-cls-msg" class="ld-cls-msg"></div>`;
    if (owner) {
      h += `<div id="ld-cls-stats" class="ld-cls-stats">
          <div class="ld-stat-card"><span>Uczniowie</span><strong id="ld-stat-count">–</strong></div>
          <div class="ld-stat-card"><span>Średni postęp</span><strong id="ld-stat-pct">–</strong></div>
          <div class="ld-stat-card"><span>Aktywni (7 dni)</span><strong id="ld-stat-active">–</strong></div>
        </div>
        <div class="ld-cls-detail-grid">
          <div class="surface-card ld-cls-code-card${c.join_open ? "" : " is-closed"}">
            <span class="small-label">KOD DOŁĄCZENIA</span>
            <div class="ld-cls-code">${esc(c.join_code)}</div>
            ${c.join_open ? "" : '<div class="ld-cls-closed-badge">🔒 Dołączanie jest obecnie wyłączone</div>'}
            <div class="ld-cls-actions">
              <button class="secondary-button" data-act="copy-code">Kopiuj kod</button>
              <button class="secondary-button" data-act="copy-link">Kopiuj link</button>
              <button class="secondary-button" data-act="qr-zoom">Powiększ QR</button>
              <button class="secondary-button" data-act="new-code">Nowy kod</button>
              <button class="secondary-button ld-cls-toggle-btn${c.join_open ? "" : " is-closed"}" data-act="toggle-open">${c.join_open ? "Wyłącz dołączanie" : "Włącz dołączanie"}</button>
            </div>
            <div id="ld-cls-qr" class="ld-cls-qr"></div>
            <p class="ld-cls-muted">${c.join_open ? "Uczeń skanuje kod QR telefonem i po zalogowaniu od razu trafia do klasy." : "Kod QR i link są nieaktywne, dopóki nie włączysz dołączania."}</p>
          </div>
          <div class="surface-card">
            <div class="ld-cls-members-head">
              <h3>Uczniowie</h3>
              <div class="ld-cls-members-tools">
                <input id="ld-member-search" type="search" placeholder="Szukaj ucznia…" value="${esc(memberQuery)}">
                <select id="ld-member-sort">
                  <option value="name"${memberSort === "name" ? " selected" : ""}>Alfabetycznie</option>
                  <option value="pct_desc"${memberSort === "pct_desc" ? " selected" : ""}>Najwyższy postęp</option>
                  <option value="inactive"${memberSort === "inactive" ? " selected" : ""}>Najmniej aktywni</option>
                </select>
              </div>
            </div>
            <div id="ld-cls-members" class="ld-cls-members">Wczytywanie…</div>
          </div>
        </div>
        <div class="surface-card ld-cls-assignments">
          <div class="ld-cls-members-head">
            <h3>Zestawy klasy</h3>
            <button class="primary-button" data-act="assign-add">+ Przypisz zestaw</button>
          </div>
          <div id="ld-cls-assign-list" class="ld-cls-assign-list">Wczytywanie…</div>
        </div>
        <div class="surface-card ld-cls-materials">
       <div class="ld-cls-members-head">
         <h3>Materiały klasy</h3>
         <button class="primary-button" data-act="material-add">+ Dodaj materiał</button>
       </div>
       <div id="ld-cls-mat-list" class="ld-cls-mat-list">Wczytywanie…</div>
     </div>
        <div class="ld-cls-danger"><button class="secondary-button" data-act="delete">Usuń klasę</button></div>`;
    } else {
      h += `<div class="surface-card ld-cls-notifs is-collapsed" id="ld-cls-notifs-card" style="display:none">
          <button type="button" class="ld-cls-notifs-toggle" id="ld-cls-notifs-toggle" aria-expanded="false">
            <span class="ld-cls-notifs-title">
              Wiadomości od nauczyciela
              <span class="ld-cls-notifs-unread" id="ld-cls-notifs-unread" style="display:none"></span>
            </span>
            <span class="ld-cls-notifs-chev" aria-hidden="true">▾</span>
          </button>
          <div id="ld-cls-notifs-list" class="ld-cls-notifs-list"></div>
        </div>
        </div>
        <div class="surface-card ld-cls-assignments">
          <h3>Zestawy klasy</h3>
          <div id="ld-cls-assign-list" class="ld-cls-assign-list">Wczytywanie…</div>
        </div>
        <div class="surface-card ld-cls-materials">
          <h3>Materiały klasy</h3>
          <div id="ld-cls-mat-list" class="ld-cls-mat-list">Wczytywanie…</div>
        </div>
        <div class="ld-cls-danger"><button class="secondary-button" data-act="leave">Wyjdź z klasy</button></div>`;
    }
    return h;
  }
function renderDashboardClasses() {
    const sec = $("#ldDashClasses");
    const grid = $("#ldDashClassesGrid");
    if (!sec || !grid) return;

    if (!user || !classes.length) {
      sec.hidden = true;
      grid.innerHTML = "";
      return;
    }

    sec.hidden = false;
    grid.innerHTML = classes.slice(0, 6).map((c) => {
      const owner = isOwner(c);
      const n = c.class_members && c.class_members[0] ? c.class_members[0].count : 0;
      const meta = [c.language, c.level].filter(Boolean).join(" · ");
      return `
        <div class="ld-dash-class-card" data-dash-open="${esc(c.id)}">
          <div class="ld-dash-class-top">
            <div>
              <strong>${esc(c.name)}</strong>
              <div class="ld-dash-class-meta">${esc(meta || "Klasa")}</div>
            </div>
            <span class="ld-dash-class-badge">${owner ? "Nauczyciel" : "Uczeń"}</span>
          </div>
          <div class="ld-dash-class-meta">${owner ? `Uczniów: ${n}` : "Kliknij, aby otworzyć zadania"}</div>
        </div>`;
    }).join("");

    grid.querySelectorAll("[data-dash-open]").forEach((card) => {
      card.onclick = () => {
        openId = card.dataset.dashOpen;
        go();
        render();
      };
    });

    const seeAll = sec.querySelector('[data-go="classes"]');
    if (seeAll) {
      seeAll.onclick = () => {
        openId = null;
        go();
        render();
      };
    }
  }
  function renderDashboardClasses() {
    const sec = $("#ldDashClasses");
    const grid = $("#ldDashClassesGrid");
    if (!sec || !grid) return;

    if (!user || !classes.length) {
      sec.hidden = true;
      grid.innerHTML = "";
      return;
    }

    sec.hidden = false;
    grid.innerHTML = classes.slice(0, 6).map((c) => {
      const owner = isOwner(c);
      const n = c.class_members && c.class_members[0] ? c.class_members[0].count : 0;
      const meta = [c.language, c.level].filter(Boolean).join(" · ");
      return `
        <div class="ld-dash-class-card" data-dash-open="${esc(c.id)}">
          <div class="ld-dash-class-top">
            <div>
              <strong>${esc(c.name)}</strong>
              <div class="ld-dash-class-meta">${esc(meta || "Klasa")}</div>
            </div>
            <span class="ld-dash-class-badge">${owner ? "Nauczyciel" : "Uczeń"}</span>
          </div>
          <div class="ld-dash-class-meta">${owner ? `Uczniów: ${n}` : "Kliknij, aby otworzyć zadania"}</div>
        </div>`;
    }).join("");

    grid.querySelectorAll("[data-dash-open]").forEach((card) => {
      card.onclick = () => {
        openId = card.dataset.dashOpen;
        go();
        render();
      };
    });

    const seeAll = sec.querySelector('[data-go="classes"]');
    if (seeAll) {
      seeAll.onclick = () => {
        openId = null;
        go();
        render();
      };
    }
  }

  function render() {
    if (!page) return;
    if (!user) {
      page.innerHTML = `<div class="page-intro"><h2>Klasy</h2><p>Twórz klasy dla uczniów albo dołącz do klasy nauczyciela.</p></div>
        <div id="ld-cls-msg" class="ld-cls-msg"></div>
        <div class="surface-card ld-cls-empty"><h3>Zaloguj się, aby korzystać z klas</h3>
        <p class="ld-cls-muted">Załóż konto jako uczeń lub nauczyciel.</p>
        <button class="primary-button" data-act="login">Zaloguj się</button></div>`;
      renderDashboardClasses();
      return;
    }
    const c = openId ? classes.find((x) => x.id === openId) : null;
    if (c) {
      page.innerHTML = detailHtml(c);
      { const wall = document.createElement("div"); wall.id = "ld-cls-wall"; const dz = $(".ld-cls-danger", page); if (dz) page.insertBefore(wall, dz); else page.appendChild(wall); loadWall(c); }
      loadAssignments(c);
      loadMaterials(c);
      if (isOwner(c)) { drawQr(linkFor(c.join_code)); loadMembers(c); }
      else { loadNotifications(c); }
    } else {
      openId = null;
      page.innerHTML = listHtml();
    }
    renderDashboardClasses();
  }
    

  const WALL_BASE = ["👍", "❤️"];
  const EMOJI_SETS = [
    ["Buźki", "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😍 🥰 😘 😋 😛 😜 🤪 🤗 🤔 🤨 😐 😑 😶 🙄 😏 😴 😎 🤓 🥳 😢 😭 😤 😡 😱 😳 🥺 🤯"],
    ["Gesty", "👍 👎 👏 🙌 👐 🤝 🙏 💪 👌 ✌️ 🤞 🤟 🤘 👋 🖐️ ✋ 👆 👇 👈 👉 ☝️ ✍️ 🫶 🫡"],
    ["Serca", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💖 💗 💘 💝 💞"],
    ["Święto i nauka", "🎉 🎊 🎈 🎁 🏆 🥇 🥈 🥉 🏅 ⭐ 🌟 ✨ 💫 🔥 💯 ✅ 🚀 🎯 🎓 📚 📝 💡"],
    ["Natura i jedzenie", "🐶 🐱 🐭 🐰 🦊 🐻 🐼 🦁 🐸 🐵 🦄 🐝 🦋 🌸 🌹 🌻 🌈 ☀️ 🌙 ⚡ ❄️ 🍎 🍌 🍓 🍕 🍔 🍟 🍩 🍪 ☕ 🍷"],
    ["Podróże i symbole", "🌍 ✈️ 🚗 🏖️ 🗽 🎵 🎶 🎬 ⚽ 🏀 💬 💭 👀 ❓ ❗ ➕ ✔️ ❌"]
  ];
  const AV_COLORS = [["#7c6cf0", "#a78bfa"], ["#ec4899", "#f472b6"], ["#0ea5e9", "#38bdf8"], ["#10b981", "#34d399"], ["#f59e0b", "#fbbf24"], ["#ef4444", "#f87171"]];
  let wallReactions = [], pickerEl = null, pickerPost = null;

  const fmtDt = (d) => { try { return new Date(d).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return ""; } };
  const ago = (d) => {
    const diff = (Date.now() - new Date(d).getTime()) / 1000;
    if (diff < 60) return "przed chwilą";
    if (diff < 3600) return Math.floor(diff / 60) + " min temu";
    if (diff < 86400) return Math.floor(diff / 3600) + " godz. temu";
    if (diff < 7 * 86400) return Math.floor(diff / 86400) + " dn. temu";
    return fmtDt(d);
  };
  const cleanName = (n) => (n && String(n).indexOf("@") < 0 ? String(n) : "");

  let avatarMap = {};
  function avHtml(id, name, size) {
    const u = avatarMap[id];
    if (u && u.indexOf("data:image") === 0) {
      const sz = size ? "width:" + size + "px;height:" + size + "px;" : "";
      return `<span class="ld-av ld-av-img" style="background-image:url('${esc(u)}');${sz}"></span>`;
    }
    return avHtmlBase(id, name, size);
  }
  function avHtmlBase(id, name, size) {
    let h = 0;
    String(id).split("").forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    const c = AV_COLORS[h % AV_COLORS.length];
    const sz = size ? "width:" + size + "px;height:" + size + "px;font-size:" + Math.round(size * 0.42) + "px;" : "";
    return `<span class="ld-av" style="background:linear-gradient(135deg,${c[0]},${c[1]});${sz}">${esc((name || "?").charAt(0).toUpperCase())}</span>`;
  }

  function closePicker() { if (pickerEl) { pickerEl.remove(); pickerEl = null; } pickerPost = null; }

  function openPicker(btn, postId) {
    closePicker();
    pickerPost = postId;
    const el = document.createElement("div");
    el.className = "ld-picker";
    el.innerHTML = EMOJI_SETS.map((set) => `<div class="ld-picker-title">${set[0]}</div><div class="ld-picker-grid">${set[1].split(" ").map((e) => `<button type="button" data-pick="${e}">${e}</button>`).join("")}</div>`).join("");
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left), window.innerWidth - 316);
    let top = r.bottom + 6;
    if (top + 330 > window.innerHeight) top = Math.max(8, r.top - 336);
    el.style.left = left + "px";
    el.style.top = top + "px";
    el.addEventListener("click", async (ev) => {
      const b = ev.target.closest("[data-pick]");
      if (!b) return;
      const id = pickerPost;
      closePicker();
      await toggleReaction(id, b.dataset.pick);
    });
    pickerEl = el;
  }

  document.addEventListener("click", (e) => {
    if (pickerEl && !pickerEl.contains(e.target) && !e.target.closest('[data-wact="pick-open"]')) closePicker();
  });
  window.addEventListener("scroll", (e) => { if (pickerEl && !pickerEl.contains(e.target)) closePicker(); }, true);

  async function toggleReaction(postId, emoji) {
    const c = classes.find((x) => x.id === openId);
    if (!c) return;
    const mine = wallReactions.some((r) => r.post_id === postId && r.emoji === emoji && r.user_id === user.id);
    try {
      const r = mine
        ? await sb.from("class_post_reactions").delete().eq("post_id", postId).eq("user_id", user.id).eq("emoji", emoji)
        : await sb.from("class_post_reactions").insert({ post_id: postId, emoji: emoji });
      if (r.error) throw r.error;
      await renderPosts(c);
    } catch (err) { msg("err", (err && err.message) || "Nie udało się zapisać reakcji."); }
  }

  async function loadWall(c) {
    const box = $("#ld-cls-wall");
    if (!box) return;
    box.className = "surface-card ld-wall";
    const owner = isOwner(c);
    const own = cleanName(profile && profile.display_name);
    const emailPrefix = String((user && user.email) || "").split("@")[0].toLowerCase();
    const ownDefault = !own || own.toLowerCase() === emailPrefix;
    const fallback = owner ? "Nauczyciel" : "Uczeń";
    avatarMap[user.id] = (profile && profile.avatar_url) || avatarMap[user.id] || "";
    const myName = ownDefault ? fallback : own;
    const hint = ownDefault ? `<div class="ld-wall-hint">Inni widzą Cię jako „${esc(fallback)}”. Ustaw własną nazwę w Ustawieniach, a pojawi się przy Twoich postach i komentarzach.</div>` : "";
    box.innerHTML = `<div class="ld-wall-top"><h3>Tablica klasy</h3><p class="ld-cls-muted">Ogłoszenia nauczyciela, komentarze i reakcje uczniów.</p></div>${hint}` +
      (owner ? `<div class="ld-wc">${avHtml(user.id, myName, 44)}
        <div class="ld-wc-main">
          <textarea id="ld-wall-body" maxlength="2000" rows="3" placeholder="Napisz coś do całej klasy…"></textarea>
          <div class="ld-wc-bar">
            <label class="ld-switch"><input type="checkbox" id="ld-wall-comments" checked><span class="ld-sw"></span>Komentarze</label>
            <label class="ld-switch"><input type="checkbox" id="ld-wall-reactions" checked><span class="ld-sw"></span>Reakcje</label>
            <button type="button" class="primary-button" data-wact="post-create">Opublikuj</button>
          </div>
        </div></div>` : "") +
      `<div id="ld-wall-list" class="ld-wall-list">Wczytywanie…</div>`;
    await renderPosts(c);
  }

  async function renderPosts(c) {
    const list = $("#ld-wall-list");
    if (!list) return;
    const pr = await sb.from("class_posts").select("*").eq("class_id", c.id).order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(50);
    if (pr.error) { list.textContent = "Nie udało się wczytać tablicy: " + pr.error.message; return; }
    const posts = pr.data || [];
    if (!posts.length) {
      list.innerHTML = `<div class="ld-wall-empty"><div class="ld-wall-empty-ic">💬</div><strong>Tablica jest jeszcze pusta</strong><span>${isOwner(c) ? "Napisz pierwszy post powyżej." : "Nauczyciel jeszcze nic nie opublikował."}</span></div>`;
      return;
    }
    const ids = posts.map((x) => x.id);
    const res = await Promise.all([
      sb.from("class_post_comments").select("*").in("post_id", ids).order("created_at"),
      sb.from("class_post_reactions").select("post_id,user_id,emoji").in("post_id", ids)
    ]);
    const comments = res[0].data || [];
    const reactions = res[1].data || [];
    wallReactions = reactions;
    const uids = Array.from(new Set(posts.map((x) => x.author_id).concat(comments.map((x) => x.author_id))));
    const pn = await sb.from("profiles").select("id,display_name,avatar_url").in("id", uids);
    const names = {};
    ((pn && pn.data) || []).forEach((x) => { names[x.id] = cleanName(x.display_name); avatarMap[x.id] = x.avatar_url || ""; });
    const own = cleanName(profile && profile.display_name);
    const emailPrefix = String((user && user.email) || "").split("@")[0].toLowerCase();
    names[user.id] = (!own || own.toLowerCase() === emailPrefix) ? "" : own;
    const owner = isOwner(c);
    const nm = (id) => names[id] || (id === c.teacher_id ? "Nauczyciel" : "Uczeń");
    const badge = (id) => (id === c.teacher_id ? '<span class="ld-wp-badge">Nauczyciel</span>' : "");

    list.innerHTML = posts.map((p) => {
      const pc = comments.filter((x) => x.post_id === p.id);
      let reactHtml = "";
      if (p.reactions_enabled) {
        const counts = {};
        reactions.filter((r) => r.post_id === p.id).forEach((r) => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
        const extras = Object.keys(counts).filter((em) => WALL_BASE.indexOf(em) < 0).sort((a, b) => counts[b] - counts[a]);
        const chip = (em) => {
          const mine = reactions.some((r) => r.post_id === p.id && r.emoji === em && r.user_id === user.id);
          return `<button type="button" class="ld-chip${mine ? " mine" : ""}" data-wact="react" data-post="${esc(p.id)}" data-emoji="${em}">${em}<span>${counts[em] || 0}</span></button>`;
        };
        reactHtml = `<div class="ld-wp-reacts">${WALL_BASE.concat(extras).map(chip).join("")}
          <button type="button" class="ld-chip add" data-wact="pick-open" data-post="${esc(p.id)}" title="Więcej reakcji">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg></button></div>`;
      }
      const comHtml = pc.map((x) => `<div class="ld-wp-comment">${avHtml(x.author_id, nm(x.author_id), 30)}
          <div class="ld-wp-bubble"><div class="ld-wp-cname">${esc(nm(x.author_id))}${badge(x.author_id)}<span>${esc(ago(x.created_at))}</span></div><div>${esc(x.body)}</div></div>
          ${(owner || x.author_id === user.id) ? `<button type="button" class="ld-wall-x" data-wact="comment-del" data-id="${esc(x.id)}" title="Usuń">✕</button>` : ""}</div>`).join("");
      const form = p.comments_enabled
        ? `<form class="ld-wp-cform" data-wform="comment" data-post="${esc(p.id)}">${avHtml(user.id, nm(user.id), 30)}
            <input maxlength="1000" placeholder="Napisz komentarz…" required>
            <button type="submit" class="ld-wp-send" title="Wyślij"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg></button></form>`
        : `<div class="ld-wp-off">Komentarze do tego posta są wyłączone</div>`;
      return `<article class="ld-wall-post">
        <header class="ld-wp-head">${avHtml(p.author_id, nm(p.author_id), 44)}
          <div class="ld-wp-who"><div class="ld-wp-name">${esc(nm(p.author_id))}${badge(p.author_id)}</div><div class="ld-wp-time" title="${esc(fmtDt(p.created_at))}">${esc(ago(p.created_at))}</div></div>
         ${owner ? `<button type="button" class="ld-wall-pin${p.pinned ? " is-pinned" : ""}" data-wact="post-pin" data-id="${esc(p.id)}" data-pinned="${p.pinned ? "1" : "0"}" title="${p.pinned ? "Odepnij post" : "Przypnij post"}">📌</button><button type="button" class="ld-wall-x" data-wact="post-del" data-id="${esc(p.id)}" title="Usuń post">✕</button>` : ""}</header>
        <div class="ld-wp-text">${esc(p.body)}</div>
        ${reactHtml}
        ${pc.length ? `<div class="ld-wp-comments">${comHtml}</div>` : ""}
        ${form}
      </article>`;
    }).join("");
  }

  async function onWallClick(e) {
    const el = e.target.closest("[data-wact]");
    if (!el || !page.contains(el)) return;
    const c = classes.find((x) => x.id === openId);
    if (!c) return;
    const act = el.dataset.wact;
    try {
      if (act === "pick-open") { openPicker(el, el.dataset.post); }
      else if (act === "react") { await toggleReaction(el.dataset.post, el.dataset.emoji); }
      else if (act === "post-create") {
        const body = ($("#ld-wall-body").value || "").trim();
        if (!body) { msg("err", "Napisz treść posta."); return; }
        const r = await sb.from("class_posts").insert({
          class_id: c.id,
          body: body,
          comments_enabled: $("#ld-wall-comments").checked,
          reactions_enabled: $("#ld-wall-reactions").checked
        });
        if (r.error) throw r.error;
        $("#ld-wall-body").value = "";
        await renderPosts(c);
        msg("ok", "Post opublikowany.");
        } else if (act === "post-pin") {
        const next = el.dataset.pinned !== "1";
        const r = await sb.from("class_posts").update({ pinned: next }).eq("id", el.dataset.id);
        if (r.error) throw r.error;
        await renderPosts(c);
        msg("ok", next ? "Post przypięty na górze." : "Post odpięty.");
      } else if (act === "post-del") {
        if (!confirm("Usunąć ten post razem z komentarzami?")) return;
        const r = await sb.from("class_posts").delete().eq("id", el.dataset.id);
        if (r.error) throw r.error;
        await renderPosts(c);
      } else if (act === "comment-del") {
        const r = await sb.from("class_post_comments").delete().eq("id", el.dataset.id);
        if (r.error) throw r.error;
        await renderPosts(c);
      }
    } catch (err) { msg("err", (err && err.message) || "Coś poszło nie tak."); }
  }

  async function onWallSubmit(e) {
    const f = e.target.closest("[data-wform]");
    if (!f || !page.contains(f)) return;
    e.preventDefault();
    const c = classes.find((x) => x.id === openId);
    const input = f.querySelector("input");
    const body = (input.value || "").trim();
    if (!c || !body) return;
    try {
      const r = await sb.from("class_post_comments").insert({ post_id: f.dataset.post, body: body });
      if (r.error) throw r.error;
      await renderPosts(c);
    } catch (err) { msg("err", (err && err.message) || "Nie udało się dodać komentarza."); }
  }

  function drawQr(link) {
    const box = $("#ld-cls-qr");
    if (!box) return;
    const fallback = () => { box.innerHTML = '<img alt="Kod QR" width="220" height="220" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=' + encodeURIComponent(link) + '">'; };
    const ready = window.qrcode ? Promise.resolve() : loadScript("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js");
    ready.then(() => {
      const q = window.qrcode(0, "M");
      q.addData(link);
      q.make();
      box.innerHTML = q.createSvgTag(5, 8);
    }).catch(fallback);
  }

  function calcStudentPct(m) {
    const sets = Array.isArray(m.sets) ? m.sets : [];
    const total = sets.reduce((a, x) => a + (x.cards || 0), 0);
    const known = sets.reduce((a, x) => a + (x.known || 0), 0);
    return total ? Math.round(known / total * 100) : 0;
  }

  function isInactive7d(m) {
    if (!m.last_active) return true;
    return (Date.now() - new Date(m.last_active).getTime()) > 7 * 86400 * 1000;
  }

  function renderMemberList() {
    const box = $("#ld-cls-members");
    if (!box) return;
    if (!lastMembers.length) {
      box.innerHTML = '<p class="ld-cls-muted">Nikt jeszcze nie dołączył. Podaj uczniom kod lub pokaż kod QR.</p>';
      return;
    }
    const q = memberQuery.trim().toLowerCase();
    let list = lastMembers.filter((m) => !q || String(m.name || "Uczeń").toLowerCase().includes(q));
    if (memberSort === "pct_desc") {
      list.sort((a, b) => calcStudentPct(b) - calcStudentPct(a));
    } else if (memberSort === "inactive") {
      list.sort((a, b) => (a.last_active ? new Date(a.last_active).getTime() : 0) - (b.last_active ? new Date(b.last_active).getTime() : 0));
    } else {
      list.sort((a, b) => String(a.name || "Uczeń").localeCompare(String(b.name || "Uczeń"), "pl"));
    }
    if (!list.length) {
      box.innerHTML = '<p class="ld-cls-muted">Brak uczniów pasujących do wyszukiwania.</p>';
      return;
    }
    const clockIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>`;
    box.innerHTML = list.map((m) => {
      const name = m.name || "Uczeń";
      const sets = Array.isArray(m.sets) ? m.sets : [];
      const pct = calcStudentPct(m);
      const stale = isInactive7d(m);
      const setsHtml = sets.length ? sets.map((x) => {
        const sp = x.cards ? Math.round(x.known / x.cards * 100) : 0;
        return `<div class="ld-cls-set"><div class="ld-cls-set-row"><span>${esc(x.name || "Zestaw")}</span><span>${x.known}/${x.cards} · ${sp}%</span></div><div class="ld-cls-bar"><div style="width:${sp}%"></div></div></div>`;
      }).join("") : '<p class="ld-cls-muted">Uczeń nie ma jeszcze zestawów.</p>';
      const lastAct = m.last_active ? esc(fmtDate(m.last_active)) : "Brak aktywności";
      return `<details class="ld-cls-student">
        <summary>${avHtml(m.student_id, name, 36)}
          <div class="ld-cls-member-info"><strong>${esc(name)}${stale ? ' <span class="ld-cls-stale-dot" title="Nieaktywny ponad 7 dni">Nieaktywny</span>' : ""}</strong><span>Dołączył(a) ${esc(fmtDate(m.joined))}</span></div>
          <span class="ld-cls-pct">${pct}%</span></summary>
        <div class="ld-cls-student-body">
          <div class="ld-cls-student-meta-row">
            <span class="ld-cls-last-active">${clockIcon} Ostatnia aktywność: <strong>${lastAct}</strong></span>
          </div>
          ${setsHtml}
          <div class="ld-cls-student-actions">
            <button class="ld-cls-action-btn" data-act="remind" data-uid="${esc(m.student_id)}" data-name="${esc(name)}">Wyślij przypomnienie</button>
            <button class="ld-cls-action-btn" data-act="message" data-uid="${esc(m.student_id)}" data-name="${esc(name)}">Napisz wiadomość</button>
            <button class="ld-cls-kick-text" data-act="kick" data-uid="${esc(m.student_id)}">Usuń z klasy</button>
          </div>
        </div>
      </details>`;
    }).join("");
  }

  async function loadMembers(c) {
    const box = $("#ld-cls-members");
    if (!box) return;
    if (!isOwner(c)) return loadMembersOld(c);
    const r = await sb.rpc("class_student_progress", { p_class_id: c.id });
    if (r.error) return loadMembersOld(c);
    try {
      const ap = await sb.from("profiles").select("id,avatar_url").in("id", (r.data || []).map((m) => m.student_id));
      ((ap && ap.data) || []).forEach((x) => { avatarMap[x.id] = x.avatar_url || ""; });
    } catch (e) { /* bez zdjęć */ }
    lastMembers = r.data || [];

    // Aktualizacja paska statystyk
    const elCnt = $("#ld-stat-count"), elPct = $("#ld-stat-pct"), elAct = $("#ld-stat-active");
    if (elCnt) elCnt.textContent = String(lastMembers.length);
    if (elPct) {
      const avg = lastMembers.length ? Math.round(lastMembers.reduce((a, m) => a + calcStudentPct(m), 0) / lastMembers.length) : 0;
      elPct.textContent = avg + "%";
    }
    if (elAct) {
      const active7 = lastMembers.filter((m) => !isInactive7d(m)).length;
      elAct.textContent = `${active7} / ${lastMembers.length}`;
    }

    renderMemberList();

    // Podpięcie wyszukiwarki i sortowania
    const searchEl = $("#ld-member-search");
    const sortEl = $("#ld-member-sort");
    if (searchEl) searchEl.oninput = () => { memberQuery = searchEl.value; renderMemberList(); };
    if (sortEl) sortEl.onchange = () => { memberSort = sortEl.value; renderMemberList(); };
  }

  async function loadNotifications(c) {
    const box = $("#ld-cls-notifs-list");
    const card = $("#ld-cls-notifs-card");
    const toggle = $("#ld-cls-notifs-toggle");
    const badge = $("#ld-cls-notifs-unread");
    if (!box || !card) return;

    const r = await sb
      .from("notifications")
      .select("id,kind,body,created_at")
      .eq("class_id", c.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (r.error) {
      card.style.display = "";
      box.innerHTML = '<p class="ld-cls-muted">Nie udało się wczytać wiadomości.</p>';
      return;
    }

    const rows = r.data || [];
    if (!rows.length) {
      card.style.display = "none";
      return;
    }

    card.style.display = "";
    const key = "ld_notifs_seen_" + c.id + "_" + user.id;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}

    const unreadCount = rows.filter((n) => !seen.includes(n.id)).length;
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = "";
      } else {
        badge.style.display = "none";
      }
    }

    box.innerHTML = rows.map((n) => {
      const isNew = !seen.includes(n.id);
      return `
        <div class="ld-cls-notif-item${isNew ? " is-unread" : ""}">
          <span class="ld-cls-badge">${n.kind === "reminder" ? "Przypomnienie" : "Wiadomość"}</span>
          <div class="ld-cls-notif-body">${esc(n.body)}</div>
          <span class="ld-cls-muted">${esc(fmtDt(n.created_at))}</span>
        </div>`;
    }).join("");

    if (toggle) {
      toggle.onclick = () => {
        const collapsed = card.classList.toggle("is-collapsed");
        toggle.setAttribute("aria-expanded", String(!collapsed));
        if (!collapsed) {
          const allIds = rows.map((n) => n.id);
          try { localStorage.setItem(key, JSON.stringify(allIds)); } catch (e) {}
          if (badge) badge.style.display = "none";
        }
      };
    }
  }
  function openCardsModal(title, cards) {
    const overlay = document.createElement("div");
    overlay.className = "ld-cls-modal-bg";
    const listHtml = cards.length
      ? cards.map((card, i) => `
          <div class="ld-cls-fc" data-fc="${i}">
            <div class="ld-cls-fc-front"><strong>${esc(card.front || card.term || "")}</strong><span>Kliknij, aby zobaczyć tłumaczenie</span></div>
            <div class="ld-cls-fc-back" style="display:none"><strong>${esc(card.back || card.def || "")}</strong><span>${esc(card.front || card.term || "")}</span></div>
          </div>`).join("")
      : '<p class="ld-cls-muted">Ten zestaw nie ma jeszcze fiszek.</p>';

    overlay.innerHTML = `
      <div class="ld-cls-modal" role="dialog" aria-modal="true" style="max-width:520px;max-height:85vh;overflow:auto">
        <div class="ld-cls-modal-head">
          <h3>${esc(title)} (${cards.length} fiszek)</h3>
          <button type="button" class="ld-cls-modal-x" aria-label="Zamknij">×</button>
        </div>
        <div class="ld-cls-fc-list">${listHtml}</div>
        <div class="ld-cls-modal-actions">
          <button type="button" class="ld-cls-btn-primary" data-m="close">Zamknij</button>
        </div>
      </div>`;

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest(".ld-cls-modal-x") || e.target.closest('[data-m="close"]')) {
        overlay.remove();
        return;
      }
      const fc = e.target.closest(".ld-cls-fc");
      if (fc) {
        const front = fc.querySelector(".ld-cls-fc-front");
        const back = fc.querySelector(".ld-cls-fc-back");
        const showBack = back.style.display === "none";
        front.style.display = showBack ? "none" : "";
        back.style.display = showBack ? "" : "none";
      }
    });
    document.body.appendChild(overlay);
  }
async function loadAssignments(c) {
    const box = $("#ld-cls-assign-list");
    if (!box) return;
    const r = await sb.from("class_assignments").select("*").eq("class_id", c.id).order("created_at", { ascending: false });
    if (r.error) { box.innerHTML = '<p class="ld-cls-muted">Nie udało się wczytać zestawów.</p>'; return; }
    const rows = r.data || [];
    if (!rows.length) {
      box.innerHTML = '<p class="ld-cls-muted">Brak przypisanych zestawów dla tej klasy.</p>';
      return;
    }

    const progRes = await sb.from("class_assignment_progress").select("*").eq("class_id", c.id);
    const allProg = (progRes && progRes.data) || [];

    const mCountRes = await sb.from("class_members").select("user_id").eq("class_id", c.id);
    const totalStudents = (mCountRes && Array.isArray(mCountRes.data)) ? mCountRes.data.length : 0;

    const owner = isOwner(c);
    const getLocalSets = () => {
      if (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) return ldStudySets;
      try { return JSON.parse(localStorage.getItem("linguadesk-study-sets-v2")) || []; } catch (e) { return []; }
    };
    const existingSets = getLocalSets();

    box.innerHTML = rows.map((a, idx) => {
      const cards = Array.isArray(a.cards) ? a.cards : [];
      const localId = "cls-" + a.id;
      const savedSet = existingSets.find((s) => s.id === localId);
      const alreadySaved = !!savedSet;
      const isOverdue = a.due_date ? new Date(a.due_date).getTime() < Date.now() : false;
      const myRec = allProg.find((p) => p.assignment_id === a.id && p.user_id === user.id);
      const myDone = !!myRec && (myRec.status === "done" || Number(myRec.score || 0) >= 80);
      const doneCount = allProg.filter((p) => p.assignment_id === a.id && (p.status === "done" || Number(p.score || 0) >= 80)).length;
      // Uniwersalny wynik (fiszki + testy/quizy)
      let localPct = 0;
      if (savedSet) {
        if (Array.isArray(savedSet.cards) && savedSet.cards.length) {
          const knownCount = savedSet.cards.filter((k) => k.known).length;
          localPct = Math.round((knownCount / savedSet.cards.length) * 100);
        }
        if (Array.isArray(savedSet.quizHistory) && savedSet.quizHistory.length) {
          const bestQuiz = Math.max(
            ...savedSet.quizHistory.map((q) => Number(q.score ?? q.percent ?? 0))
          );
          if (bestQuiz > localPct) localPct = Math.round(bestQuiz);
        }
      }

      // Automatyczny zapis / aktualizacja wyniku w bazie (nawet poniżej 80% i przy poprawie wyniku)
      const prevScore = myRec ? Number(myRec.score || 0) : -1;
      if (!owner && localPct > 0 && localPct > prevScore) {
        const nextStatus = localPct >= 80 ? "done" : "in_progress";
        const payload = {
          assignment_id: a.id,
          class_id: c.id,
          user_id: user.id,
          status: nextStatus,
          score: localPct,
          completed_at: localPct >= 80 ? new Date().toISOString() : (myRec?.completed_at || null)
        };
        sb.from("class_assignment_progress").upsert(payload, { onConflict: "assignment_id,user_id" }).then((res) => {
          if (!res.error) {
            if (myRec) Object.assign(myRec, payload);
            else allProg.push(payload);
          }
        });
      }

      const isDone = myDone || localPct >= 80;

      let statusHtml = "";
      let itemClass = "ld-cls-assign-item";
      if (!owner) {
        if (isDone) {
          statusHtml = `<span style="color:#16a34a;font-weight:700;font-size:12px">✓ Zaliczone (${Math.max(localPct, 80)}%)</span>`;
        } else if (isOverdue) {
          statusHtml = `<span style="color:#dc2626;font-weight:700;font-size:12px">⚠ Po terminie · ${localPct}% / 80%</span>`;
          itemClass += " is-overdue";
        } else {
          statusHtml = `<span style="color:var(--ld-muted,#64748b);font-weight:600;font-size:12px">Postęp: ${localPct}% (min. 80%)</span>`;
        }
      } else {
        statusHtml = `<span style="font-size:12px;font-weight:600;color:${isOverdue ? "#dc2626" : "var(--ld-muted,#64748b)"}">Zaliczono: ${doneCount}/${totalStudents} uczniów</span>`;
      }

      return `
        <div class="${itemClass}">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <strong>${esc(a.title)}</strong>
              <span class="ld-teacher-badge">Od nauczyciela</span>
              ${statusHtml}
            </div>
            <span>${a.due_date ? "Termin: " + esc(fmtDate(a.due_date)) : "Bez terminu"} · Fiszki: ${cards.length}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;flex-wrap:wrap">
            ${cards.length ? `<button type="button" class="ld-cls-action-btn" data-assign-open="${idx}">Otwórz fiszki</button>` : ""}
            ${cards.length ? `<button type="button" class="ld-cls-action-btn" data-assign-save="${idx}">${alreadySaved ? "✓ Zapisano (Aktualizuj)" : "+ Do moich zestawów"}</button>` : ""}
            ${owner ? `<button type="button" class="ld-cls-action-btn" data-assign-prog="${idx}">Postęp uczniów</button>` : ""}
            ${owner ? `<button type="button" class="ld-cls-action-btn" data-assign-edit="${idx}">Edytuj</button>` : ""}
            ${owner ? `<button class="ld-cls-kick-text" data-act="assign-del" data-id="${esc(a.id)}">Usuń</button>` : ""}
          </div>
        </div>`;
    }).join("");

    box.querySelectorAll("[data-assign-open]").forEach((btn) => {
      btn.onclick = () => {
        const a = rows[Number(btn.dataset.assignOpen)];
        if (a) openCardsModal(a.title, Array.isArray(a.cards) ? a.cards : []);
      };
    });

    

    box.querySelectorAll("[data-assign-prog]").forEach((btn) => {
      btn.onclick = async () => {
        const a = rows[Number(btn.dataset.assignProg)];
        if (!a) return;
        const isOverdue = a.due_date ? new Date(a.due_date).getTime() < Date.now() : false;

        const mRes = await sb.from("class_members").select("user_id").eq("class_id", c.id);
        const members = (mRes && mRes.data) || [];
        const pRes = await sb.from("profiles").select("id,display_name").in("id", members.map((m) => m.user_id));
        const names = {};
        ((pRes && pRes.data) || []).forEach((x) => { names[x.id] = x.display_name; });

        const listHtml = members.length
          ? members.map((m) => {
              const name = names[m.user_id] || "Uczeń";
              const rec = allProg.find((p) => p.assignment_id === a.id && p.user_id === m.user_id);
              const isPassed = rec && (rec.status === "done" || Number(rec.score || 0) >= 80);
              const pctText = ` (${rec && rec.score != null ? rec.score : 0}%)`;
              const badge = isPassed
                ? `<span style="color:#16a34a;font-weight:700">✓ Zaliczone${pctText} · ${esc(fmtDate(rec.completed_at))}</span>`
                : isOverdue
                  ? `<span style="color:#dc2626;font-weight:700">✗ Nie zaliczone${pctText} (po terminie)</span>`
                  : `<span style="color:#64748b;font-weight:600">W trakcie${pctText}</span>`;
              return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(148,163,184,.2)"><strong>${esc(name)}</strong>${badge}</div>`;
            }).join("")
          : '<p class="ld-cls-muted">Brak uczniów w tej klasie.</p>';
        const overlay = document.createElement("div");
        overlay.className = "ld-cls-modal-bg";
        overlay.innerHTML = `
          <div class="ld-cls-modal" role="dialog" aria-modal="true" style="max-width:460px;max-height:80vh;overflow:auto">
            <div class="ld-cls-modal-head">
              <h3>Postęp: ${esc(a.title)}</h3>
              <button type="button" class="ld-cls-modal-x" aria-label="Zamknij">×</button>
            </div>
            <div>${listHtml}</div>
            <div class="ld-cls-modal-actions">
              <button type="button" class="ld-cls-btn-primary" data-m="close">Zamknij</button>
            </div>
          </div>`;
        overlay.addEventListener("click", (e) => {
          if (e.target === overlay || e.target.closest(".ld-cls-modal-x") || e.target.closest('[data-m="close"]')) overlay.remove();
        });
        document.body.appendChild(overlay);
      };
    });

    box.querySelectorAll("[data-assign-save]").forEach((btn) => {
      btn.onclick = () => {
        const a = rows[Number(btn.dataset.assignSave)];
        if (!a) return;
        const cards = (Array.isArray(a.cards) ? a.cards : []).map((k, i) => ({
          id: "cls-c-" + a.id + "-" + i,
          front: k.front || k.term || "",
          back: k.back || k.def || "",
          term: k.front || k.term || "",
          def: k.back || k.def || ""
        })).filter((k) => k.front && k.back);

        const list = getLocalSets();
        const localId = "cls-" + a.id;
        const newSet = {
          id: localId,
          title: a.title,
          name: a.title,
          description: "Przypisane w klasie: " + c.name,
          language: c.language || "Hiszpański",
          fromTeacher: true,
          className: c.name,
          cards: cards,
          updatedAt: Date.now()
        };

        const idx = list.findIndex((s) => s.id === localId);
        if (idx >= 0) list[idx] = { ...list[idx], ...newSet };
        else list.unshift(newSet);

       localStorage.setItem("linguadesk-study-sets-v2", JSON.stringify(list));
        if (typeof ldSetsSave === "function") ldSetsSave();
        if (typeof window.ldReloadStudySets === "function") window.ldReloadStudySets();
        else if (typeof ldSetsRender === "function") ldSetsRender();

        btn.textContent = "✓ Zapisano (Aktualizuj)";
        msg("ok", `Zestaw „${a.title}” dodano do Twoich zestawów (oznaczony jako Od nauczyciela).`);
      };
    });

    box.querySelectorAll("[data-assign-edit]").forEach((btn) => {
      btn.onclick = async () => {
        const a = rows[Number(btn.dataset.assignEdit)];
        if (!a) return;
        const cards = Array.isArray(a.cards) ? a.cards : [];
        const cardsText = cards.map((k) => `${k.front || k.term || ""} - ${k.back || k.def || ""}`).join("\n");
        const dueVal = a.due_date ? String(a.due_date).slice(0, 10) : "";

        const overlay = document.createElement("div");
        overlay.className = "ld-cls-modal-bg";
        overlay.innerHTML = `
          <div class="ld-cls-modal" role="dialog" aria-modal="true" style="max-width:480px">
            <div class="ld-cls-modal-head">
              <h3>Edytuj zestaw</h3>
              <button type="button" class="ld-cls-modal-x" aria-label="Zamknij">×</button>
            </div>
            <input type="text" class="ld-cls-modal-input" style="min-height:auto" id="ld-asg-title" value="${esc(a.title)}" placeholder="Nazwa zestawu">
            <input type="date" class="ld-cls-modal-input" style="min-height:auto" id="ld-asg-due" value="${esc(dueVal)}">
            <textarea class="ld-cls-modal-input" id="ld-asg-cards" rows="6" placeholder="słówko - tłumaczenie">${esc(cardsText)}</textarea>
            <div class="ld-cls-modal-actions">
              <button type="button" class="ld-cls-btn-ghost" data-m="cancel">Anuluj</button>
              <button type="button" class="ld-cls-btn-primary" data-m="ok">Zapisz zmiany</button>
            </div>
          </div>`;
        document.body.appendChild(overlay);
        overlay.querySelector("#ld-asg-title").focus();

        const res = await new Promise((resolve) => {
          overlay.addEventListener("click", (ev) => {
            if (ev.target === overlay || ev.target.closest(".ld-cls-modal-x") || ev.target.closest('[data-m="cancel"]')) {
              overlay.remove();
              resolve(null);
            } else if (ev.target.closest('[data-m="ok"]')) {
              const title = overlay.querySelector("#ld-asg-title").value.trim();
              const due = overlay.querySelector("#ld-asg-due").value.trim();
              const raw = overlay.querySelector("#ld-asg-cards").value;
              if (!title) { overlay.querySelector("#ld-asg-title").focus(); return; }
              const nextCards = raw.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
                const parts = line.split(/\s[-–—:]\s|\s*-\s*/);
                return { front: (parts[0] || "").trim(), back: (parts.slice(1).join(" - ") || "").trim() };
              }).filter((x) => x.front && x.back);
              overlay.remove();
              resolve({ title, due, cards: nextCards });
            }
          });
        });

        if (!res) return;
        const payload = { title: res.title, cards: res.cards, due_date: res.due ? res.due + "T23:59:00Z" : null };
        const ur = await sb.from("class_assignments").update(payload).eq("id", a.id);
        if (ur.error) { msg("err", ur.error.message || "Nie udało się zapisać zmian."); return; }
        await loadAssignments(c);
        msg("ok", "Zestaw zaktualizowany.");
      };
    });
  }

 

  async function sendEmailNotify(payload) {
    try {
      const { data, error } = await sb.functions.invoke("send-class-email", {
        body: {
          ...payload,
          sender_email: (user && user.email) || ""
        }
      });
      if (error) msg("err", "Błąd maila: " + (error.message || error));
      else if (data && data.error) msg("err", "Błąd Brevo: " + data.error);
    } catch (e) {
      msg("err", "Błąd maila: " + (e.message || e));
    }
  }
async function loadMaterials(c) {
    const box = $("#ld-cls-mat-list");
    if (!box) return;
    const r = await sb.from("class_materials").select("*").eq("class_id", c.id).order("created_at", { ascending: false });
    if (r.error) { box.innerHTML = '<p class="ld-cls-muted">Uruchom SQL dla tabeli class_materials, aby włączyć materiały.</p>'; return; }
    const rows = r.data || [];
    if (!rows.length) {
      box.innerHTML = '<p class="ld-cls-muted">Brak dodanych materiałów dla tej klasy.</p>';
      return;
    }
    const owner = isOwner(c);
    box.innerHTML = rows.map((m) => `
      <div class="ld-cls-mat-item">
        <div class="ld-cls-mat-left">
          <div class="ld-cls-mat-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="8" y1="13" x2="16" y2="13"/>
              <line x1="8" y1="17" x2="13" y2="17"/>
            </svg>
          </div>
          <div class="ld-cls-mat-meta">
            <strong>${esc(m.title)}</strong>
            ${m.note ? `<span class="ld-cls-mat-note">${esc(m.note)}</span>` : ""}
            <span class="ld-cls-mat-date">Dodano: ${esc(fmtDate(m.created_at))}</span>
          </div>
        </div>
        <div class="ld-cls-mat-actions">
          ${m.url ? `<a class="ld-cls-mat-link" href="${esc(m.url)}" target="_blank" rel="noopener">Otwórz ↗</a>` : ""}
          ${owner ? `<button class="ld-cls-kick-text" data-act="material-del" data-id="${esc(m.id)}" title="Usuń materiał" aria-label="Usuń materiał">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6"/>
              <path d="M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </button>` : ""}
        </div>
      </div>`).join("");

  }
  function openQrModal(c) {
    const src = $("#ld-cls-qr");
    const modal = document.createElement("div");
    modal.className = "ld-qr-modal";
    modal.innerHTML = `<div class="ld-qr-modal-box">
        <button type="button" class="ld-qr-close" aria-label="Zamknij">✕</button>
        <h3>${esc(c.name)}</h3>
        <div class="ld-qr-big-code">${esc(c.join_code)}</div>
        <div class="ld-qr-big-img">${src ? src.innerHTML : ""}</div>
        <p class="ld-cls-muted">Zeskanuj telefonem, aby dołączyć do klasy</p>
      </div>`;
    modal.addEventListener("click", (ev) => {
      if (ev.target === modal || ev.target.closest(".ld-qr-close")) modal.remove();
    });
    document.body.appendChild(modal);
  }

  async function loadMembersOld(c) {
    const box = $("#ld-cls-members");
    const r = await sb.from("class_members").select("user_id,joined_at").eq("class_id", c.id).order("joined_at");
    if (!box) return;
    if (r.error) { box.textContent = "Nie udało się wczytać uczniów."; return; }
    const rows = r.data || [];
    if (!rows.length) { box.innerHTML = '<p class="ld-cls-muted">Nikt jeszcze nie dołączył. Podaj uczniom kod lub pokaż kod QR.</p>'; return; }
    const p = await sb.from("profiles").select("id,display_name").in("id", rows.map((m) => m.user_id));
    const names = {};
    ((p && p.data) || []).forEach((x) => { names[x.id] = x.display_name; });
    box.innerHTML = rows.map((m) => {
      const name = names[m.user_id] || "Uczeń";
      return `<div class="ld-cls-member"><span class="ld-cls-av">${esc(name.charAt(0).toUpperCase())}</span>
        <div class="ld-cls-member-info"><strong>${esc(name)}</strong><span>Dołączył(a) ${esc(fmtDate(m.joined_at))}</span></div>
        <button class="ld-cls-kick" data-act="kick" data-uid="${esc(m.user_id)}" title="Usuń z klasy">✕</button></div>`;
    }).join("");
  }

  /* ---------- AKCJE ---------- */
  async function doJoin(raw) {
    const code = String(raw || "").trim().toUpperCase();
    if (!code) { msg("err", "Wpisz kod klasy."); return; }
    const r = await sb.rpc("join_class", { p_code: code });
    if (r.error) throw r.error;
    await refresh();
    openId = r.data;
    render();
    msg("ok", "Dołączono do klasy!");
  }

  async function copy(text, okText, btn) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      // Fallback dla przeglądarek blokujących clipboard API
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch (e2) {}
    }
    if (ok) {
      msg("ok", okText);
      if (btn) {
        const old = btn.textContent;
        btn.textContent = "✓ Skopiowano";
        btn.classList.add("is-copied");
        setTimeout(() => { btn.textContent = old; btn.classList.remove("is-copied"); }, 1600);
      }
    } else {
      msg("err", "Nie udało się skopiować.");
    }
  }

  async function onClick(e) {
    function openMsgModal(title) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "ld-cls-modal-bg";
      overlay.innerHTML = `
        <div class="ld-cls-modal" role="dialog" aria-modal="true">
          <div class="ld-cls-modal-head">
            <h3>${esc(title)}</h3>
            <button type="button" class="ld-cls-modal-x" aria-label="Zamknij">×</button>
          </div>
          <textarea class="ld-cls-modal-input" rows="4" placeholder="Wpisz wiadomość..."></textarea>
          <div class="ld-cls-modal-actions">
            <button type="button" class="ld-cls-btn-ghost" data-m="cancel">Anuluj</button>
            <button type="button" class="ld-cls-btn-primary" data-m="ok">Wyślij</button>
          </div>
        </div>`;

      const input = overlay.querySelector("textarea");
      const done = (val) => {
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === "Escape") done(null);
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") done(input.value.trim() || null);
      };

      overlay.addEventListener("click", (e) => {
        if (e.target === overlay || e.target.closest(".ld-cls-modal-x") || e.target.closest('[data-m="cancel"]')) done(null);
        if (e.target.closest('[data-m="ok"]')) done(input.value.trim() || null);
      });
      document.addEventListener("keydown", onKey);
      document.body.appendChild(overlay);
      input.focus();
    });
  }
    const el = e.target.closest("[data-act],[data-open]");
    if (!el || !page.contains(el)) return;
    if (el.dataset.open) { openId = el.dataset.open; render(); return; }
    const act = el.dataset.act;
    const c = classes.find((x) => x.id === openId);
    try {
      if (act === "login") { if (window.LDAccount) window.LDAccount.open(); }
      else if (act === "back") { openId = null; render(); }
else if (act === "copy-code" && c) { await copy(c.join_code, "Kod skopiowany.", el); }
      else if (act === "copy-link" && c) { await copy(linkFor(c.join_code), "Link skopiowany.", el); }
      else if (act === "qr-zoom" && c) { openQrModal(c); }
      else if (act === "edit-class" && c) {
        const newName = prompt("Nowa nazwa klasy:", c.name || "");
        if (newName === null) return;
        const newDesc = prompt("Nowy opis (opcjonalnie):", c.description || "");
        if (newDesc === null) return;
        const r = await sb.from("classes").update({ name: newName.trim() || c.name, description: newDesc.trim() }).eq("id", c.id);
        if (r.error) throw r.error;
        c.name = newName.trim() || c.name;
        c.description = newDesc.trim();
        render();
        msg("ok", "Dane klasy zapisane.");
      }
      else if (act === "assign-add" && c) {
        const overlay = document.createElement("div");
        overlay.className = "ld-cls-modal-bg";
        overlay.innerHTML = `
          <div class="ld-cls-modal" role="dialog" aria-modal="true" style="max-width:480px">
            <div class="ld-cls-modal-head">
              <h3>Przypisz zestaw dla klasy</h3>
              <button type="button" class="ld-cls-modal-x" aria-label="Zamknij">×</button>
            </div>
            <input type="text" class="ld-cls-modal-input" style="min-height:auto" id="ld-asg-title" placeholder="Nazwa zestawu, np. Owoce i warzywa">
            <input type="date" class="ld-cls-modal-input" style="min-height:auto" id="ld-asg-due">
            <textarea class="ld-cls-modal-input" id="ld-asg-cards" rows="5" placeholder="Wpisz fiszki, po jednej w linii:&#10;hola - cześć&#10;gracias - dziękuję&#10;agua - woda"></textarea>
            <div class="ld-cls-modal-actions">
              <button type="button" class="ld-cls-btn-ghost" data-m="cancel">Anuluj</button>
              <button type="button" class="ld-cls-btn-primary" data-m="ok">Przypisz</button>
            </div>
          </div>`;

        document.body.appendChild(overlay);
        overlay.querySelector("#ld-asg-title").focus();

        const res = await new Promise((resolve) => {
          overlay.addEventListener("click", (ev) => {
            if (ev.target === overlay || ev.target.closest(".ld-cls-modal-x") || ev.target.closest('[data-m="cancel"]')) {
              overlay.remove();
              resolve(null);
            } else if (ev.target.closest('[data-m="ok"]')) {
              const title = overlay.querySelector("#ld-asg-title").value.trim();
              const due = overlay.querySelector("#ld-asg-due").value.trim();
              const raw = overlay.querySelector("#ld-asg-cards").value;
              if (!title) { overlay.querySelector("#ld-asg-title").focus(); return; }
              const cards = raw.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
                const parts = line.split(/\s[-–—:]\s|\s*-\s*/);
                return { front: (parts[0] || "").trim(), back: (parts.slice(1).join(" - ") || "").trim() };
              }).filter((x) => x.front && x.back);
              overlay.remove();
              resolve({ title, due, cards });
            }
          });
        });

        if (!res) return;
        const payload = { class_id: c.id, teacher_id: user.id, title: res.title, cards: res.cards };
        if (res.due) payload.due_date = res.due + "T23:59:00Z";
        const r = await sb.from("class_assignments").insert(payload);
        if (r.error) throw r.error;
        await loadAssignments(c);
        msg("ok", `Zestaw „${res.title}” przypisany (${res.cards.length} fiszek).`);
      }
      else if (act === "assign-del" && c) {
        if (!confirm("Usunąć ten zestaw z klasy?")) return;
        const r = await sb.from("class_assignments").delete().eq("id", el.dataset.id);
        if (r.error) throw r.error;
        await loadAssignments(c);
        msg("ok", "Zestaw usunięty.");
      }
      else if (act === "material-add" && c) {
     const title = prompt("Tytuł materiału (np. Notatka z czasu przeszłego):");
     if (!title || !title.trim()) return;
     const url = prompt("Link do materiału (PDF, Google Drive, YouTube — opcjonalnie):", "");
     const note = prompt("Krótki opis / wiadomość do uczniów (opcjonalnie):", "");
     const r = await sb.from("class_materials").insert({
       class_id: c.id,
       created_by: user.id,
       title: title.trim(),
       url: url && url.trim() ? url.trim() : null,
       note: note && note.trim() ? note.trim() : null
     });
     if (r.error) throw r.error;
     await loadMaterials(c);
     await sendEmailNotify({
       type: "material",
       class_id: c.id,
       class_name: c.name,
       sender_name: cleanName(profile && profile.display_name) || user.email,
       title: title.trim(),
       url: url && url.trim() ? url.trim() : "",
       body: note && note.trim() ? note.trim() : ""
     });
     msg("ok", "Materiał dodany i wysłano powiadomienie do klasy.");
   }
   else if (act === "material-del" && c) {
     if (!confirm("Usunąć ten materiał?")) return;
     const r = await sb.from("class_materials").delete().eq("id", el.dataset.id);
     if (r.error) throw r.error;
     await loadMaterials(c);
     msg("ok", "Materiał usunięty.");
   }
      else if (act === "remind" && c) {
     const who = el.dataset.name || "Ucznia";
     const r = await sb.from("notifications").insert({
       user_id: el.dataset.uid, class_id: c.id, sender_id: user.id,
       kind: "reminder", body: `Nauczyciel wysłał przypomnienie o nauce w klasie „${c.name}”.`
     });
     if (r.error) throw r.error;
     await sendEmailNotify({
       type: "reminder",
       class_id: c.id,
       class_name: c.name,
       recipient_id: el.dataset.uid,
       sender_name: cleanName(profile && profile.display_name) || user.email,
       body: `Nauczyciel wysłał przypomnienie o nauce w klasie „${c.name}”.`
     });
     msg("ok", `Wysłano przypomnienie do: ${who}.`);
   }
      else if (act === "message" && c) {
     const who = el.dataset.name || "Ucznia";
     const body = await openMsgModal(`Wiadomość do: ${who}`);
     if (!body || !body.trim()) return;
     const r = await sb.from("notifications").insert({
       user_id: el.dataset.uid, class_id: c.id, sender_id: user.id,
       kind: "message", body: body.trim()
     });
     if (r.error) throw r.error;
     await sendEmailNotify({
       type: "message",
       class_id: c.id,
       class_name: c.name,
       recipient_id: el.dataset.uid,
       sender_name: cleanName(profile && profile.display_name) || user.email,
       body: body.trim()
     });
     msg("ok", `Wiadomość do ${who} została wysłana.`);
   }
      else if (act === "new-code" && c) {
        if (!confirm("Stary kod i kod QR przestaną działać. Wygenerować nowy?")) return;
        const r = await sb.from("classes").update({ join_code: null }).eq("id", c.id).select("join_code").single();
        if (r.error) throw r.error;
        c.join_code = r.data.join_code;
        render();
        msg("ok", "Wygenerowano nowy kod.");
      }
      else if (act === "toggle-open" && c) {
        const r = await sb.from("classes").update({ join_open: !c.join_open }).eq("id", c.id);
        if (r.error) throw r.error;
        c.join_open = !c.join_open;
        render();
        msg("ok", c.join_open ? "Dołączanie włączone." : "Dołączanie wyłączone.");
      }
      else if (act === "delete" && c) {
        if (!confirm("Usunąć klasę „" + c.name + "” razem z listą uczniów? Tej operacji nie można cofnąć.")) return;
        const r = await sb.from("classes").delete().eq("id", c.id);
        if (r.error) throw r.error;
        openId = null;
        await refresh();
        render();
        msg("ok", "Klasa usunięta.");
      }
      else if (act === "leave" && c) {
        if (!confirm("Wyjść z klasy „" + c.name + "”?")) return;
        const r = await sb.from("class_members").delete().eq("class_id", c.id).eq("user_id", user.id);
        if (r.error) throw r.error;
        openId = null;
        await refresh();
        render();
        msg("ok", "Wyszedłeś z klasy.");
      }
      else if (act === "kick" && c) {
        if (!confirm("Usunąć tego ucznia z klasy?")) return;
        const r = await sb.from("class_members").delete().eq("class_id", c.id).eq("user_id", el.dataset.uid);
        if (r.error) throw r.error;
        await refresh();
        render();
        msg("ok", "Uczeń usunięty z klasy.");
      }
    } catch (err) { msg("err", (err && err.message) || "Coś poszło nie tak."); }
  }

  async function onSubmit(e) {
    const f = e.target.closest("[data-form]");
    if (!f || !page.contains(f)) return;
    e.preventDefault();
    try {
      if (f.dataset.form === "join") {
        await doJoin($("#ld-cls-code").value);
      } else if (f.dataset.form === "create") {
        const fd = new FormData(f);
        const name = String(fd.get("cname") || "").trim();
        if (!name) { msg("err", "Podaj nazwę klasy."); return; }
        const r = await sb.from("classes").insert({
          teacher_id: user.id,
          name: name,
          language: fd.get("clang"),
          level: fd.get("clevel"),
          description: String(fd.get("cdesc") || "").trim() || null
        }).select("id").single();
        if (r.error) throw r.error;
        await refresh();
        openId = r.data.id;
        render();
        msg("ok", "Klasa utworzona. Podaj uczniom kod lub pokaż kod QR.");
      }
    } catch (err) { msg("err", (err && err.message) || "Coś poszło nie tak."); }
  }

  /* ---------- MENU, STRONA, STYLE ---------- */
  function go() {
    if (typeof window.showPage === "function") window.showPage("classes");
    else {
      document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
      page.classList.add("active");
    }
    page.classList.add("active");
    document.querySelectorAll(".nav-link").forEach((l) => l.classList.toggle("active", l === linkEl));
    const t = $("#page-title");
    if (t) t.textContent = "Klasy";
  }

  function injectUi() {
    const notes = document.getElementById("notes");
    const ref = $('.nav-link[data-page="sets"]') || $('.nav-link[data-page="notes"]');
    if (!notes || !ref) return false;

    page = document.createElement("section");
    page.className = "page";
    page.id = "classes";
    notes.parentNode.insertBefore(page, notes);

    linkEl = ref.cloneNode(true);
    linkEl.classList.remove("active");
    linkEl.setAttribute("data-page", "classes");
    if (linkEl.getAttribute("href")) linkEl.setAttribute("href", "#classes");
    const label = linkEl.querySelector(".nav-label");
    if (label) label.textContent = "Klasy";
    const icon = linkEl.querySelector(".nav-icon");
    if (icon) icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    ref.parentNode.insertBefore(linkEl, ref.nextSibling);

    linkEl.addEventListener("click", async (e) => {
      e.preventDefault();
      go();
      try { await refresh(); } catch (err) { diag = "Błąd: " + ((err && err.message) || err); }
      render();
    });

    document.addEventListener("click", (e) => {
      const t = e.target.closest && e.target.closest(".nav-link, [data-go], #home-logo");
      if (t && t !== linkEl) { page.classList.remove("active"); linkEl.classList.remove("active"); }
    });

    page.addEventListener("click", onClick);
    page.addEventListener("click", onWallClick);
    page.addEventListener("submit", onWallSubmit);
    page.addEventListener("submit", onSubmit);

    const st = document.createElement("style");
    st.textContent = `
      #classes .ld-cls-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:20px}
      #classes .ld-cls-box h3{margin:0 0 6px}
      #classes .ld-cls-form,#classes .ld-cls-form-row{display:flex;gap:10px}
      #classes .ld-cls-form{flex-direction:column;margin-top:12px}
      #classes .ld-cls-form-row{margin-top:12px;align-items:stretch}
      #classes .ld-cls-form .ld-cls-form-row{margin-top:0}
      #classes input,#classes select{flex:1;min-width:0;padding:11px 13px;border-radius:11px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font:inherit;font-size:14px;outline:none}
      #classes input:focus,#classes select:focus{border-color:var(--accent,#7c6cf0)}
      #classes select option{color:#111}
      #classes .ld-cls-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
      #classes .ld-cls-card{cursor:pointer;position:relative}
      #classes .ld-cls-card h3{margin:10px 0 4px}
      #classes .ld-cls-badge{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;padding:4px 10px;border-radius:999px;background:var(--accent-soft,rgba(124,108,240,.15));color:var(--accent,#7c6cf0)}
      #classes .ld-cls-meta{margin-top:10px;font-size:13px;opacity:.75}
      #classes .ld-cls-muted{opacity:.7;font-size:13px;margin:4px 0}
      #classes .ld-cls-empty{text-align:center;padding:36px 20px}
      #classes .ld-cls-back{margin-bottom:10px}
      #classes .ld-cls-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}
      #classes .ld-cls-code{font-size:38px;font-weight:800;letter-spacing:.22em;margin:8px 0 12px;color:var(--accent,#7c6cf0)}
      #classes .ld-cls-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
      #classes .ld-cls-qr{width:220px;max-width:100%;background:#fff;padding:10px;border-radius:14px;margin:0 0 12px}
      #classes .ld-cls-qr svg,#classes .ld-cls-qr img{width:100%;height:auto;display:block}
      #classes .ld-cls-member{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(128,128,128,.2)}
      #classes .ld-cls-member:last-child{border-bottom:0}
      #classes .ld-cls-av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:var(--accent-soft,rgba(124,108,240,.15));color:var(--accent,#7c6cf0)}
      #classes .ld-cls-member-info{flex:1;display:flex;flex-direction:column;gap:2px}
      #classes .ld-cls-member-info span{font-size:12px;opacity:.65}
      #classes .ld-cls-kick{border:0;background:transparent;color:inherit;opacity:.5;cursor:pointer;font-size:15px;padding:6px}
      #classes .ld-cls-kick:hover{opacity:1;color:#ff453a}
      #classes .ld-cls-danger{margin-top:18px}
      #classes .ld-cls-msg{display:none;margin:0 0 14px;padding:12px 14px;border-radius:12px;font-size:14px}
      #classes .ld-cls-msg.ok{background:rgba(48,209,88,.14);color:#30d158}
      #classes .ld-cls-msg.err{background:rgba(255,69,58,.14);color:#ff6b61}
      #classes .ld-cls-detail-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
   #classes .ld-cls-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px}
   #classes .ld-stat-card{background:var(--surface,rgba(128,128,128,.08));border:1px solid rgba(128,128,128,.18);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:4px}
   #classes .ld-stat-card span{font-size:12px;opacity:.68}
   #classes .ld-stat-card strong{font-size:24px;font-weight:800;color:var(--accent,#7c6cf0)}
   #classes .ld-cls-members-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
   #classes .ld-cls-members-head h3{margin:0}
   #classes .ld-cls-members-tools{display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;min-width:220px}
   #classes .ld-cls-members-tools input{min-width:140px;padding:8px 11px;font-size:13px}
   #classes .ld-cls-stale-dot{font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(255,69,58,.14);color:#ff6b61;margin-left:6px;vertical-align:middle}
   #classes .ld-cls-assignments,#classes .ld-cls-materials{margin-top:16px}
   /* === Ładny design: Materiały klasy === */
#classes .ld-cls-materials {
  margin-top: 16px;
}

#classes #ld-cls-mat-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 14px;
}

#classes .ld-cls-mat-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  border-radius: 14px;
  background: #f8f9fc;
  border: 1px solid #e6e9f2;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

#classes .ld-cls-mat-item:hover {
  background: #ffffff;
  border-color: #cfd6eb;
  box-shadow: 0 6px 18px rgba(99, 102, 241, 0.08);
  transform: translateY(-1px);
}

#classes .ld-cls-mat-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;
}
#classes .ld-cls-mat-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: rgba(99, 102, 241, 0.1);
  color: #5b50e6;
  flex-shrink: 0;
}
#classes .ld-cls-mat-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
#classes .ld-cls-mat-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

#classes .ld-cls-mat-item strong {
  font-size: 15px;
  font-weight: 700;
  color: #181c2e;
  line-height: 1.3;
}

#classes .ld-cls-mat-item span {
  font-size: 13px;
  color: #5b627a;
  line-height: 1.4;
}

#classes .ld-cls-mat-item span:last-child {
  font-size: 12px;
  color: #8b93ab;
  margin-top: 2px;
}

#classes .ld-cls-mat-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 14px;
  border-radius: 10px;
  background: rgba(99, 102, 241, 0.1);
  color: #5b50e6;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;
}

#classes .ld-cls-mat-link:hover {
  background: #6366f1;
  color: #ffffff;
}

#classes .ld-cls-mat-item .ld-cls-kick-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid rgba(239, 68, 68, 0.22);
  background: rgba(239, 68, 68, 0.06);
  color: #dc2626;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

#classes .ld-cls-mat-item .ld-cls-kick-text:hover {
  background: #ef4444;
  border-color: #ef4444;
  color: #ffffff;
}

@media (max-width: 600px) {
  #classes .ld-cls-mat-item {
    flex-direction: column;
    align-items: flex-start;
  }
}
   #classes .ld-cls-assign-item{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(128,128,128,.18)}
   #classes .ld-cls-assign-item:last-child{border-bottom:0}
   #classes .ld-cls-assign-item span{display:block;font-size:12px;opacity:.7;margin-top:2px}
   #classes .ld-wall-pin{border:0;background:transparent;cursor:pointer;font-size:15px;opacity:.45;padding:4px 6px;border-radius:8px;transition:.15s}
   #classes .ld-wall-pin:hover,#classes .ld-wall-pin.is-pinned{opacity:1;background:rgba(124,108,240,.14)}
   #classes .ld-cls-action-btn{padding:6px 10px;border-radius:8px;border:1px solid rgba(128,128,128,.28);background:transparent;color:inherit;font-size:12px;cursor:pointer}
   #classes .ld-cls-action-btn:hover{border-color:var(--accent,#7c6cf0);color:var(--accent,#7c6cf0)}
   #classes .ld-cls-kick-text{border:0;background:transparent;color:#ff6b61;font-size:12px;cursor:pointer;padding:6px 8px}
   #classes .ld-cls-student-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
   #classes .ld-cls-closed-badge{margin:0 0 10px;font-size:12px;font-weight:600;color:#ff9f0a}
   .ld-qr-modal{position:fixed;inset:0;background:rgba(0,0,0,.72);display:grid;place-items:center;z-index:9999;padding:16px}
   .ld-qr-modal-box{position:relative;background:#1a1a22;color:#fff;border-radius:20px;padding:28px;max-width:420px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.45)}
   .ld-qr-close{position:absolute;top:12px;right:12px;border:0;background:rgba(255,255,255,.12);color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:15px}
   .ld-qr-big-code{font-size:40px;font-weight:800;letter-spacing:.2em;margin:8px 0 16px;color:#a78bfa}
   .ld-qr-big-img{background:#fff;padding:14px;border-radius:16px;display:inline-block;margin-bottom:12px}
   .ld-qr-big-img svg,.ld-qr-big-img img{width:240px;height:240px;display:block}
   .ld-cls-modal-bg {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
}
.ld-cls-modal {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.28);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ld-cls-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ld-cls-modal-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}
.ld-cls-modal-x {
  border: 0;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
}
.ld-cls-modal-x:hover { background: #f1f5f9; color: #0f172a; }
.ld-cls-modal-input {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  min-height: 96px;
  padding: 12px;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  font: inherit;
  font-size: 14px;
  color: #0f172a;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ld-cls-modal-input:focus {
  border-color: var(--accent, #7c6cf0);
  box-shadow: 0 0 0 3px rgba(124, 108, 240, 0.18);
}
.ld-cls-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.ld-cls-btn-ghost, .ld-cls-btn-primary {
  padding: 9px 16px;
  border-radius: 10px;
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: 0;
}
.ld-cls-btn-ghost { background: #f1f5f9; color: #334155; }
.ld-cls-btn-ghost:hover { background: #e2e8f0; }
.ld-cls-btn-primary { background: var(--accent, #7c6cf0); color: #fff; }
.ld-cls-btn-primary:hover { filter: brightness(0.92); }
#classes .ld-cls-notifs{margin-top:16px}
#classes .ld-cls-notif-item{display:flex;flex-direction:column;gap:6px;padding:12px 0;border-bottom:1px solid rgba(128,128,128,.18)}
#classes .ld-cls-notif-item:last-child{border-bottom:0}
#classes .ld-cls-notif-item .ld-cls-badge{align-self:flex-start}
#classes .ld-cls-notif-body{font-size:14px;line-height:1.45;white-space:pre-wrap}
#classes .ld-cls-mat-item{display:flex;align-items:center;justify-content:space-between;gap:14px}
#classes .ld-cls-mat-left{display:flex;align-items:center;gap:14px;min-width:0;flex:1}
#classes .ld-cls-mat-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:10px;background:rgba(99,102,241,0.1);color:#5b50e6;flex-shrink:0}
#classes .ld-cls-mat-meta{display:flex;flex-direction:column;gap:3px;min-width:0}
#classes .ld-cls-mat-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}
#classes .ld-cls-notifs{padding:0;overflow:hidden}
#classes .ld-cls-notifs-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;background:transparent;border:0;cursor:pointer;font:inherit;color:inherit;text-align:left}
#classes .ld-cls-notifs-toggle:hover{background:rgba(99,102,241,0.04)}
#classes .ld-cls-notifs-title{display:inline-flex;align-items:center;gap:10px;font-weight:700;font-size:15px}
#classes .ld-cls-notifs-unread{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 7px;border-radius:999px;background:#5b50e6;color:#fff;font-size:12px;font-weight:700}
#classes .ld-cls-notifs-chev{font-size:14px;color:#64748b;transition:transform .2s ease}
#classes .ld-cls-notifs:not(.is-collapsed) .ld-cls-notifs-chev{transform:rotate(180deg)}
#classes .ld-cls-notifs.is-collapsed .ld-cls-notifs-list{display:none}
#classes .ld-cls-notifs-list{padding:0 20px 18px;display:flex;flex-direction:column;gap:10px}
#classes .ld-cls-notif-item.is-unread{background:rgba(99,102,241,0.06);border-color:rgba(99,102,241,0.25)}
.ld-cls-fc-list{display:flex;flex-direction:column;gap:10px}
.ld-cls-fc{padding:14px 16px;border-radius:12px;background:#f8f9fc;border:1px solid #e2e8f0;cursor:pointer;transition:background .15s,border-color .15s}
.ld-cls-fc:hover{background:#eef2ff;border-color:#c7d2fe}
.ld-cls-fc strong{display:block;font-size:15px;color:#0f172a}
.ld-cls-fc span{display:block;font-size:12px;color:#64748b;margin-top:3px}
.ld-cls-fc-back strong{color:#4f46e5}
.ld-cls-assign-item .ld-teacher-badge,.ld-teacher-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.02em;line-height:1.2;color:#fff!important;background:var(--accent,var(--ld-accent,#6366f1))!important;box-shadow:0 1px 2px rgba(0,0,0,.1)}
    `;
    document.head.appendChild(st);
    return true;
  }

  async function handlePendingJoin() {
    const u = new URL(location.href);
    const fromUrl = u.searchParams.get("join");
    if (fromUrl) {
      sessionStorage.setItem("ld-pending-join", fromUrl.toUpperCase());
      u.searchParams.delete("join");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    const pending = sessionStorage.getItem("ld-pending-join");
    if (!pending) return;
    go();
    if (!user) {
      render();
      msg("ok", "Zaloguj się lub załóż konto, aby dołączyć do klasy (kod: " + pending + ").");
      if (window.LDAccount) window.LDAccount.open();
      return;
    }
    sessionStorage.removeItem("ld-pending-join");
    try { await doJoin(pending); } catch (err) { render(); msg("err", (err && err.message) || "Nie udało się dołączyć."); }
  }

  async function init() {
    if (!injectUi()) return;
    try {
      await refresh();
      render();
      await handlePendingJoin();
      if (!listenerSet) {
        listenerSet = true;
        sb.auth.onAuthStateChange((ev, session) => {
          if (ev !== "SIGNED_IN" && ev !== "SIGNED_OUT") return;
          const id = session && session.user ? session.user.id : null;
          if (id === (user ? user.id : null)) return;
          setTimeout(async () => {
            try { await refresh(); } catch (e) { /* render pokaże stan */ }
            render();
            await handlePendingJoin();
          }, 0);
        });
      }
    } catch (err) {
      render();
      msg("err", "Nie udało się połączyć z bazą klas: " + ((err && err.message) || "błąd"));
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* === Własna lista rozwijana zamiast systemowej === */
(function () {
  var FLAGS = {
    "Hiszpański": "🇪🇸", "Angielski": "🇬🇧", "Niemiecki": "🇩🇪",
    "Francuski": "🇫🇷", "Włoski": "🇮🇹", "Portugalski": "🇵🇹", "Polski": "🇵🇱"
  };
  function lbl(t) {
    var f = FLAGS[t];
    return '<span class="ld-dd-lbl">' + (f ? '<span class="ld-flag">' + f + "</span>" : "") + t + "</span>";
  }

  function enhance(sel) {
    if (sel.dataset.ldDd) return;
    sel.dataset.ldDd = "1";

    var wrap = document.createElement("div");
    wrap.className = "ld-dd";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.style.display = "none";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ld-dd-btn";
    var menu = document.createElement("div");
    menu.className = "ld-dd-menu";
    wrap.appendChild(btn);
    wrap.appendChild(menu);

    function renderBtn() {
      var opt = sel.options[sel.selectedIndex];
      btn.innerHTML =
        "<span>" + (opt ? lbl(opt.textContent) : "") + "</span>" +
        '<svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1.5l5 5 5-5"/></svg>';
    }

    function renderMenu() {
      menu.innerHTML = "";
      Array.prototype.forEach.call(sel.options, function (o, i) {
        var item = document.createElement("div");
        item.className = "ld-dd-item" + (i === sel.selectedIndex ? " active" : "");
        item.innerHTML = lbl(o.textContent);
        item.addEventListener("click", function (e) {
          e.stopPropagation();
          sel.selectedIndex = i;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          wrap.classList.remove("open");
          renderBtn();
        });
        menu.appendChild(item);
      });
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      document.querySelectorAll(".ld-dd.open").forEach(function (d) {
        if (d !== wrap) d.classList.remove("open");
      });
      renderMenu();
      wrap.classList.toggle("open");
    });

    renderBtn();
  }

  function scan() {
    document.querySelectorAll("#classes select").forEach(enhance);
  }

  document.addEventListener("click", function () {
    document.querySelectorAll(".ld-dd.open").forEach(function (d) {
      d.classList.remove("open");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".ld-dd.open").forEach(function (d) {
        d.classList.remove("open");
      });
    }
  });

  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
