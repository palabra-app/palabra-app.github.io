/* LINGUADESK – MOTYW AUTO + DOSTĘPNOŚĆ (a11y-theme.js) */
(() => {
  const K_AUTO = "ld_theme_auto";
  const K_CVD = "ld_cvd";
  const K_CONTRAST = "ld_contrast";
  const root = document.documentElement;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const isOn = (k) => localStorage.getItem(k) === "1";

  const css = `
  .ld-switch{position:relative;display:inline-block;width:46px;height:28px;flex-shrink:0}
  .ld-switch input{opacity:0;width:0;height:0;position:absolute}
  .ld-switch-track{position:absolute;inset:0;border-radius:99px;background:rgba(128,128,128,.35);transition:background .2s;cursor:pointer}
  .ld-switch-track::before{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:transform .2s}
  .ld-switch input:checked+.ld-switch-track{background:var(--accent,#7c6cf0)}
  .ld-switch input:checked+.ld-switch-track::before{transform:translateX(18px)}
  .ld-switch input:focus-visible+.ld-switch-track{outline:2px solid var(--accent,#7c6cf0);outline-offset:2px}
  .ld-segmented.ld-auto-on{opacity:.45;pointer-events:none}

  /* ---- TRYB DLA DALTONISTÓW (paleta Okabe-Ito + symbole) ---- */
  html[data-cvd="on"] .ld-wtile.correct,html[data-cvd="on"] .ld-wkey.correct{background:#0072B2!important;color:#fff!important;border-color:transparent!important}
  html[data-cvd="on"] .ld-wtile.present,html[data-cvd="on"] .ld-wkey.present{background:#E69F00!important;color:#111!important;border-color:transparent!important}
  html[data-cvd="on"] .ld-wtile.correct,html[data-cvd="on"] .ld-wtile.present{position:relative!important}
  html[data-cvd="on"] .ld-wtile.correct::after{content:"✓";position:absolute;top:3px;right:6px;font-size:12px;font-weight:800}
  html[data-cvd="on"] .ld-wtile.present::after{content:"●";position:absolute;top:3px;right:6px;font-size:9px}
  html[data-cvd="on"] .ld-quiz-answer.correct{background:rgba(0,114,178,.16)!important;border:2px solid #0072B2!important;color:inherit!important}
  html[data-cvd="on"] .ld-quiz-answer.incorrect{background:rgba(213,94,0,.16)!important;border:2px solid #D55E00!important;color:inherit!important}
  html[data-cvd="on"] .ld-quiz-answer.correct::after{content:"✓";margin-left:auto;font-weight:800;color:#0072B2}
  html[data-cvd="on"] .ld-quiz-answer.incorrect::after{content:"✗";margin-left:auto;font-weight:800;color:#D55E00}
  html[data-cvd="on"] .ld-quiz-correct{color:#0072B2!important}
  html[data-cvd="on"] .ld-quiz-incorrect{color:#D55E00!important}
  html[data-cvd="on"] .ld-quiz-correct::before{content:"✓ ";font-weight:800}
  html[data-cvd="on"] .ld-quiz-incorrect::before{content:"✗ ";font-weight:800}
  html[data-cvd="on"] .ld-exercise-feedback.is-correct{background:rgba(0,114,178,.14)!important;border-color:#0072B2!important;color:#0072B2!important}
  html[data-cvd="on"] .ld-exercise-feedback.is-wrong{background:rgba(213,94,0,.14)!important;border-color:#D55E00!important;color:#D55E00!important}
  html[data-cvd="on"] .ld-rv-btn[data-g="0"]{background:#D55E00!important}
  html[data-cvd="on"] .ld-rv-btn[data-g="1"]{background:#E69F00!important;color:#111!important}
  html[data-cvd="on"] .ld-rv-btn[data-g="2"]{background:#0072B2!important}
  html[data-cvd="on"] .ld-rv-btn[data-g="3"]{background:#56B4E9!important;color:#111!important}

  /* ---- WYSOKI KONTRAST ---- */
  html[data-contrast="high"]{--muted:#4a5260;--border:#8a93a3}
  html[data-contrast="high"][data-theme="dark"]{--muted:#cdd4df;--border:#7b8697}
  html[data-contrast="high"] .surface-card,html[data-contrast="high"] .settings-card,html[data-contrast="high"] .stat-card,
  html[data-contrast="high"] .level-card,html[data-contrast="high"] .set-card,html[data-contrast="high"] .exercise-card,
  html[data-contrast="high"] .ld-set-card,html[data-contrast="high"] .calendar-container{border:1.5px solid var(--border)!important}
  html[data-contrast="high"] .nav-link,html[data-contrast="high"] .small-label,html[data-contrast="high"] .menu-title{color:var(--text)!important}
  html[data-contrast="high"] input,html[data-contrast="high"] select,html[data-contrast="high"] textarea{border:1.5px solid var(--border)!important}
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  function applySystemTheme() {
    const theme = mq.matches ? "dark" : "light";
    const btn = document.querySelector(`.ld-seg-btn[data-theme="${theme}"]`);
    if (btn) {
      if (!btn.classList.contains("active")) btn.click();
    } else {
      root.setAttribute("data-theme", theme);
      document.body.classList.toggle("dark-theme", theme === "dark");
    }
  }

  function syncAuto() {
    const on = isOn(K_AUTO);
    document.querySelector(".ld-segmented")?.classList.toggle("ld-auto-on", on);
    if (on) applySystemTheme();
  }

  function applyFlags() {
    if (isOn(K_CVD)) root.setAttribute("data-cvd", "on"); else root.removeAttribute("data-cvd");
    if (isOn(K_CONTRAST)) root.setAttribute("data-contrast", "high"); else root.removeAttribute("data-contrast");
  }

  const switchRow = (id, title, desc) => `
    <div class="setting-row">
      <div class="setting-description"><strong>${title}</strong><span>${desc}</span></div>
      <label class="ld-switch"><input type="checkbox" id="${id}" role="switch"><span class="ld-switch-track"></span></label>
    </div>`;

  function buildUI() {
    const settings = document.getElementById("settings");
    if (!settings || document.getElementById("ld-a11y-group")) return;

    const autoRow = switchRow("ld-auto-theme", "Dopasuj do systemu", "Jasny lub ciemny motyw zmienia się razem z ustawieniami urządzenia.");
    const themeRow = document.querySelector(".ld-segmented")?.closest(".setting-row");
    if (themeRow) themeRow.insertAdjacentHTML("afterend", autoRow);

    const group = document.createElement("div");
    group.className = "settings-group";
    group.id = "ld-a11y-group";
    group.innerHTML = `
      <div class="settings-group-heading">
        <span class="settings-group-icon">◑</span>
        <div><h3>Dostępność</h3><p>Ułatw sobie czytanie i rozpoznawanie kolorów.</p></div>
      </div>
      <div class="settings-card">
        ${themeRow ? "" : autoRow}
        ${switchRow("ld-cvd-mode", "Tryb dla daltonistów", "Zamienia zielony i czerwony na niebieski i pomarańczowy oraz dodaje symbole ✓ i ✗.")}
        ${switchRow("ld-contrast-mode", "Wysoki kontrast", "Wyraźniejsze obramowania i ciemniejszy tekst pomocniczy.")}
      </div>`;
    const firstGroup = settings.querySelector(".settings-group");
    if (firstGroup) firstGroup.after(group); else settings.querySelector(".settings-layout")?.prepend(group);

    const bind = (id, key, after) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.checked = isOn(key);
      el.addEventListener("change", () => {
        localStorage.setItem(key, el.checked ? "1" : "0");
        after();
      });
    };
    bind("ld-auto-theme", K_AUTO, syncAuto);
    bind("ld-cvd-mode", K_CVD, applyFlags);
    bind("ld-contrast-mode", K_CONTRAST, applyFlags);
  }

  function init() {
    buildUI();
    applyFlags();
    syncAuto();
  }

  const onChange = () => { if (isOn(K_AUTO)) applySystemTheme(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange); else mq.addListener(onChange);

  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();