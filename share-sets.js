(function () {
  const KEY = 'linguadesk-study-sets-v2';

  function encodeSet(set) {
    const payload = {
      n: set.name || 'Zestaw',
      d: set.description || '',
      c: (set.cards || []).map((x) => [x.front || '', x.back || '']),
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSet(str) {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes));
    if (!p || !Array.isArray(p.c) || p.c.length < 1) return null;
    return {
      id: String(Date.now()),
      name: String(p.n || 'Udostępniony zestaw').slice(0, 70),
      description: String(p.d || 'Zaimportowano z linku').slice(0, 150),
      cards: p.c.map((pair) => ({
        front: String(pair[0] || ''),
        back: String(pair[1] || ''),
        known: false,
      })),
      createdAt: new Date().toISOString(),
      quizHistory: [],
    };
  }

  function showToast(text) {
    let t = document.getElementById('ld-share-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'ld-share-toast';
      t.style.cssText =
        'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:10020;background:#1f2430;color:#fff;padding:11px 18px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 10px 28px rgba(0,0,0,.25);transition:opacity .25s';
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.style.opacity = '1';
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.style.opacity = '0'), 2800);
  }

  function getSets() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  }

  function injectButtons() {
    document.querySelectorAll('#ld-sets-app .ld-set-card').forEach((card) => {
      if (card.querySelector('.ld-set-share')) return;
      const openBtn = card.querySelector('[data-open-set]');
      if (!openBtn) return;
      const setId = openBtn.dataset.openSet;

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'secondary-button ld-set-share';
      shareBtn.textContent = 'Udostępnij link';
      shareBtn.style.cssText = 'width:100%;margin-top:8px;';
      shareBtn.addEventListener('click', async () => {
        const set = getSets().find((s) => String(s.id) === String(setId));
        if (!set) return;
        const url = `${location.origin}${location.pathname}?importSet=${encodeSet(set)}`;
        try {
          await navigator.clipboard.writeText(url);
          showToast('Skopiowano link do zestawu!');
        } catch {
          prompt('Skopiuj link do zestawu:', url);
        }
      });
      card.appendChild(shareBtn);
    });
  }

  function checkIncomingShare() {
    const params = new URLSearchParams(location.search);
    const code = params.get('importSet');
    if (!code) return;
    try {
      const imported = decodeSet(code);
      if (!imported) return;
      const ok = confirm(
        `Dodać udostępniony zestaw „${imported.name}” (${imported.cards.length} fiszek) do Twoich zestawów?`
      );
      history.replaceState(null, '', location.pathname + '#sets');
      if (!ok) return;
      const sets = getSets();
      sets.unshift(imported);
      localStorage.setItem(KEY, JSON.stringify(sets));
      location.reload();
    } catch {
      showToast('Link do zestawu jest nieprawidłowy.');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    checkIncomingShare();
    injectButtons();
    const app = document.getElementById('ld-sets-app');
    if (app) {
      new MutationObserver(injectButtons).observe(app, { childList: true, subtree: true });
    }
  });
})();