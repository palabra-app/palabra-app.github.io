/* profile-avatar.js — Zmiana zdjęcia profilowego w Ustawieniach (zintegrowane z account.js) */
(function () {
  const STORAGE_KEY = 'ld_user_avatar';
  const AVATAR_SIZE = 256;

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

  function applyAvatarEverywhere() {
    const dataUrl = isLoggedIn() ? localStorage.getItem(STORAGE_KEY) : null;
    const targets = document.querySelectorAll(
      '.avatar, .topbar-avatar, .user-avatar, .ld-acc-av, .ld-profile-avatar-preview'
    );
    targets.forEach((el) => {
      if (dataUrl) {
        if (!el.dataset.ldOrigHtml && el.innerHTML.trim()) {
          el.dataset.ldOrigHtml = el.innerHTML;
        }
        el.style.backgroundImage = `url("${dataUrl}")`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.style.color = 'transparent';
        if (el.innerHTML !== '') el.innerHTML = '';
      } else {
        if (el.style.backgroundImage) {
          el.style.backgroundImage = '';
          el.style.color = '';
          if (el.dataset.ldOrigHtml) {
            el.innerHTML = el.dataset.ldOrigHtml;
          }
        }
      }
    });
  }

  function renderSettingsCard() {
    const settingsSection = document.getElementById('settings');
    if (!settingsSection) return;

    let card = document.getElementById('ld-avatar-settings-card');
    const loggedIn = isLoggedIn();

    if (!loggedIn) {
      if (card) card.style.display = 'none';
      applyAvatarEverywhere();
      return;
    }

    if (!card) {
      card = document.createElement('div');
      card.id = 'ld-avatar-settings-card';
      card.className = 'surface-card';
      card.style.marginBottom = '20px';
      card.style.padding = '20px';
      card.innerHTML = `
        <h3 style="margin:0 0 6px 0;">Zdjęcie profilowe</h3>
        <p class="small-label" style="margin:0 0 14px 0;">
          Zastępuje kółko profilu (globus / inicjał) w pasku bocznym, górnym i oknie konta.
        </p>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          <div class="ld-profile-avatar-preview" style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:22px;flex-shrink:0;">U</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <label class="primary-button" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;">
              Wybierz zdjęcie
              <input id="ld-avatar-file-input" type="file" accept="image/*" style="display:none;">
            </label>
            <button id="ld-avatar-remove-btn" type="button" class="secondary-button" style="padding:10px 16px;border-radius:10px;cursor:pointer;">
              Usuń zdjęcie
            </button>
          </div>
        </div>
        <div id="ld-avatar-msg" class="small-label" style="margin-top:10px;"></div>
      `;

      const accCard = document.getElementById('ld-acc-settings-card');
      if (accCard) {
        accCard.insertAdjacentElement('afterend', card);
      } else {
        settingsSection.prepend(card);
      }

      const input = card.querySelector('#ld-avatar-file-input');
      const removeBtn = card.querySelector('#ld-avatar-remove-btn');
      const msg = card.querySelector('#ld-avatar-msg');

      input.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          msg.textContent = 'Przetwarzanie zdjęcia...';
          const dataUrl = await resizeImageToDataUrl(file);
          localStorage.setItem(STORAGE_KEY, dataUrl);
          applyAvatarEverywhere();
          msg.textContent = 'Zapisano nowe zdjęcie profilowe.';
          if (window.LDAccount && typeof window.LDAccount.syncNow === 'function') {
            window.LDAccount.syncNow();
          }
        } catch (err) {
          msg.textContent = err.message || 'Nie udało się zapisać zdjęcia.';
        }
        input.value = '';
      });

      removeBtn.addEventListener('click', () => {
        localStorage.removeItem(STORAGE_KEY);
        applyAvatarEverywhere();
        msg.textContent = 'Usunięto zdjęcie profilowe.';
        if (window.LDAccount && typeof window.LDAccount.syncNow === 'function') {
          window.LDAccount.syncNow();
        }
      });
    }

    card.style.display = '';
    applyAvatarEverywhere();
  }

  function init() {
    renderSettingsCard();
    applyAvatarEverywhere();

    window.addEventListener('storage', () => {
      renderSettingsCard();
      applyAvatarEverywhere();
    });

    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-page="settings"], [data-action="account"]')) {
        setTimeout(() => {
          renderSettingsCard();
          applyAvatarEverywhere();
        }, 80);
      }
    });

    // Odświeżaj po załadowaniu sesji z account.js (Supabase)
    setTimeout(renderSettingsCard, 600);
    setTimeout(renderSettingsCard, 1800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
