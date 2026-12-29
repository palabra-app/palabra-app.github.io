/* Palabra - Klasy (nauczyciel / uczen), etap 1 */
(function () {
  "use strict";
  const CFG = window.LD_SUPABASE || {};
  if (!CFG.url || !CFG.anonKey) return;

  const LANGS = ["Hiszpański", "Angielski", "Niemiecki", "Francuski", "Włoski", "Portugalski", "Polski"];
  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
  let sb = null, user = null, profile = null, classes = [], openId = null;
  let page = null, linkEl = null, listenerSet = false, diag = "";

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

  async function refresh() {
    await ensureSb();
    const s = await sb.auth.getSession();
    user = s.data && s.data.session ? s.data.session.user : null;
    if (!user) { profile = null; classes = []; return; }
    const p = await sb.from("profiles").select("role,display_name").eq("id", user.id).maybeSingle();
    profile = p.data || { role: "student" };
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
    let h = `<button class="secondary-button ld-cls-back" data-act="back">← Wszystkie klasy</button>
      <div class="page-intro"><h2>${esc(c.name)}</h2><p>${esc(meta)}${c.description ? " — " + esc(c.description) : ""}</p></div>
      <div id="ld-cls-msg" class="ld-cls-msg"></div>`;
    if (owner) {
      h += `<div class="ld-cls-detail-grid">
        <div class="surface-card ld-cls-code-card">
          <span class="small-label">KOD DOŁĄCZENIA</span>
          <div class="ld-cls-code">${esc(c.join_code)}</div>
          ${c.join_open ? "" : '<p class="ld-cls-muted">Dołączanie jest obecnie wyłączone.</p>'}
          <div class="ld-cls-actions">
            <button class="secondary-button" data-act="copy-code">Kopiuj kod</button>
            <button class="secondary-button" data-act="copy-link">Kopiuj link</button>
            <button class="secondary-button" data-act="new-code">Nowy kod</button>
            <button class="secondary-button" data-act="toggle-open">${c.join_open ? "Wyłącz dołączanie" : "Włącz dołączanie"}</button>
          </div>
          <div id="ld-cls-qr" class="ld-cls-qr"></div>
          <p class="ld-cls-muted">Uczeń skanuje kod QR telefonem i po zalogowaniu od razu trafia do klasy.</p>
        </div>
        <div class="surface-card"><h3>Uczniowie</h3><div id="ld-cls-members" class="ld-cls-members">Wczytywanie…</div></div>
      </div>
      <div class="ld-cls-danger"><button class="secondary-button" data-act="delete">Usuń klasę</button></div>`;
    } else {
      h += `<div class="surface-card"><h3>Jesteś uczniem tej klasy</h3>
        <p class="ld-cls-muted">Tablica z postami i materiałami pojawi się w kolejnym etapie.</p>
        <button class="secondary-button" data-act="leave">Wyjdź z klasy</button></div>`;
    }
    return h;
  }

  function render() {
    if (!page) return;
    if (!user) {
      page.innerHTML = `<div class="page-intro"><h2>Klasy</h2><p>Twórz klasy dla uczniów albo dołącz do klasy nauczyciela.</p></div>
        <div id="ld-cls-msg" class="ld-cls-msg"></div>
        <div class="surface-card ld-cls-empty"><h3>Zaloguj się, aby korzystać z klas</h3>
        <p class="ld-cls-muted">Załóż konto jako uczeń lub nauczyciel.</p>
        <button class="primary-button" data-act="login">Zaloguj się</button></div>`;
      return;
    }
    const c = openId ? classes.find((x) => x.id === openId) : null;
    if (c) {
      page.innerHTML = detailHtml(c);
      if (isOwner(c)) { drawQr(linkFor(c.join_code)); loadMembers(c); }
    } else {
      openId = null;
      page.innerHTML = listHtml();
    }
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

  async function loadMembers(c) {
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

  async function copy(text, okText) {
    try { await navigator.clipboard.writeText(text); msg("ok", okText); }
    catch (e) { msg("err", "Nie udało się skopiować."); }
  }

  async function onClick(e) {
    const el = e.target.closest("[data-act],[data-open]");
    if (!el || !page.contains(el)) return;
    if (el.dataset.open) { openId = el.dataset.open; render(); return; }
    const act = el.dataset.act;
    const c = classes.find((x) => x.id === openId);
    try {
      if (act === "login") { if (window.LDAccount) window.LDAccount.open(); }
      else if (act === "back") { openId = null; render(); }
      else if (act === "copy-code" && c) { await copy(c.join_code, "Kod skopiowany."); }
      else if (act === "copy-link" && c) { await copy(linkFor(c.join_code), "Link skopiowany."); }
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
