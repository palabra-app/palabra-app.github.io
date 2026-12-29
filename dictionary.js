(function () {
  const STORAGE_KEY = 'linguadesk-study-sets-v2';
  const HISTORY_KEY = 'palabra-dict-history-v1';

  const LANGS = [
    { code: 'en', name: 'Angielski', speech: 'en-US', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="60" height="36" fill="#012169"/><path d="M0,0 L60,36 M60,0 L0,36" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,36 M60,0 L0,36" stroke="#C8102E" stroke-width="3"/><path d="M30,0 V36 M0,18 H60" stroke="#fff" stroke-width="10"/><path d="M30,0 V36 M0,18 H60" stroke="#C8102E" stroke-width="6"/></svg>' },
    { code: 'es', name: 'Hiszpański', speech: 'es-ES', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="60" height="36" fill="#AA151B"/><rect y="9" width="60" height="18" fill="#F1BF00"/></svg>' },
    { code: 'de', name: 'Niemiecki', speech: 'de-DE', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="60" height="12" fill="#000"/><rect y="12" width="60" height="12" fill="#DD0000"/><rect y="24" width="60" height="12" fill="#FFCE00"/></svg>' },
    { code: 'fr', name: 'Francuski', speech: 'fr-FR', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="20" height="36" fill="#002395"/><rect x="20" width="20" height="36" fill="#fff"/><rect x="40" width="20" height="36" fill="#ED2939"/></svg>' },
    { code: 'it', name: 'Włoski', speech: 'it-IT', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="20" height="36" fill="#009246"/><rect x="20" width="20" height="36" fill="#fff"/><rect x="40" width="20" height="36" fill="#CE2B37"/></svg>' },
    { code: 'pt', name: 'Portugalski', speech: 'pt-PT', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="24" height="36" fill="#006600"/><rect x="24" width="36" height="36" fill="#FF0000"/><circle cx="24" cy="18" r="6" fill="#FFCC00"/></svg>' },
    { code: 'pl', name: 'Polski', speech: 'pl-PL', flag: '<svg class="pd-flag" viewBox="0 0 60 36"><rect width="60" height="18" fill="#fff"/><rect y="18" width="60" height="18" fill="#DC143C"/></svg>' }
  ];

  const FEATURED = {
    es: [
      { word: 'sobremesa', hint: 'Rozmowa przy stole po posiłku', tag: 'Kultura' },
      { word: 'aprovechar', hint: 'Wykorzystać okazję na maksa', tag: 'Czasownik' },
      { word: 'madrugar', hint: 'Wstać bardzo wcześnie rano', tag: 'Codzienne' },
      { word: 'estrenar', hint: 'Założyć lub użyć czegoś pierwszy raz', tag: 'Unikatowe' },
      { word: 'desvelarse', hint: 'Nie móc zasnąć w nocy', tag: 'Czasownik' },
      { word: 'imprescindible', hint: 'Absolutnie niezbędny', tag: 'Poziom B2' }
    ],
    en: [
      { word: 'serendipity', hint: 'Szczęśliwy, niespodziewany zbieg okoliczności', tag: 'Ciekawe' },
      { word: 'resilient', hint: 'Odporny psychicznie, szybko wracający do formy', tag: 'Poziom C1' },
      { word: 'ephemeral', hint: 'Ulotny, trwający tylko chwilę', tag: 'Literackie' },
      { word: 'ubiquitous', hint: 'Wszechobecny', tag: 'Poziom C1' },
      { word: 'eloquent', hint: 'Elokwentny, mówiący z lekkością', tag: 'Styl' },
      { word: 'overwhelming', hint: 'Przytłaczający lub niesamowity', tag: 'Codzienne' }
    ],
    de: [
      { word: 'Fernweh', hint: 'Tęsknota za dalekimi podróżami', tag: 'Unikatowe' },
      { word: 'Feierabend', hint: 'Czas wolny po skończonej pracy', tag: 'Kultura' },
      { word: 'Ohrwurm', hint: 'Piosenka, która nie chce wyjść z głowy', tag: 'Potoczne' },
      { word: 'Sehnsucht', hint: 'Głęboka tęsknota', tag: 'Emocje' },
      { word: 'Gemütlichkeit', hint: 'Przytulność i błogi spokój', tag: 'Kultura' },
      { word: 'verabreden', hint: 'Umówić się na spotkanie', tag: 'Czasownik' }
    ],
    fr: [
      { word: 'dépaysement', hint: 'Uczucie bycia w zupełnie innym świecie', tag: 'Unikatowe' },
      { word: 'flâner', hint: 'Spacerować bez celu, chłonąc miasto', tag: 'Kultura' },
      { word: 'retrouvailles', hint: 'Radość ze spotkania po długiej rozłące', tag: 'Emocje' },
      { word: 'époustouflant', hint: 'Zapierający dech w piersiach', tag: 'Poziom C1' },
      { word: 'quotidien', hint: 'Codzienność, dzień powszedni', tag: 'Codzienne' },
      { word: 'profiter', hint: 'Korzystać z chwili, cieszyć się', tag: 'Czasownik' }
    ],
    it: [
      { word: 'passeggiata', hint: 'Wieczorny spacer dla przyjemności', tag: 'Kultura' },
      { word: 'magari', hint: 'Oby! Chciałoby się!', tag: 'Potoczne' },
      { word: 'spensierato', hint: 'Beztroski, lekki na duchu', tag: 'Styl' },
      { word: 'abbiocco', hint: 'Senność po obfitym posiłku', tag: 'Potoczne' },
      { word: 'meraviglioso', hint: 'Cudowny, zachwycający', tag: 'Poziom B1' },
      { word: 'riuscire', hint: 'Zdołać coś zrobić, udać się', tag: 'Czasownik' }
    ],
    pt: [
      { word: 'saudade', hint: 'Słodko-gorzka tęsknota', tag: 'Kultura' },
      { word: 'desenrascar', hint: 'Poradzić sobie w trudnej sytuacji', tag: 'Potoczne' },
      { word: 'aproveitar', hint: 'Wykorzystać okazję, cieszyć się', tag: 'Czasownik' },
      { word: 'aconchego', hint: 'Ciepło, przytulność, schronienie', tag: 'Emocje' },
      { word: 'inesquecível', hint: 'Niezapomniany', tag: 'Poziom B2' },
      { word: 'cotidiano', hint: 'Codzienny', tag: 'Codzienne' }
    ],
    pl: [
      { word: 'tęsknota', hint: 'Uczucie braku kogoś lub czegoś', tag: 'Emocje' },
      { word: 'kombinować', hint: 'Szukać sprytnego rozwiązania', tag: 'Potoczne' },
      { word: 'ulotny', hint: 'Krótkotrwały, szybko przemijający', tag: 'Styl' },
      { word: 'niezwykły', hint: 'Wyjątkowy, niespotykany', tag: 'Codzienne' },
      { word: 'zachwyt', hint: 'Silne uczucie podziwu', tag: 'Emocje' },
      { word: 'wytrwałość', hint: 'Konsekwencja w dążeniu do celu', tag: 'Cechy' }
    ]
  };

  const ICONS = {
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    volume: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    shuffle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'
  };

  function injectStyles() {
    if (document.getElementById('palabra-dict-styles')) return;
    const style = document.createElement('style');
    style.id = 'palabra-dict-styles';
    style.textContent = `
      #dictionary {
        width: 100%; max-width: 1050px; margin: 0 auto;
        padding: 10px 4px 48px; box-sizing: border-box;
      }
      .pd-banner {
        position: relative; border-radius: 24px; padding: 28px 30px 26px; margin-bottom: 22px;
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--accent, #7c6cf0) 14%, var(--white, #ffffff)) 0%,
          color-mix(in srgb, var(--accent, #7c6cf0) 4%, var(--white, #ffffff)) 55%,
          var(--white, #ffffff) 100%
        );
        border: 1.5px solid color-mix(in srgb, var(--accent, #7c6cf0) 22%, var(--border, #e5e7eb));
        box-shadow: 0 14px 36px color-mix(in srgb, var(--accent, #7c6cf0) 10%, rgba(15, 23, 42, 0.04));
      }
      .pd-banner-top {
        display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
        flex-wrap: wrap; margin-bottom: 18px;
      }
      .pd-eyebrow {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 11px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
        letter-spacing: 0.07em; text-transform: uppercase;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 14%, transparent);
        color: var(--accent, #7c6cf0); margin-bottom: 10px;
      }
      .pd-banner h1 { font-size: 2rem; font-weight: 800; margin: 0 0 6px; letter-spacing: -0.025em; }
      .pd-banner p { opacity: .74; margin: 0; font-size: 0.95rem; }
      .pd-random-btn {
        display: inline-flex; align-items: center; gap: 8px;
        padding: 10px 16px; border-radius: 12px; cursor: pointer;
        border: 1.5px solid color-mix(in srgb, var(--accent, #7c6cf0) 28%, transparent);
        background: var(--white, #ffffff); color: var(--accent, #7c6cf0);
        font-weight: 600; font-size: 0.88rem; transition: all .18s ease;
      }
      .pd-random-btn:hover {
        background: var(--accent, #7c6cf0); color: #ffffff; transform: translateY(-1px);
        box-shadow: 0 6px 16px color-mix(in srgb, var(--accent, #7c6cf0) 30%, transparent);
      }
      .pd-langs {
        display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 14px;
        padding: 5px; border-radius: 14px; background: rgba(128, 128, 128, 0.07);
      }
      .pd-lang-pill {
        flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
        padding: 8px 12px; border-radius: 10px; font-size: 0.86rem; font-weight: 600;
        border: none; background: transparent; color: inherit; opacity: .78;
        cursor: pointer; transition: all .16s ease;
      }
      .pd-flag {
        width: 18px; height: 12px; border-radius: 3px; flex-shrink: 0;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.12);
      }
      .pd-lang-pill:hover { opacity: 1; color: var(--accent, #7c6cf0); }
      .pd-lang-pill.active {
        opacity: 1; background: var(--accent, #7c6cf0); color: #ffffff;
        box-shadow: 0 4px 12px color-mix(in srgb, var(--accent, #7c6cf0) 34%, transparent);
      }
      .pd-search-box { position: relative; }
      .pd-search-wrap {
        display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 18px;
        border-radius: 16px; background: var(--white, #ffffff);
        border: 1.5px solid color-mix(in srgb, var(--accent, #7c6cf0) 24%, var(--border, #e5e7eb));
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
        transition: border-color .18s ease, box-shadow .18s ease;
      }
      .pd-search-wrap:focus-within {
        border-color: var(--accent, #7c6cf0);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent, #7c6cf0) 16%, transparent);
      }
      .pd-search-icon { color: var(--accent, #7c6cf0); display: flex; align-items: center; }
      .pd-input {
        flex: 1; border: none; background: transparent; color: inherit;
        font-size: 1rem; padding: 11px 4px; outline: none;
      }
      .pd-btn {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 11px 22px; border-radius: 12px; border: none; cursor: pointer;
        background: var(--accent, #7c6cf0); color: #ffffff; font-weight: 600; font-size: 0.92rem;
        box-shadow: 0 6px 16px color-mix(in srgb, var(--accent, #7c6cf0) 30%, transparent);
        transition: transform .15s ease, filter .15s ease;
      }
      .pd-btn:hover { filter: brightness(1.07); transform: translateY(-1px); }
      .pd-suggest {
        position: absolute; top: calc(100% + 8px); left: 0; right: 0; z-index: 60;
        background: var(--white, #ffffff);
        border: 1px solid color-mix(in srgb, var(--accent, #7c6cf0) 24%, var(--border, #e5e7eb));
        border-radius: 14px; box-shadow: 0 16px 36px rgba(15, 23, 42, 0.15);
        overflow: hidden; display: none;
      }
      .pd-suggest.open { display: block; }
      .pd-suggest-item {
        display: flex; align-items: center; gap: 10px; width: 100%; text-align: left;
        padding: 11px 16px; border: none; background: transparent; color: inherit;
        font-size: 0.95rem; cursor: pointer;
      }
      .pd-suggest-item:hover, .pd-suggest-item.selected {
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
        color: var(--accent, #7c6cf0);
      }
      .pd-history-row {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        flex-wrap: wrap; margin: 14px 0 0;
      }
      .pd-history { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .pd-chip {
        padding: 5px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; cursor: pointer;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 10%, transparent);
        border: 1px solid color-mix(in srgb, var(--accent, #7c6cf0) 18%, transparent);
        color: var(--accent, #7c6cf0); transition: all .15s ease;
      }
      .pd-chip:hover { background: var(--accent, #7c6cf0); color: #ffffff; }
      .pd-clear-hist {
        background: none; border: none; color: inherit; opacity: .55; font-size: 0.8rem;
        cursor: pointer; padding: 4px 8px;
      }
      .pd-clear-hist:hover { opacity: 1; color: #ef4444; }
      .pd-discover-head {
        display: flex; align-items: center; justify-content: space-between; margin: 6px 0 14px;
      }
      .pd-discover-head h2 { font-size: 1.15rem; font-weight: 700; margin: 0; }
      .pd-discover-head span { font-size: 0.85rem; opacity: .65; }
      .pd-discover-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px;
      }
      .pd-discover-card {
        display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
        padding: 18px 20px; border-radius: 18px; text-align: left; cursor: pointer;
        background: var(--white, #ffffff); border: 1px solid var(--border, #e5e7eb);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.035);
        transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
      }
      .pd-discover-card:hover {
        transform: translateY(-3px); border-color: var(--accent, #7c6cf0);
        box-shadow: 0 12px 26px color-mix(in srgb, var(--accent, #7c6cf0) 14%, rgba(15, 23, 42, 0.06));
      }
      .pd-dc-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .pd-dc-tag {
        font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
        padding: 3px 9px; border-radius: 999px;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
        color: var(--accent, #7c6cf0);
      }
      .pd-dc-arrow { color: var(--accent, #7c6cf0); opacity: .7; }
      .pd-dc-word { font-size: 1.25rem; font-weight: 800; color: inherit; letter-spacing: -0.015em; }
      .pd-dc-hint { font-size: 0.88rem; opacity: .7; line-height: 1.4; }
      .pd-hero {
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--accent, #7c6cf0) 10%, var(--white, #ffffff)) 0%,
          var(--white, #ffffff) 65%
        );
        border: 1.5px solid color-mix(in srgb, var(--accent, #7c6cf0) 24%, var(--border, #e5e7eb));
        border-radius: 22px; padding: 26px 28px; margin-bottom: 18px;
        box-shadow: 0 10px 28px color-mix(in srgb, var(--accent, #7c6cf0) 10%, rgba(15, 23, 42, 0.04));
      }
      .pd-hero-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
      .pd-word-row { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
      .pd-word { font-size: 2.2rem; font-weight: 800; margin: 0; letter-spacing: -0.025em; }
      .pd-phonetic {
        font-size: 0.9rem; font-weight: 600; padding: 4px 11px; border-radius: 999px;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
        color: var(--accent, #7c6cf0);
      }
      .pd-main-trans { font-size: 1.3rem; font-weight: 700; color: var(--accent, #7c6cf0); margin-top: 8px; }
      .pd-alt-trans { display: flex; gap: 7px; flex-wrap: wrap; margin-top: 12px; }
      .pd-alt-tag {
        font-size: 0.84rem; font-weight: 500; padding: 5px 11px; border-radius: 9px;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
        color: var(--accent, #7c6cf0);
      }
      .pd-icon-btn {
        display: inline-flex; align-items: center; gap: 8px;
        padding: 10px 16px; border-radius: 12px; cursor: pointer;
        border: 1.5px solid color-mix(in srgb, var(--accent, #7c6cf0) 30%, transparent);
        background: color-mix(in srgb, var(--accent, #7c6cf0) 8%, transparent);
        color: var(--accent, #7c6cf0); font-weight: 600; font-size: 0.88rem; transition: all .15s ease;
      }
      .pd-icon-btn:hover { background: var(--accent, #7c6cf0); color: #ffffff; }
      .pd-add-bar {
        display: flex; gap: 10px; align-items: center; flex-wrap: wrap;
        margin-top: 18px; padding-top: 16px;
        border-top: 1px solid color-mix(in srgb, var(--accent, #7c6cf0) 16%, var(--border, #e5e7eb));
      }
      .pd-select {
        padding: 10px 14px; border-radius: 11px;
        border: 1px solid color-mix(in srgb, var(--accent, #7c6cf0) 24%, var(--border, #e5e7eb));
        background: var(--white, #ffffff); color: inherit; font-size: 0.9rem; min-width: 180px;
      }
      .pd-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
      .pd-card {
        background: var(--white, #ffffff);
        border: 1px solid var(--border, #e5e7eb); border-radius: 20px; padding: 22px 26px;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
      }
      .pd-card-title {
        display: inline-flex; align-items: center; padding: 4px 12px; border-radius: 999px;
        margin: 0 0 16px; font-size: 0.78rem; font-weight: 700; text-transform: uppercase;
        letter-spacing: 0.06em; color: var(--accent, #7c6cf0);
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
      }
      .pd-def-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 16px; }
      .pd-def-item { display: flex; gap: 13px; align-items: flex-start; }
      .pd-def-num {
        width: 26px; height: 26px; border-radius: 9px; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        font-size: 0.8rem; font-weight: 700;
        background: var(--accent, #7c6cf0); color: #ffffff; margin-top: 1px;
      }
      .pd-def-main { font-size: 1rem; font-weight: 500; line-height: 1.5; }
      .pd-def-sub { font-size: 0.86rem; opacity: .64; margin-top: 3px; }
      .pd-ex-box {
        margin-top: 9px; padding: 11px 15px; border-radius: 12px;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 7%, transparent);
        border-left: 3px solid var(--accent, #7c6cf0);
      }
      .pd-ex-orig { font-size: 0.93rem; font-style: italic; }
      .pd-ex-pl { font-size: 0.86rem; opacity: .75; margin-top: 3px; }
      .pd-syns { display: flex; gap: 7px; flex-wrap: wrap; margin-top: 14px; }
      .pd-syn-chip {
        padding: 5px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: 600;
        background: color-mix(in srgb, var(--accent, #7c6cf0) 12%, transparent);
        color: var(--accent, #7c6cf0); cursor: pointer; border: none; transition: all .15s ease;
      }
      .pd-syn-chip:hover { background: var(--accent, #7c6cf0); color: #ffffff; }
      .pd-notfound { display: flex; gap: 14px; align-items: flex-start; }
      .pd-notfound-icon { color: #ef4444; flex-shrink: 0; margin-top: 2px; }
      .pd-loading { padding: 36px; text-align: center; opacity: .75; font-size: 0.95rem; }

      [data-theme="dark"] .pd-banner,
      [data-theme="dark"] .pd-hero {
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--accent, #7c6cf0) 18%, #18181c) 0%,
          #18181c 70%
        );
        border-color: color-mix(in srgb, var(--accent, #7c6cf0) 30%, rgba(255,255,255,0.1));
      }
      [data-theme="dark"] .pd-search-wrap,
      [data-theme="dark"] .pd-suggest,
      [data-theme="dark"] .pd-card,
      [data-theme="dark"] .pd-discover-card,
      [data-theme="dark"] .pd-select,
      [data-theme="dark"] .pd-random-btn {
        background: #18181c;
        border-color: rgba(255, 255, 255, 0.1);
      }
    `;
    document.head.appendChild(style);
  }

  const WIKI_CATS = {
    en: 'Category:English_lemmas',
    es: 'Category:Spanish_lemmas',
    de: 'Category:German_lemmas',
    fr: 'Category:French_lemmas',
    it: 'Category:Italian_lemmas',
    pt: 'Category:Portuguese_lemmas',
    pl: 'Category:Polish_lemmas'
  };

  async function fetchRandomLangWords(langCode, count = 6) {
    const cat = WIKI_CATS[langCode] || 'Category:English_lemmas';
    const letters = 'abcdefghijklmnoprstuvw';
    const seconds = 'aeiou';
    const prefix = letters[Math.floor(Math.random() * letters.length)] + seconds[Math.floor(Math.random() * seconds.length)];
    const url = `https://en.wiktionary.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(cat)}&cmnamespace=0&cmlimit=40&cmstartsortkeyprefix=${prefix}&format=json&origin=*`;
    const r = await fetch(url);
    const d = await r.json();
    const rx = /^[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻáéíóúüñÁÉÍÓÚÜÑäöüßÄÖÜàâçéèêëîïôùûüÿÀÂÇÉÈÊËÎÏÔÙÛÜŸàèéìòùÀÈÉÌÒÙãõâêôçÃÕÂÊÔÇ]{4,15}$/;
    const words = (d?.query?.categorymembers || [])
      .map(x => x.title)
      .filter(w => w && rx.test(w))
      .sort(() => Math.random() - 0.5);
    return [...new Set(words)].slice(0, count);
  }

  function stripHtml(html) {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || d.innerText || '').replace(/\s+/g, ' ').trim();
  }

  async function fetchAutocomplete(query, langCode) {
    if (!query || query.length < 2) return [];
    try {
      const url = `https://${langCode}.wiktionary.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=7&namespace=0&format=json&origin=*`;
      const r = await fetch(url);
      const data = await r.json();
      return Array.isArray(data?.[1]) ? data[1] : [];
    } catch { return []; }
  }

  async function fetchDidYouMean(word, langCode) {
    try {
      const url = `https://${langCode}.wiktionary.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(word)}&srlimit=5&format=json&origin=*`;
      const r = await fetch(url);
      const data = await r.json();
      const out = [];
      if (data?.query?.searchinfo?.suggestion) out.push(data.query.searchinfo.suggestion);
      (data?.query?.search || []).forEach(s => { if (s.title && !s.title.includes(':')) out.push(s.title); });
      if (out.length === 0 && word.length > 3) {
        const prefix = await fetchAutocomplete(word.slice(0, Math.min(4, word.length - 1)), langCode);
        out.push(...prefix);
      }
      return [...new Set(out)].slice(0, 6);
    } catch { return []; }
  }

  async function translateWithMatches(text, from, to) {
    if (!text || from === to) return { main: '', alts: [] };
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&dt=bd&q=${encodeURIComponent(text)}`;
      const r = await fetch(url);
      const data = await r.json();
      const main = (data?.[0] || []).map(p => p?.[0] || '').join('').trim();
      const alts = [];
      (data?.[1] || []).forEach(group => {
        (group?.[1] || []).forEach(w => {
          if (w && w.toLowerCase() !== main.toLowerCase() && !alts.includes(w)) alts.push(w);
        });
      });
      return { main, alts: alts.slice(0, 6) };
    } catch {
      return { main: '', alts: [] };
    }
  }

  async function translateShort(text, from, to) {
    if (!text || from === to) return '';
    return (await translateWithMatches(text, from, to)).main;
  }

  async function fetchWordData(word, langCode) {
    const clean = word.trim();
    const lower = clean.toLowerCase();
    const targetLang = langCode === 'pl' ? 'en' : 'pl';

    const [dictData, wikiData, nativeCheck] = await Promise.all([
      langCode === 'en'
        ? fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`)
            .then(r => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null),
      fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(lower)}`)
        .then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`https://${langCode}.wiktionary.org/w/api.php?action=query&titles=${encodeURIComponent(clean)}|${encodeURIComponent(lower)}&format=json&origin=*`)
        .then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]);

    const hasDict = Array.isArray(dictData) && dictData.length > 0;
    const wikiSections = wikiData ? (wikiData[langCode] || []) : [];
    const hasWikiLang = Array.isArray(wikiSections) && wikiSections.length > 0;
    const nativePages = nativeCheck?.query?.pages ? Object.values(nativeCheck.query.pages) : [];
    const existsInNativeWiki = nativePages.some(p => p && !('missing' in p));

    if (!hasDict && !hasWikiLang && !existsInNativeWiki) {
      const suggestions = await fetchDidYouMean(clean, langCode);
      return { notFound: true, word: clean, langCode, suggestions };
    }

    let phonetic = '';
    let audioUrl = '';
    const meanings = [];

    if (hasDict) {
      const entry = dictData[0];
      phonetic = entry.phonetic || (entry.phonetics?.find(p => p.text)?.text) || '';
      audioUrl = entry.phonetics?.find(p => p.audio)?.audio || '';
      (entry.meanings || []).forEach(m => {
        meanings.push({
          partOfSpeech: m.partOfSpeech || 'znaczenie',
          definitions: (m.definitions || []).slice(0, 4).map(d => ({ orig: d.definition, example: d.example || '' })),
          synonyms: (m.synonyms || []).slice(0, 8)
        });
      });
    }

    if (meanings.length === 0 && hasWikiLang) {
      wikiSections.slice(0, 4).forEach(sec => {
        const defs = (sec.definitions || []).slice(0, 4).map(d => ({
          orig: stripHtml(d.definition),
          example: stripHtml(d.parsedExamples?.[0]?.example || d.examples?.[0] || '')
        })).filter(d => d.orig);
        if (defs.length) meanings.push({ partOfSpeech: sec.partOfSpeech || 'znaczenie', definitions: defs, synonyms: [] });
      });
    }

    const transRes = await translateWithMatches(clean, langCode, targetLang);
    const tasks = [];
    meanings.forEach(m => {
      m.definitions.forEach((d, idx) => {
        if (targetLang === 'pl' && idx < 3) tasks.push(translateShort(d.orig, 'en', 'pl').then(pl => { d.pl = pl; }));
        if (d.example && idx < 2) tasks.push(translateShort(d.example, langCode, targetLang).then(pl => { d.examplePl = pl; }));
      });
    });
    await Promise.all(tasks);

    return { notFound: false, word: clean, langCode, translation: transRes.main, altTranslations: transRes.alts, phonetic, audioUrl, meanings };
  }

  function speakWord(word, langCode, audioUrl) {
    if (audioUrl) { new Audio(audioUrl).play().catch(() => {}); return; }
    const langObj = LANGS.find(l => l.code === langCode) || LANGS[0];
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = langObj.speech;
      window.speechSynthesis.speak(u);
    }
  }

  function getSets() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  }

  function saveToSet(setId, word, translation) {
    const sets = getSets();
    const target = sets.find(s => String(s.id) === String(setId));
    if (!target) return false;
    target.cards = target.cards || target.terms || [];
    target.cards.forEach(c => { if (!c.front && c.term) { c.front = c.term; c.back = c.definition || c.term; c.known = !!c.known; } });
    target.cards.push({ id: Date.now(), front: word, back: translation || word, known: false });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sets));
    if (typeof window.ldReloadStudySets === 'function') window.ldReloadStudySets();
    return true;
  }

  function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
  }

  function pushHistory(word, langCode) {
    const list = getHistory().filter(i => !(i.word.toLowerCase() === word.toLowerCase() && i.langCode === langCode));
    list.unshift({ word, langCode });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
  }

  function buildView() {
    const dailyPage = document.getElementById('dailyWord');
    const container = dailyPage ? dailyPage.parentElement : (document.querySelector('main') || document.body);
    const section = document.createElement('section');
    section.id = 'dictionary';
    section.className = 'page';

    let currentLang = 'es';
    let suggestTimer = null;
    let suggestIndex = -1;
    let currentSuggestions = [];

    section.innerHTML = `
      <div class="pd-banner">
        <div class="pd-banner-top">
          <div>
            <div class="pd-eyebrow">7 języków · Pełna baza słów</div>
            <h1>Słownik Palabra</h1>
            <p>Sprawdź dokładne znaczenia, przykłady w zdaniach, wymowę i zapisuj słówka prosto do fiszek.</p>
          </div>
          <button id="pd-random" class="pd-random-btn">${ICONS.shuffle} Losuj słowo</button>
        </div>

        <div class="pd-langs" id="pd-langs">
          ${LANGS.map(l => `<button class="pd-lang-pill ${l.code === currentLang ? 'active' : ''}" data-code="${l.code}">${l.flag}<span>${l.name}</span></button>`).join('')}
        </div>

        <div class="pd-search-box">
          <div class="pd-search-wrap">
            <span class="pd-search-icon">${ICONS.search}</span>
            <input id="pd-input" class="pd-input" type="text" autocomplete="off" placeholder="Zacznij pisać słowo (np. des, aprovechar, Fernweh)..." />
            <button id="pd-go" class="pd-btn">Szukaj</button>
          </div>
          <div id="pd-suggest" class="pd-suggest"></div>
        </div>

        <div id="pd-history-row" class="pd-history-row" style="display:none;">
          <div id="pd-history" class="pd-history"></div>
          <button id="pd-clear-hist" class="pd-clear-hist">Wyczyść historię</button>
        </div>
      </div>

      <div id="pd-result"></div>
    `;

    if (dailyPage) dailyPage.insertAdjacentElement('afterend', section);
    else container.appendChild(section);

    const input = section.querySelector('#pd-input');
    const suggestBox = section.querySelector('#pd-suggest');
    const resultBox = section.querySelector('#pd-result');
    const historyRow = section.querySelector('#pd-history-row');
    const historyBox = section.querySelector('#pd-history');



    const WORD_POOLS = {
      en: [
        'morning','weather','journey','kitchen','friend','family','advice','ticket','bridge','habit',
        'schedule','recipe','excited','borrow','cancel','luggage','neighbor','quiet','refund','explain',
        'remember','forget','improve','decide','choose','prepare','invite','arrive','leave','return',
        'search','find','share','help','listen','answer','question','reason','mistake','problem',
        'solution','chance','choice','change','place','street','market','coffee','dinner','breakfast',
        'weekend','holiday','office','meeting','message','letter','picture','movie','music','hobby',
        'health','sleep','energy','smile','laugh','worry','trust','respect','polite','honest',
        'simple','useful','common','modern','local','cheap','clean','fresh','bright','warm'
      ],
      es: [
        'mañana','tiempo','viaje','cocina','amigo','familia','consejo','billete','puente','hábito',
        'horario','receta','feliz','prestar','cancelar','maleta','vecino','tranquilo','cambio','explicar',
        'recordar','olvidar','mejorar','decidir','elegir','preparar','invitar','llegar','salir','volver',
        'buscar','encontrar','compartir','ayudar','escuchar','responder','pregunta','motivo','error','problema',
        'solución','suerte','opción','lugar','calle','mercado','café','cena','desayuno','comida',
        'semana','fiesta','oficina','reunión','mensaje','carta','foto','película','música','deporte',
        'salud','sueño','fuerza','sonrisa','reír','confiar','respeto','amable','claro','fácil',
        'útil','nuevo','joven','barato','limpio','fresco','caliente','frío','rápido','lento'
      ],
      de: [
        'Morgen','Wetter','Reise','Küche','Freund','Familie','Rat','Ticket','Brücke','Alltag',
        'Plan','Rezept','froh','leihen','absagen','Koffer','Nachbar','ruhig','Preis','erklären',
        'merken','vergessen','lernen','wählen','kochen','einladen','kommen','gehen','bleiben','finden',
        'suchen','teilen','helfen','hören','fragen','Antwort','Grund','Fehler','Problem','Lösung',
        'Chance','Ort','Straße','Markt','Kaffee','Essen','Urlaub','Arbeit','Termin','Brief',
        'Bild','Film','Musik','Sport','Hobby','Schlaf','Kraft','Lachen','Mut','Ruhe',
        'nett','ehrlich','einfach','wichtig','neu','jung','billig','sauber','frisch','warm',
        'kalt','schnell','langsam','groß','klein','gut','schön','hell','leise','klar'
      ],
      fr: [
        'matin','temps','voyage','cuisine','ami','famille','conseil','billet','pont','habitude',
        'horaire','recette','content','prêter','annuler','valise','voisin','calme','prix','expliquer',
        'oublier','choisir','préparer','inviter','arriver','partir','revenir','chercher','trouver','partager',
        'aider','écouter','répondre','question','raison','erreur','problème','solution','chance','choix',
        'place','rue','marché','café','dîner','repas','semaine','vacances','bureau','message',
        'lettre','photo','film','musique','sport','santé','sommeil','force','sourire','rire',
        'gentil','simple','utile','nouveau','jeune','propre','frais','chaud','froid','rapide',
        'lent','grand','petit','beau','clair','vrai','libre','prêt','facile','doux'
      ],
      it: [
        'mattina','tempo','viaggio','cucina','amico','famiglia','consiglio','biglietto','ponte','abitudine',
        'orario','ricetta','felice','prestare','valigia','vicino','calmo','prezzo','spiegare','ricordare',
        'scegliere','invitare','arrivare','partire','tornare','cercare','trovare','aiutare','ascoltare','rispondere',
        'domanda','motivo','errore','problema','soluzione','fortuna','scelta','posto','strada','mercato',
        'caffè','cena','pranzo','colazione','settimana','vacanza','ufficio','messaggio','lettera','foto',
        'film','musica','sport','salute','sonno','forza','sorriso','ridere','gentile','onesto',
        'semplice','utile','nuovo','giovane','pulito','fresco','caldo','freddo','veloce','lento',
        'grande','piccolo','bello','chiaro','vero','libero','pronto','facile','dolce','buono'
      ],
      pt: [
        'manhã','tempo','viagem','cozinha','amigo','família','conselho','bilhete','ponte','hábito',
        'horário','receita','feliz','emprestar','mala','vizinho','calmo','preço','explicar','lembrar',
        'esquecer','melhorar','decidir','escolher','preparar','convidar','chegar','sair','voltar','procurar',
        'encontrar','ajudar','ouvir','responder','pergunta','motivo','erro','problema','solução','sorte',
        'lugar','rua','mercado','café','jantar','almoço','semana','férias','trabalho','mensagem',
        'carta','foto','filme','música','esporte','saúde','sono','força','sorriso','rir',
        'gentil','simples','útil','novo','jovem','barato','limpo','fresco','quente','frio',
        'rápido','lento','grande','pequeno','bonito','claro','livre','pronto','fácil','bom'
      ],
      pl: [
        'poranek','pogoda','podróż','kuchnia','przyjaciel','rodzina','porada','bilet','most','nawyk',
        'plan','przepis','spokój','pożyczyć','odwołać','walizka','sąsiad','cichy','zwrot','wyjaśnić',
        'pamiętać','zapomnieć','poprawić','wybrać','zaprosić','przyjść','wrócić','szukać','znaleźć','pomóc',
        'słuchać','pytanie','odpowiedź','powód','błąd','problem','szansa','wybór','miejsce','ulica',
        'sklep','kawa','obiad','kolacja','śniadanie','weekend','wakacje','praca','spotkanie','wiadomość',
        'list','zdjęcie','film','muzyka','sport','zdrowie','sen','energia','uśmiech','śmiech',
        'miły','szczery','prosty','ważny','nowy','młody','tani','czysty','świeży','ciepły',
        'zimny','szybki','wolny','duży','mały','dobry','ładny','jasny','łatwy','bliski'
      ]
    };

    function renderDiscover() {
      const langName = LANGS.find(l => l.code === currentLang)?.name || '';
      const pool = WORD_POOLS[currentLang] || WORD_POOLS.en;
      const items = [...pool].sort(() => Math.random() - 0.5).slice(0, 6).map(w => ({
        word: w,
        hint: 'Kliknij, aby zobaczyć tłumaczenie, znaczenia i przykłady',
        tag: currentLang.toUpperCase()
      }));
      resultBox.innerHTML = `
        <div class="pd-discover-head">
          <h2>Odkryj nowe słowa · ${langName}</h2>
          <span>Codzienne słówka · losowane przy każdym odświeżeniu</span>
        </div>
        <div class="pd-discover-grid">
          ${items.map(it => `
            <button class="pd-discover-card" data-word="${it.word}">
              <div class="pd-dc-top">
                <span class="pd-dc-tag">${it.tag}</span>
                <span class="pd-dc-arrow">${ICONS.arrow}</span>
              </div>
              <div class="pd-dc-word">${it.word}</div>
              <div class="pd-dc-hint">${it.hint}</div>
            </button>
          `).join('')}
        </div>
      `;
      resultBox.querySelectorAll('.pd-discover-card').forEach(card => {
        card.addEventListener('click', () => {
          input.value = card.dataset.word;
          runSearch();
        });
      });
    }

    function closeSuggest() {
      suggestBox.classList.remove('open');
      suggestBox.innerHTML = '';
      currentSuggestions = [];
      suggestIndex = -1;
    }

    function renderSuggest(items) {
      currentSuggestions = items;
      suggestIndex = -1;
      if (!items.length) { closeSuggest(); return; }
      suggestBox.innerHTML = items.map((w, i) =>
        `<button class="pd-suggest-item" data-idx="${i}">${ICONS.search} <span>${w}</span></button>`
      ).join('');
      suggestBox.classList.add('open');
      suggestBox.querySelectorAll('.pd-suggest-item').forEach(btn => {
        btn.addEventListener('mousedown', e => {
          e.preventDefault();
          input.value = items[Number(btn.dataset.idx)];
          closeSuggest();
          runSearch();
        });
      });
    }

    input.addEventListener('input', () => {
      clearTimeout(suggestTimer);
      const q = input.value.trim();
      if (!q) { closeSuggest(); renderDiscover(); return; }
      if (q.length < 2) { closeSuggest(); return; }
      suggestTimer = setTimeout(async () => {
        const list = await fetchAutocomplete(q, currentLang);
        if (input.value.trim() === q) renderSuggest(list);
      }, 180);
    });

    input.addEventListener('blur', () => setTimeout(closeSuggest, 150));

    input.addEventListener('keydown', e => {
      if (suggestBox.classList.contains('open') && currentSuggestions.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          suggestIndex = (suggestIndex + 1) % currentSuggestions.length;
          suggestBox.querySelectorAll('.pd-suggest-item').forEach((el, i) => el.classList.toggle('selected', i === suggestIndex));
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          suggestIndex = (suggestIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
          suggestBox.querySelectorAll('.pd-suggest-item').forEach((el, i) => el.classList.toggle('selected', i === suggestIndex));
          return;
        }
        if (e.key === 'Escape') { closeSuggest(); return; }
        if (e.key === 'Enter' && suggestIndex >= 0) {
          e.preventDefault();
          input.value = currentSuggestions[suggestIndex];
          closeSuggest();
          runSearch();
          return;
        }
      }
      if (e.key === 'Enter') { closeSuggest(); runSearch(); }
    });

    section.querySelectorAll('.pd-lang-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        currentLang = pill.dataset.code;
        section.querySelectorAll('.pd-lang-pill').forEach(p => p.classList.toggle('active', p === pill));
        closeSuggest();
        if (input.value.trim()) runSearch();
        else renderDiscover();
      });
    });

    section.querySelector('#pd-random').addEventListener('click', () => {
      const pool = (WORD_POOLS[currentLang] || WORD_POOLS.en).filter(w => w !== input.value);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      input.value = pick;
      runSearch();
    });

    section.querySelector('#pd-clear-hist').addEventListener('click', () => {
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
    });

    function renderHistory() {
      const items = getHistory();
      historyRow.style.display = items.length ? 'flex' : 'none';
      historyBox.innerHTML = items.map(i =>
        `<button class="pd-chip" data-w="${i.word}" data-l="${i.langCode}">${i.word} · ${i.langCode.toUpperCase()}</button>`
      ).join('');
      historyBox.querySelectorAll('.pd-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          currentLang = btn.dataset.l;
          section.querySelectorAll('.pd-lang-pill').forEach(p => p.classList.toggle('active', p.dataset.code === currentLang));
          input.value = btn.dataset.w;
          runSearch();
        });
      });
    }

    async function runSearch() {
      const word = input.value.trim();
      if (!word) { renderDiscover(); return; }
      closeSuggest();
      resultBox.innerHTML = `<div class="pd-card pd-loading">Sprawdzam słowo <strong>${word}</strong>...</div>`;
      const data = await fetchWordData(word, currentLang);

      if (data.notFound) {
        const langName = (LANGS.find(l => l.code === currentLang)?.name || currentLang).toLowerCase();
        resultBox.innerHTML = `
          <div class="pd-card">
            <div class="pd-notfound">
              <div class="pd-notfound-icon">${ICONS.alert}</div>
              <div>
                <div style="font-weight:700;font-size:1.05rem;margin-bottom:4px;">Nie znaleziono słowa „${data.word}”</div>
                <div style="opacity:.72;font-size:0.92rem;">To hasło nie istnieje w słowniku (język: ${langName}). Sprawdź pisownię albo wybierz podpowiedź poniżej.</div>
                ${data.suggestions.length ? `
                  <div style="margin-top:14px;font-size:0.86rem;font-weight:600;opacity:.8;">Czy chodziło Ci o:</div>
                  <div class="pd-syns" style="margin-top:8px;">
                    ${data.suggestions.map(s => `<button class="pd-syn-chip" data-syn="${s}">${s}</button>`).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        `;
        resultBox.querySelectorAll('.pd-syn-chip').forEach(ch => {
          ch.addEventListener('click', () => { input.value = ch.dataset.syn; runSearch(); });
        });
        return;
      }

      pushHistory(word, currentLang);
      renderHistory();

      const sets = getSets();
      const setsBar = sets.length
        ? `<select id="pd-set-select" class="pd-select">
             ${sets.map(s => `<option value="${s.id}">${s.name || s.title || 'Zestaw'}</option>`).join('')}
           </select>
           <button id="pd-add-card" class="pd-btn">${ICONS.plus} Dodaj do fiszek</button>`
        : `<span style="opacity:.65;font-size:0.86rem;">Utwórz zestaw w „Moje zestawy”, aby zapisywać tu fiszki.</span>`;

      const meaningsHtml = data.meanings.length
        ? `<div class="pd-grid">${data.meanings.map(m => `
            <div class="pd-card">
              <div class="pd-card-title">${m.partOfSpeech}</div>
              <ol class="pd-def-list">
                ${m.definitions.map((d, i) => `
                  <li class="pd-def-item">
                    <span class="pd-def-num">${i + 1}</span>
                    <div style="flex:1;">
                      <div class="pd-def-main">${d.pl || d.orig}</div>
                      ${d.pl && d.pl !== d.orig ? `<div class="pd-def-sub">${d.orig}</div>` : ''}
                      ${d.example ? `
                        <div class="pd-ex-box">
                          <div class="pd-ex-orig">„${d.example}”</div>
                          ${d.examplePl ? `<div class="pd-ex-pl">${d.examplePl}</div>` : ''}
                        </div>
                      ` : ''}
                    </div>
                  </li>
                `).join('')}
              </ol>
              ${m.synonyms.length ? `
                <div class="pd-syns">
                  ${m.synonyms.map(s => `<button class="pd-syn-chip" data-syn="${s}">${s}</button>`).join('')}
                </div>
              ` : ''}
            </div>
          `).join('')}</div>`
        : '';

      resultBox.innerHTML = `
        <div class="pd-hero">
          <div class="pd-hero-top">
            <div>
              <div class="pd-word-row">
                <h2 class="pd-word">${data.word}</h2>
                ${data.phonetic ? `<span class="pd-phonetic">${data.phonetic}</span>` : ''}
              </div>
              ${data.translation ? `<div class="pd-main-trans">${data.translation}</div>` : ''}
              ${data.altTranslations.length ? `
                <div class="pd-alt-trans">
                  ${data.altTranslations.map(t => `<span class="pd-alt-tag">${t}</span>`).join('')}
                </div>
              ` : ''}
            </div>
            <button id="pd-speak" class="pd-icon-btn">${ICONS.volume} Odsłuchaj</button>
          </div>
          <div class="pd-add-bar">${setsBar}</div>
        </div>
        ${meaningsHtml}
      `;

      resultBox.querySelector('#pd-speak')?.addEventListener('click', () => {
        speakWord(data.word, data.langCode, data.audioUrl);
      });
      resultBox.querySelectorAll('.pd-syn-chip').forEach(ch => {
        ch.addEventListener('click', () => { input.value = ch.dataset.syn; runSearch(); });
      });
      const addBtn = resultBox.querySelector('#pd-add-card');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          const sel = resultBox.querySelector('#pd-set-select');
          if (saveToSet(sel.value, data.word, data.translation)) {
            addBtn.innerHTML = `${ICONS.check} Dodano`;
            setTimeout(() => { addBtn.innerHTML = `${ICONS.plus} Dodaj do fiszek`; }, 1800);
          }
        });
      }
    }

    section.querySelector('#pd-go').addEventListener('click', runSearch);
    renderHistory();
    renderDiscover();
    return section;
  }

  function mountNavItem(dictSection) {
    const refItem = document.querySelector('a.nav-link[data-page="dailyWord"]') || document.querySelector('a.nav-link');
    if (!refItem) return;

    const btn = refItem.cloneNode(true);
    btn.classList.remove('active');
    btn.setAttribute('href', '#dictionary');
    btn.setAttribute('data-page', 'dictionary');
    btn.setAttribute('title', 'Słownik');
    const label = btn.querySelector('.nav-label');
    if (label) label.textContent = 'Słownik';
    const svg = btn.querySelector('svg');
    if (svg) svg.innerHTML = ICONS.book;

    refItem.insertAdjacentElement('afterend', btn);

    btn.addEventListener('click', e => {
      e.preventDefault();
      document.querySelectorAll('a.nav-link.active').forEach(el => el.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('section.page').forEach(sec => sec.classList.remove('active'));
      dictSection.classList.add('active');
      const titleEl = document.querySelector('.page-title, #page-title');
      if (titleEl) titleEl.textContent = 'Słownik';
    });

    document.addEventListener('click', e => {
      const other = e.target.closest('a.nav-link');
      if (other && other !== btn) {
        btn.classList.remove('active');
        dictSection.classList.remove('active');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { injectStyles(); mountNavItem(buildView()); });
  } else {
    injectStyles();
    mountNavItem(buildView());
  }
})();
