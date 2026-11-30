(() => {
  const themes = ['light', 'dark', 'pink'];
  const names = { light: '浅色', dark: '深色', pink: '胭脂粉' };
  const colors = { light: '#f5f7f6', dark: '#141c1b', pink: '#fcf3f4' };
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const stored = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
  function apply(value) {
    const theme = themes.includes(value) ? value : system.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[theme]);
    document.querySelectorAll('[data-portal-theme-toggle]').forEach(button => {
      button.textContent = '主题 · ' + names[theme];
      const next = themes[(themes.indexOf(theme) + 1) % themes.length];
      button.setAttribute('aria-label', '当前主题：' + names[theme] + '，切换为' + names[next]);
      button.title = button.getAttribute('aria-label');
    });
  }
  document.querySelectorAll('[data-portal-theme-toggle]').forEach(button => button.addEventListener('click', () => {
    const next = themes[(themes.indexOf(document.documentElement.dataset.theme) + 1) % themes.length];
    try { localStorage.setItem('theme', next); } catch { /* Theme remains usable without storage. */ }
    apply(next);
  }));
  function summaries() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    ['projects', 'schedule'].forEach(kind => {
      const badge = document.querySelector(`[data-portal-summary="${kind}"] [data-portal-badge="${kind}"]`);
      if (!badge) return;
      let rows = [];
      try {
        const raw = JSON.parse(localStorage.getItem('zaiye-planner-' + kind + '-v1') || '[]');
        if (Array.isArray(raw)) rows = raw.filter(row => row && typeof row === 'object' && !Array.isArray(row) && typeof row.title === 'string' && row.title.trim());
      } catch { /* Invalid storage has no summary. */ }
      badge.hidden = !rows.length;
      if (kind === 'projects') {
        const pending = rows.filter(row => row.status !== '已完成').length;
        badge.textContent = pending ? `进行中 ${pending} · 共 ${rows.length} 项` : `全部已完成 · ${rows.length} 项`;
      } else {
        const pending = rows.filter(row => !row.done).length;
        const count = rows.filter(row => row.date === today).length;
        badge.textContent = count ? `今日 ${count} · 待办 ${pending}` : `待办 ${pending} 项`;
      }
    });
  }
  window.addEventListener('storage', event => {
    if (event.key === 'theme' || event.key === null) apply(stored());
    summaries();
  });
  const systemChanged = () => { if (!themes.includes(stored())) apply(null); };
  if (system.addEventListener) system.addEventListener('change', systemChanged);
  else system.addListener(systemChanged);
  window.addEventListener('pageshow', () => { apply(stored()); summaries(); });
  window.addEventListener('focus', summaries);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) summaries(); });
  apply(stored());
  summaries();
})();
