(() => {
  const STORAGE_KEY = 'linguadesk-study-sets-v2';
  const TTS_LANG_KEY = 'linguadesk-tts-lang';

  const ICON_SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  const ICON_SHARE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
  const ICON_IMPORT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:6px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';

  const getSets = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  };

  const saveSets = (sets) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sets));
  };

  const showToast = (msg) => {
    let t = document.getElementById('palabra-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'palabra-toast';
      t.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:99999;background:#111827;color:#fff;padding:12px 18px;border-radius:12px;font-size:14px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:opacity .25s;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2600);
  };

  // --- 1. UDOSTĘPNIANIE PRZEZ LINK ---
  const encodeSet = (set) => {
    const payload = {
      n: set.name,
      d: set.description || '',
      c: (set.cards || []).map((c) => [c.front, c.back])
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  const decodeSet = (str) => {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json);
  };

  const shareSetById = async (setId) => {
    const set = getSets().find((s) => String(s.id) === String(setId));
    if (!set) return;
    const url = `${location.origin}${location.pathname}?importSet=${encodeSet(set)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link do zestawu skopiowany!');
    } catch {
      prompt('Skopiuj link do zestawu:', url);
    }
  };

  const checkIncomingShare = () => {
    const params = new URLSearchParams(location.search);
    const token = params.get('importSet');
    if (!token) return;
    try {
      const data = decodeSet(token);
      if (!data.n || !Array.isArray(data.c) || !data.c.length) return;
      const ok = confirm(`Dodać udostępniony zestaw „${data.n}” (${data.c.length} fiszek) do Palabry?`);
      params.delete('importSet');
      const cleanUrl = location.pathname + (params.toString() ? '?' + params.toString() : '');
      history.replaceState({}, '', cleanUrl);
      if (!ok) return;
      const sets = getSets();
      sets.unshift({
        id: String(Date.now()),
        name: data.n,
        description: data.d || 'Udostępniony zestaw',
        cards: data.c.map(([front, back]) => ({ front, back, known: false })),
        createdAt: new Date().toISOString(),
        quizHistory: []
      });
      saveSets(sets);
      showToast(`Dodano zestaw „${data.n}”!`);
      setTimeout(() => location.reload(), 600);
    } catch {
      showToast('Nieprawidłowy link do zestawu.');
    }
  };

  // --- 2. WYMOWA SŁÓWEK (TEXT-TO-SPEECH) ---
  const speakWord = (text) => {
    if (!('speechSynthesis' in window)) {
      showToast('Twoja przeglądarka nie obsługuje wymowy.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = localStorage.getItem(TTS_LANG_KEY) || 'es-ES';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  // --- 4. SZYBKI IMPORT Z QUIZLETA / TEKSTU / CSV ---
  const parseLines = (raw) => {
    return raw.split(/\r?\n/).map((line) => {
      const t = line.trim();
      if (!t) return null;
      const sep = t.includes('\t') ? /\t+/ : /\s*(?:—|–|-|=|;|,)\s*/;
      const parts = t.split(sep);
      if (parts.length < 2) return null;
      const front = parts[0].trim();
      const back = parts.slice(1).join(' - ').trim();
      return front && back ? { front, back, known: false } : null;
    }).filter(Boolean);
  };

  const openImportModal = () => {
    if (document.getElementById('palabra-import-modal')) return;
    const overlay = document.createElement('div');
    overlay.id = 'palabra-import-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML = `
      <div style="background:var(--surface,#fff);color:var(--text,#111);width:100%;max-width:520px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.3);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:18px;">Importuj zestaw (Quizlet / CSV / tekst)</h3>
          <button type="button" id="pi-close" style="background:none;border:none;font-size:20px;cursor:pointer;color:inherit;">✕</button>
        </div>
        <input id="pi-name" type="text" placeholder="Nazwa zestawu (np. Hiszpański B1)" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid rgba(128,128,128,.3);margin-bottom:10px;background:transparent;color:inherit;">
        <textarea id="pi-text" rows="7" placeholder="Wklej fiszki z Quizleta lub wpisz po jednej parze w linii:&#10;la casa - dom&#10;el perro&#9;pies&#10;el agua; woda" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid rgba(128,128,128,.3);font-family:inherit;background:transparent;color:inherit;"></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:10px;flex-wrap:wrap;">
          <label style="font-size:13px;cursor:pointer;opacity:.85;">
            Wczytaj plik .txt/.csv <input id="pi-file" type="file" accept=".txt,.csv" style="display:none;">
          </label>
          <span id="pi-count" style="font-size:13px;font-weight:600;">Wykryto: 0 fiszek</span>
        </div>
        <button type="button" id="pi-save" class="primary-button" style="width:100%;margin-top:14px;padding:11px;border-radius:10px;cursor:pointer;">Importuj zestaw</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const textEl = overlay.querySelector('#pi-text');
    const countEl = overlay.querySelector('#pi-count');
    const updateCount = () => {
      countEl.textContent = `Wykryto: ${parseLines(textEl.value).length} fiszek`;
    };
    textEl.addEventListener('input', updateCount);
    overlay.querySelector('#pi-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        textEl.value = String(reader.result || '');
        const nameInput = overlay.querySelector('#pi-name');
        if (!nameInput.value.trim()) nameInput.value = file.name.replace(/\.(txt|csv)$/i, '');
        updateCount();
      };
      reader.readAsText(file);
    });
    overlay.querySelector('#pi-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    overlay.querySelector('#pi-save').addEventListener('click', () => {
      const name = overlay.querySelector('#pi-name').value.trim();
      const cards = parseLines(textEl.value);
      if (!name) return showToast('Wpisz nazwę zestawu.');
      if (cards.length < 2) return showToast('Dodaj przynajmniej 2 poprawne pary słówek.');
      const sets = getSets();
      sets.unshift({
        id: String(Date.now()),
        name,
        description: 'Zaimportowany zestaw',
        cards,
        createdAt: new Date().toISOString(),
        quizHistory: []
      });
      saveSets(sets);
      overlay.remove();
      showToast(`Zaimportowano ${cards.length} fiszek!`);
      setTimeout(() => location.reload(), 500);
    });
  };

  // --- PODPIĘCIE PRZYCISKÓW DO INTERFEJSU PALABRY ---
  const enhanceUI = () => {
    const app = document.getElementById('ld-sets-app');
    if (!app) return;

    const header = app.querySelector('.ld-sets-header');
    if (header && !header.querySelector('#palabra-import-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'palabra-import-btn';
      btn.className = 'secondary-button';
      btn.innerHTML = `${ICON_IMPORT}Importuj`;
      btn.style.marginLeft = '8px';
      btn.addEventListener('click', openImportModal);
      header.appendChild(btn);
    }

    app.querySelectorAll('.ld-set-card').forEach((card) => {
      const top = card.querySelector('.ld-set-card-top');
      const openBtn = card.querySelector('[data-open-set]');
      if (!top || !openBtn || top.querySelector('.palabra-share-btn')) return;
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'palabra-share-btn';
      shareBtn.title = 'Udostępnij zestaw linkiem';
      shareBtn.innerHTML = ICON_SHARE;
      shareBtn.style.cssText = 'background:none;border:none;cursor:pointer;padding:4px 6px;margin-left:auto;margin-right:4px;opacity:.75;color:inherit;display:inline-flex;align-items:center;';
      shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        shareSetById(openBtn.dataset.openSet);
      });
      const delBtn = top.querySelector('.ld-set-delete');
      if (delBtn) top.insertBefore(shareBtn, delBtn);
      else top.appendChild(shareBtn);
    });

    const frontFace = app.querySelector('.ld-flashcard-front');
    if (frontFace && !frontFace.querySelector('.palabra-tts-btn')) {
      const wordEl = frontFace.querySelector('strong');
      if (wordEl) {
        const ttsBtn = document.createElement('button');
        ttsBtn.type = 'button';
        ttsBtn.className = 'palabra-tts-btn';
        ttsBtn.title = 'Posłuchaj wymowy';
        ttsBtn.innerHTML = ICON_SPEAKER;
        ttsBtn.style.cssText = 'margin-top:10px;background:rgba(128,128,128,.15);border:none;border-radius:999px;padding:7px 13px;cursor:pointer;color:inherit;display:inline-flex;align-items:center;justify-content:center;';
        ttsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          speakWord(wordEl.textContent.trim());
        });
        frontFace.appendChild(ttsBtn);
      }
    }

    const counter = app.querySelector('.ld-flashcard-counter');
    if (counter && !counter.querySelector('#palabra-tts-lang')) {
      const sel = document.createElement('select');
      sel.id = 'palabra-tts-lang';
      sel.title = 'Język wymowy';
      sel.style.cssText = 'margin-left:10px;padding:3px 6px;border-radius:8px;font-size:12px;border:1px solid rgba(128,128,128,.3);background:transparent;color:inherit;';
      sel.innerHTML = `
        <option value="es-ES">ES</option>
        <option value="en-US">EN</option>
        <option value="de-DE">DE</option>
        <option value="fr-FR">FR</option>
        <option value="it-IT">IT</option>
      `;
      sel.value = localStorage.getItem(TTS_LANG_KEY) || 'es-ES';
      sel.addEventListener('change', () => localStorage.setItem(TTS_LANG_KEY, sel.value));
      counter.appendChild(sel);
    }

    app.querySelectorAll('.ld-set-term-row').forEach((row) => {
      if (row.querySelector('.palabra-row-tts')) return;
      const wordEl = row.querySelector('strong');
      if (!wordEl) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palabra-row-tts';
      btn.title = 'Posłuchaj wymowy';
      btn.innerHTML = ICON_SPEAKER;
      btn.style.cssText = 'background:none;border:none;cursor:pointer;padding:4px 6px;margin-right:6px;color:inherit;opacity:.75;display:inline-flex;align-items:center;';
      btn.addEventListener('click', () => speakWord(wordEl.textContent.trim()));
      const status = row.querySelector('.ld-set-term-status');
      if (status) row.insertBefore(btn, status);
      else row.appendChild(btn);
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    checkIncomingShare();
    enhanceUI();
    const observer = new MutationObserver(() => enhanceUI());
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();