(() => {
  const REPO = 'palabra-app/palabra-app.github.io';
  const CACHE_KEY = 'palabra-github-commits-v1';

  const fetchUpdates = async () => {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      try { return JSON.parse(cached); } catch {}
    }
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=15`);
    if (!res.ok) return null;
    const data = await res.json();
    const commits = data.map((item) => ({
      sha: item.sha.slice(0, 7),
      message: (item.commit.message || '').split('\n')[0],
      date: item.commit.author?.date || '',
      url: item.html_url
    }));
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(commits));
    return commits;
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const openChangelogModal = (commits) => {
    if (document.getElementById('palabra-changelog-modal')) return;
    const overlay = document.createElement('div');
    overlay.id = 'palabra-changelog-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;';

    const listHtml = commits.map((c, i) => `
      <a href="${c.url}" target="_blank" rel="noopener" style="display:block;text-decoration:none;color:inherit;padding:12px 14px;border-radius:12px;border:1px solid rgba(128,128,128,.2);margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <span style="font-size:12px;font-weight:700;opacity:.75;">${i === 0 ? 'NAJNOWSZY UPDATE' : `#${c.sha}`}</span>
          <span style="font-size:12px;opacity:.65;">${formatDate(c.date)}</span>
        </div>
        <div style="font-size:14px;font-weight:600;line-height:1.4;">${c.message.replace(/</g, '&lt;')}</div>
      </a>
    `).join('');

    overlay.innerHTML = `
      <div style="background:var(--surface,#fff);color:var(--text,#111);width:100%;max-width:480px;max-height:80vh;display:flex;flex-direction:column;border-radius:18px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.3);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:18px;">Co nowego w Palabrze</h3>
            <span style="font-size:12px;opacity:.65;">Aktualizacje na żywo z GitHuba</span>
          </div>
          <button type="button" id="pc-close" style="background:none;border:none;font-size:20px;cursor:pointer;color:inherit;">✕</button>
        </div>
        <div style="overflow-y:auto;padding-right:4px;">${listHtml}</div>
      </div>
    `;

    document.body.appendChild(overlay);
    overlay.querySelector('#pc-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  };

  const findVersionElement = () => {
    const candidates = document.querySelectorAll('footer, footer *, aside *, .sidebar *, span, p, small, div');
    for (const el of candidates) {
      if (el.children.length > 0) continue;
      if (/Palabra\s+v[\d.]+/i.test(el.textContent.trim())) return el;
    }
    return null;
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const el = findVersionElement();
    if (!el) return;
    const commits = await fetchUpdates();
    if (!commits || !commits.length) return;

    const latest = commits[0];
    const shortMsg = latest.message.length > 26 ? latest.message.slice(0, 26) + '…' : latest.message;
    el.textContent = `Palabra · ${shortMsg}`;
    el.title = 'Kliknij, aby zobaczyć historię aktualizacji';
    el.style.cursor = 'pointer';
    el.style.textDecoration = 'underline dotted';
    el.style.textUnderlineOffset = '3px';
    el.addEventListener('click', () => openChangelogModal(commits));
  });
})();