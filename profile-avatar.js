/* profile-avatar.js — Profil, zdjęcie, imię, bio, język i ładny interfejs w Ustawieniach */
(function () {
  const AVATAR_KEY = 'ld_user_avatar';
  const NAME_KEY = 'ld_user_display_name';
  const BIO_KEY = 'ld_user_bio';
  const LANG_KEY = 'ld_user_lang';
  const LEVEL_KEY = 'ld_user_level';
  const AVATAR_SIZE = 256;

  const LANGS = [
    { id: 'es', label: '🇪🇸 Hiszpański' },
    { id: 'en', label: '🇬🇧 Angielski' },
    { id: 'it', label: '🇮🇹 Włoski' },
    { id: 'de', label: '🇩🇪 Niemiecki' },
    { id: 'fr', label: '🇫🇷 Francuski' }
  ];
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  const st = document.createElement('style');
  st.textContent = `
    .ld-has-avatar-img {
      padding: 0 !important;
      overflow: hidden !important;
      position: relative !important;
      background-image: none !important;
    }
    .ld-has-avatar-img > img.ld-avatar-photo {
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      border-radius: 50% !important;
      display: block !important;
      pointer-events: none !important;
    }

    /* === Karta „Twój profil” w Ustawieniach === */
    #ld-avatar-settings-card {
      padding: 24px !important;
      margin-bottom: 20px !important;
    }
    .ld-prof-head {
      display: flex;
      align-items: center;
      gap: 18px;
      flex-wrap: wrap;
      padding-bottom: 20px;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border, rgba(128, 128, 128, 0.16));
    }
    .ld-prof-head .ld-profile-avatar-preview {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 700;
      font-size: 26px;
      flex-shrink: 0;
      box-shadow: 0 0 0 3px var(--accent, #6366f1), 0 8px 20px rgba(99, 102, 241, 0.22);
    }
    .ld-prof-head-info {
      flex: 1 1 200px;
    }
    .ld-prof-head-info h3 {
      margin: 0 0 4px 0;
      font-size: 18px;
    }
    .ld-prof-head-info p {
      margin: 0 0 12px 0;
      font-size: 13px;
      color: var(--muted, #8e8e93);
    }
    .ld-prof-photo-btns {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .ld-prof-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-bottom: 18px;
    }
    @media (max-width: 700px) {
      .ld-prof-grid { grid-template-columns: 1fr; }
    }
    .ld-prof-field label {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted, #8e8e93);
      margin-bottom: 6px;
    }
    .ld-prof-counter {
      font-weight: 600;
      opacity: 0.75;
      font-variant-numeric: tabular-nums;
    }
    .ld-prof-input {
      width: 100%;
      box-sizing: border-box;
      min-height: 44px;
      padding: 0 14px;
      border-radius: 12px;
      border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
      background: var(--surface-secondary, rgba(128, 128, 128, 0.07));
      color: inherit;
      font-size: 14px;
      transition: border-color .15s, box-shadow .15s;
    }
    .ld-prof-input:focus {
      outline: none;
      border-color: var(--accent, #6366f1);
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.18);
    }
    .ld-prof-section-label {
      display: block;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted, #8e8e93);
      margin: 0 0 8px 0;
    }
    .ld-prof-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
    }
    .ld-prof-pill {
      border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
      background: var(--surface-secondary, rgba(128, 128, 128, 0.07));
      color: inherit;
      padding: 8px 14px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all .15s ease;
    }
    .ld-prof-pill:hover {
      border-color: var(--accent, #6366f1);
    }
    .ld-prof-pill.is-active {
      background: var(--accent, #6366f1) !important;
      border-color: var(--accent, #6366f1) !important;
      color: #ffffff !important;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.28);
    }
    .ld-prof-level-pill {
      min-width: 48px;
      text-align: center;
      padding: 8px 12px;
    }
    .ld-prof-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding-top: 14px;
      border-top: 1px solid var(--border, rgba(128, 128, 128, 0.16));
    }
    #ld-avatar-msg {
      font-size: 13px;
      color: var(--accent, #6366f1);
      font-weight: 600;
    }

    /* === Elegancka karta profilu w oknie „Moje konto” === */
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced h2 {
      text-align: center;
      margin-bottom: 14px;
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced .ld-acc-who {
      flex-direction: column;
      text-align: center;
      gap: 8px;
      margin: 4px 0 16px;
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced .ld-acc-av {
      width: 80px !important;
      height: 80px !important;
      font-size: 30px !important;
      box-shadow: 0 0 0 3px var(--accent, #6366f1), 0 10px 24px rgba(0, 0, 0, .18);
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced .ld-acc-who strong {
      font-size: 20px;
      letter-spacing: -0.01em;
    }
    .ld-acc-lang-pill {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--surface-secondary, rgba(128, 128, 128, 0.14));
      color: var(--text, inherit);
      margin: 4px 0 2px;
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced .ld-acc-bio-line {
      display: block;
      font-size: 14px;
      line-height: 1.45;
      color: var(--muted, #8e8e93);
      margin: 4px 0 6px;
      max-width: 340px;
      overflow-wrap: anywhere;
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced [data-acc-status] {
      display: inline-block;
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(99, 102, 241, 0.12);
      color: var(--accent, #6366f1);
      font-weight: 600;
    }
    #ld-acc-overlay .ld-acc-box.ld-profile-enhanced ul.ld-acc-perks {
      display: none !important;
    }
    .ld-profile-stats-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin: 0 0 16px;
    }
    .ld-profile-stat {
      background: var(--surface-secondary, rgba(128, 128, 128, 0.1));
      border-radius: 14px;
      padding: 12px 8px;
      text-align: center;
    }
    .ld-profile-stat strong {
      display: block;
      font-size: 18px;
      line-height: 1.2;
      margin-bottom: 2px;
    }
    .ld-profile-stat span {
      display: block;
      font-size: 11px;
      color: var(--muted, #8e8e93);
      font-weight: 600;
    }
  `;
  document.head.appendChild(st);

  function isLoggedIn() {
    try {
      if (window.LDAccount && window.LDAccount.user) return true;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const val = localStorage.getItem(k);
          if (val && val.includes('access_token')) return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function getProfileStats() {
    let setsCount = 0;
    let wrWins = 0;
    let activeDays = 0;
    try {
      const sets = JSON.parse(localStorage.getItem('linguadesk-study-sets-v2') || '[]');
      if (Array.isArray(sets)) setsCount = sets.length;
    } catch (e) {}
    try {
      wrWins = Number(localStorage.getItem('ld_wr_wins') || 0) || 0;
      const wrStats = JSON.parse(localStorage.getItem('ld_wr_stats') || '{}');
      if (wrStats && Number(wrStats.wins) > wrWins) wrWins = Number(wrStats.wins);
    } catch (e) {}
    try {
      const act = JSON.parse(localStorage.getItem('linguadesk-learning-activity') || '{}');
      activeDays = Object.keys(act).filter((d) => Array.isArray(act[d]) && act[d].length > 0).length;
    } catch (e) {}
    return { setsCount, wrWins, activeDays };
  }

  function resizeImageToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Nie udało się odczytać pliku.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Nieprawidłowy plik graficzny.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = AVATAR_SIZE;
          canvas.height = AVATAR_SIZE;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function styleTruncate(el) {
    el.style.display = 'block';
    el.style.maxWidth = '148px';
    el.style.whiteSpace = 'nowrap';
    el.style.overflow = 'hidden';
    el.style.textOverflow = 'ellipsis';
  }

  function applyProfileTextEverywhere() {
    const logged = isLoggedIn();
    const customName = logged ? (localStorage.getItem(NAME_KEY) || '').trim() : '';
    const customBio = logged ? (localStorage.getItem(BIO_KEY) || '').trim() : '';
    const langCode = localStorage.getItem(LANG_KEY) || 'es';
    const levelCode = localStorage.getItem(LEVEL_KEY) || 'A1';
    const langObj = LANGS.find((l) => l.id === langCode) || LANGS[0];
    const langText = `${langObj.label} · ${levelCode}`;

    // 1. Pasek boczny — skrót z "..."
    const sidebarAvatar = document.querySelector('.sidebar .avatar, aside .avatar');
    const profileBox = sidebarAvatar ? sidebarAvatar.parentElement : null;
    if (profileBox) {
      const textWrap = profileBox.querySelector('div:not(.avatar)');
      if (textWrap) {
        textWrap.style.minWidth = '0';
        textWrap.style.overflow = 'hidden';
      }
      const nameEl = profileBox.querySelector('strong, .profile-name, .user-name');
      if (nameEl) {
        if (!nameEl.dataset.ldOrigName) nameEl.dataset.ldOrigName = nameEl.textContent.trim();
        nameEl.textContent = customName || nameEl.dataset.ldOrigName;
        styleTruncate(nameEl);
      }
      const bioEl = profileBox.querySelector('span, small, p');
      if (bioEl && bioEl !== sidebarAvatar) {
        if (!bioEl.dataset.ldOrigBio) bioEl.dataset.ldOrigBio = bioEl.textContent.trim();
        bioEl.textContent = customBio || bioEl.dataset.ldOrigBio;
        styleTruncate(bioEl);
      }
    }

    // 2. Okno „Moje konto”
    const modalBox = document.querySelector('#ld-acc-overlay .ld-acc-box');
    const modalWho = modalBox ? modalBox.querySelector('.ld-acc-who') : null;
    if (modalBox && modalWho) {
      modalBox.classList.add('ld-profile-enhanced');
      const modalName = modalWho.querySelector('strong');
      if (modalName) {
        if (!modalName.dataset.ldOrigName) modalName.dataset.ldOrigName = modalName.textContent.trim();
        modalName.textContent = customName || modalName.dataset.ldOrigName;
      }

      let langPill = modalWho.querySelector('.ld-acc-lang-pill');
      if (!langPill && modalName) {
        langPill = document.createElement('span');
        langPill.className = 'ld-acc-lang-pill';
        modalName.insertAdjacentElement('afterend', langPill);
      }
      if (langPill) langPill.textContent = langText;

      let bioLine = modalWho.querySelector('.ld-acc-bio-line');
      if (customBio) {
        if (!bioLine && langPill) {
          bioLine = document.createElement('span');
          bioLine.className = 'ld-acc-bio-line';
          langPill.insertAdjacentElement('afterend', bioLine);
        }
        if (bioLine) bioLine.textContent = customBio;
      } else if (bioLine) {
        bioLine.remove();
      }

      if (!modalBox.querySelector('.ld-profile-stats-row')) {
        const stats = getProfileStats();
        const statsRow = document.createElement('div');
        statsRow.className = 'ld-profile-stats-row';
        statsRow.innerHTML = `
          <div class="ld-profile-stat"><strong>${stats.activeDays}</strong><span>Dni nauki</span></div>
          <div class="ld-profile-stat"><strong>${stats.setsCount}</strong><span>Zestawy</span></div>
          <div class="ld-profile-stat"><strong>${stats.wrWins}</strong><span>WordRush</span></div>
        `;
        modalWho.insertAdjacentElement('afterend', statsRow);
      }

      if (!modalBox.querySelector('#ld-acc-edit-profile')) {
        const syncBtn = modalBox.querySelector('#ld-acc-sync');
        if (syncBtn) {
          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.id = 'ld-acc-edit-profile';
          editBtn.className = 'ld-acc-alt';
          editBtn.textContent = 'Edytuj profil';
          editBtn.addEventListener('click', () => {
            const closeBtn = modalBox.querySelector('.ld-acc-close');
            if (closeBtn) closeBtn.click();
            const settingsLink = document.querySelector('.nav-link[data-page="settings"]');
            if (settingsLink) settingsLink.click();
          });
          syncBtn.insertAdjacentElement('afterend', editBtn);
        }
      }
    }
  }

  function applyAvatarEverywhere() {
    const dataUrl = isLoggedIn() ? localStorage.getItem(AVATAR_KEY) : null;
    const targets = document.querySelectorAll(
      '.avatar, .topbar-avatar, .user-avatar, .ld-acc-av, .ld-profile-avatar-preview'
    );
    targets.forEach((el) => {
      if (dataUrl) {
        const existing = el.querySelector('img.ld-avatar-photo');
        if (existing && existing.src === dataUrl && el.classList.contains('ld-has-avatar-img')) {
          return;
        }
        if (!el.dataset.ldOrigHtml && !existing && el.innerHTML.trim()) {
          el.dataset.ldOrigHtml = el.innerHTML;
        }
        el.classList.add('ld-has-avatar-img');
        el.innerHTML = '';
        const img = document.createElement('img');
        img.className = 'ld-avatar-photo';
        img.src = dataUrl;
        img.alt = 'Zdjęcie profilowe';
        el.appendChild(img);
      } else {
        if (el.classList.contains('ld-has-avatar-img')) {
          el.classList.remove('ld-has-avatar-img');
          if (el.dataset.ldOrigHtml) {
            el.innerHTML = el.dataset.ldOrigHtml;
          } else {
            el.innerHTML = 'U';
          }
        }
      }
    });
  }

  function applyAll() {
    applyAvatarEverywhere();
    applyProfileTextEverywhere();
  }

  function renderSettingsCard() {
    const settingsSection = document.getElementById('settings');
    if (!settingsSection) return;

    let card = document.getElementById('ld-avatar-settings-card');
    const loggedIn = isLoggedIn();

    if (!loggedIn) {
      if (card) card.style.display = 'none';
      applyAll();
      return;
    }

    if (!card) {
      const currentLang = localStorage.getItem(LANG_KEY) || 'es';
      const currentLevel = localStorage.getItem(LEVEL_KEY) || 'A1';

      card = document.createElement('div');
      card.id = 'ld-avatar-settings-card';
      card.className = 'surface-card';
      card.innerHTML = `
        <div class="ld-prof-head">
          <div class="ld-profile-avatar-preview">U</div>
          <div class="ld-prof-head-info">
            <h3>Twój profil</h3>
            <p>Zdjęcie, imię, bio i język synchronizują się automatycznie z Twoim kontem.</p>
            <div class="ld-prof-photo-btns">
              <label class="primary-button" style="cursor:pointer;padding:9px 14px;border-radius:10px;font-size:13px;">
                Zmień zdjęcie
                <input id="ld-avatar-file-input" type="file" accept="image/*" style="display:none;">
              </label>
              <button id="ld-avatar-remove-btn" type="button" class="secondary-button" style="padding:9px 14px;border-radius:10px;font-size:13px;cursor:pointer;">
                Usuń
              </button>
            </div>
          </div>
        </div>

        <div class="ld-prof-grid">
          <div class="ld-prof-field">
            <label for="ld-profile-name-input">
              <span>Imię lub nick</span>
              <span id="ld-name-count" class="ld-prof-counter">0/32</span>
            </label>
            <input id="ld-profile-name-input" class="ld-prof-input" type="text" maxlength="32" placeholder="Np. Kuba">
          </div>
          <div class="ld-prof-field">
            <label for="ld-profile-bio-input">
              <span>Krótkie bio</span>
              <span id="ld-bio-count" class="ld-prof-counter">0/60</span>
            </label>
            <input id="ld-profile-bio-input" class="ld-prof-input" type="text" maxlength="60" placeholder="Np. Cel: hiszpański B1">
          </div>
        </div>

        <span class="ld-prof-section-label">Język nauki</span>
        <div id="ld-prof-lang-pills" class="ld-prof-pills">
          ${LANGS.map(
            (l) =>
              `<button type="button" class="ld-prof-pill ${l.id === currentLang ? 'is-active' : ''}" data-lang="${l.id}">${l.label}</button>`
          ).join('')}
        </div>

        <span class="ld-prof-section-label">Aktualny poziom</span>
        <div id="ld-prof-level-pills" class="ld-prof-pills">
          ${LEVELS.map(
            (lv) =>
              `<button type="button" class="ld-prof-pill ld-prof-level-pill ${lv === currentLevel ? 'is-active' : ''}" data-level="${lv}">${lv}</button>`
          ).join('')}
        </div>

        <div class="ld-prof-footer">
          <span id="ld-avatar-msg"></span>
          <button id="ld-profile-save-btn" type="button" class="primary-button" style="padding:10px 20px;border-radius:12px;cursor:pointer;">
            Zapisz profil
          </button>
        </div>
      `;

      const accCard = document.getElementById('ld-acc-settings-card');
      if (accCard) {
        accCard.insertAdjacentElement('afterend', card);
      } else {
        settingsSection.prepend(card);
      }

      const nameInput = card.querySelector('#ld-profile-name-input');
      const bioInput = card.querySelector('#ld-profile-bio-input');
      const nameCount = card.querySelector('#ld-name-count');
      const bioCount = card.querySelector('#ld-bio-count');
      const saveBtn = card.querySelector('#ld-profile-save-btn');
      const fileInput = card.querySelector('#ld-avatar-file-input');
      const removeBtn = card.querySelector('#ld-avatar-remove-btn');
      const msg = card.querySelector('#ld-avatar-msg');

      let selectedLang = currentLang;
      let selectedLevel = currentLevel;

      function updateCounters() {
        nameCount.textContent = `${nameInput.value.length}/32`;
        bioCount.textContent = `${bioInput.value.length}/60`;
      }

      nameInput.value = localStorage.getItem(NAME_KEY) || '';
      bioInput.value = localStorage.getItem(BIO_KEY) || '';
      updateCounters();

      nameInput.addEventListener('input', updateCounters);
      bioInput.addEventListener('input', updateCounters);

      card.querySelectorAll('#ld-prof-lang-pills .ld-prof-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedLang = btn.dataset.lang;
          card.querySelectorAll('#ld-prof-lang-pills .ld-prof-pill').forEach((b) =>
            b.classList.toggle('is-active', b === btn)
          );
        });
      });

      card.querySelectorAll('#ld-prof-level-pills .ld-prof-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedLevel = btn.dataset.level;
          card.querySelectorAll('#ld-prof-level-pills .ld-prof-pill').forEach((b) =>
            b.classList.toggle('is-active', b === btn)
          );
        });
      });

      function saveProfile() {
        const nameVal = nameInput.value.trim();
        const bioVal = bioInput.value.trim();

        if (nameVal) localStorage.setItem(NAME_KEY, nameVal);
        else localStorage.removeItem(NAME_KEY);

        if (bioVal) localStorage.setItem(BIO_KEY, bioVal);
        else localStorage.removeItem(BIO_KEY);

        localStorage.setItem(LANG_KEY, selectedLang);
        localStorage.setItem(LEVEL_KEY, selectedLevel);

        msg.textContent = '✓ Zapisano zmiany w profilu';
        applyAll();
        if (window.LDAccount && typeof window.LDAccount.syncNow === 'function') {
          window.LDAccount.syncNow();
        }
      }

      saveBtn.addEventListener('click', saveProfile);
      [nameInput, bioInput].forEach((inp) => {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveProfile();
          }
        });
      });

      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          msg.textContent = 'Przetwarzanie zdjęcia...';
          const dataUrl = await resizeImageToDataUrl(file);
          localStorage.setItem(AVATAR_KEY, dataUrl);
          applyAll();
          msg.textContent = '✓ Zapisano nowe zdjęcie profilowe';
          if (window.LDAccount && typeof window.LDAccount.syncNow === 'function') {
            window.LDAccount.syncNow();
          }
        } catch (err) {
          msg.textContent = err.message || 'Nie udało się zapisać zdjęcia.';
        }
        fileInput.value = '';
      });

      removeBtn.addEventListener('click', () => {
        localStorage.removeItem(AVATAR_KEY);
        applyAll();
        msg.textContent = 'Usunięto zdjęcie profilowe';
        if (window.LDAccount && typeof window.LDAccount.syncNow === 'function') {
          window.LDAccount.syncNow();
        }
      });
    }

    card.style.display = '';
    applyAll();
  }

  function init() {
    renderSettingsCard();
    applyAll();

    window.addEventListener('storage', () => {
      renderSettingsCard();
      applyAll();
    });

    document.addEventListener('click', () => {
      setTimeout(() => {
        renderSettingsCard();
        applyAll();
      }, 120);
    });

    setInterval(() => {
      if (isLoggedIn()) {
        applyAll();
      }
    }, 600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
