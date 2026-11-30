(() => {
  const kind = document.body.dataset.planner;
  if (!['projects', 'schedule'].includes(kind)) return;
  const projects = kind === 'projects';
  const label = projects ? '项目' : '日程';
  const key = 'zaiye-planner-' + kind + '-v1';
  const form = document.querySelector('form');
  const list = document.querySelector('[data-records]');
  const message = document.querySelector('[data-message]');
  const heading = document.querySelector('#form-title');
  const cancel = document.querySelector('[data-cancel]');
  const search = document.querySelector('[data-search]');
  const fileInput = document.querySelector('[data-import-file]');
  const clear = document.querySelector('[data-clear]');
  let records = [], editing = null, filter = 'all', readable = true;
  const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  function normalizeRecord(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.title !== 'string' || !raw.title.trim()) return null;
    const record = {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : crypto.randomUUID(),
      title: raw.title.trim().slice(0, 100),
      date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '',
      notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 1000) : ''
    };
    if (projects) record.status = ['待开始', '进行中', '已完成'].includes(raw.status) ? raw.status : '待开始';
    else {
      record.time = typeof raw.time === 'string' && /^\d{2}:\d{2}$/.test(raw.time) ? raw.time : '';
      record.done = Boolean(raw.done);
    }
    return record;
  }
  function normalizeRows(rows) {
    const unique = new Map();
    rows.forEach(raw => { const row = normalizeRecord(raw); if (row) unique.set(row.id, row); });
    return [...unique.values()];
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(saved)) throw Error();
    records = normalizeRows(saved);
  } catch {
    readable = false;
    message.textContent = '无法读取本地记录。为避免覆盖，请先检查浏览器存储设置或恢复原始数据。';
    document.querySelectorAll('input,select,textarea,button:not([data-portal-theme-toggle])').forEach(node => node.disabled = true);
  }
  function save(next, notice) {
    if (!readable) return false;
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { message.textContent = '保存失败，浏览器可能禁用了存储或空间不足。'; return false; }
    records = next;
    render();
    message.textContent = notice;
    return true;
  }
  function reset() {
    editing = null;
    form.reset();
    heading.textContent = '新增' + label;
    cancel.hidden = true;
  }
  function action(text, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', handler);
    return button;
  }
  function matches(row, value) {
    if (value === 'all') return true;
    if (projects) return row.status === value;
    return value === 'pending' ? !row.done : value === 'done' ? row.done : row.date === today();
  }
  function tag(text, style) {
    const node = document.createElement('span');
    node.className = 'record-tag ' + style;
    node.textContent = text;
    return node;
  }
  function render() {
    document.querySelectorAll('[data-filter]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
      button.querySelector('[data-count]').textContent = records.filter(row => matches(row, button.dataset.filter)).length;
    });
    if (clear) clear.disabled = !readable || !records.some(row => row.done);
    const keyword = search.value.trim().toLocaleLowerCase();
    const sorted = records.filter(row => matches(row, filter) && (row.title + '\n' + row.notes).toLocaleLowerCase().includes(keyword))
      .sort((a, b) => (!projects && Number(a.done) - Number(b.done)) || (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || ''));
    list.replaceChildren();
    if (!sorted.length) {
      const empty = document.createElement('li');
      empty.textContent = records.length ? '没有匹配的' + label + '。' : '还没有' + label + '。';
      list.append(empty);
    }
    for (const record of sorted) {
      const item = document.createElement('li');
      if (!projects && record.done) item.className = 'record-done';
      const title = document.createElement('h3');
      title.textContent = record.title;
      const tags = document.createElement('div');
      tags.className = 'record-tags';
      const done = projects ? record.status === '已完成' : record.done;
      if (projects) tags.append(tag(record.status, record.status === '已完成' ? 'status-done' : record.status === '进行中' ? 'status-active' : 'status-waiting'));
      else if (record.done) tags.append(tag('已完成', 'status-done'));
      if (!projects && record.date === today()) tags.append(tag('今天', 'status-active'));
      if (!done && record.date && record.date < today()) tags.append(tag(projects ? '已逾期' : '已过期', 'status-overdue'));
      const detail = document.createElement('p');
      detail.className = 'record-detail';
      detail.textContent = [record.date && (projects ? '截止 ' : '') + record.date, record.time].filter(Boolean).join(' · ');
      const notes = document.createElement('p');
      notes.textContent = record.notes;
      const actions = document.createElement('div');
      actions.className = 'actions';
      actions.append(action(done ? (projects ? '重开' : '撤回') : '完成', () => {
        save(records.map(row => row.id !== record.id ? row : { ...row, ...(projects ? { status: done ? '待开始' : '已完成' } : { done: !done }) }), '已更新' + label + '状态。');
      }), action('编辑', () => {
        editing = record.id;
        for (const name of ['title', 'date', 'notes', 'status', 'time']) {
          const field = form.elements.namedItem(name);
          if (field) field.value = record[name] || '';
        }
        heading.textContent = '编辑' + label;
        cancel.hidden = false;
        form.elements.namedItem('title').focus();
      }), action('删除', () => {
        if (confirm('删除「' + record.title + '」？') && save(records.filter(row => row.id !== record.id), '已删除' + label + '。') && editing === record.id) reset();
      }));
      item.append(title, tags);
      if (detail.textContent) item.append(detail);
      if (record.notes) item.append(notes);
      item.append(actions);
      list.append(item);
    }
  }
  cancel.addEventListener('click', reset);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const old = records.find(row => row.id === editing);
    const record = normalizeRecord({ ...old, ...Object.fromEntries(new FormData(form)), id: editing || crypto.randomUUID() });
    if (!record) {
      message.textContent = '请输入' + label + '名称。';
      form.elements.namedItem('title').focus();
      return;
    }
    const next = editing ? records.map(row => row.id === editing ? record : row) : [...records, record];
    if (save(next, '已保存' + label + '。')) reset();
  });
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
  search.addEventListener('input', render);
  clear?.addEventListener('click', () => {
    if (records.some(row => row.done) && confirm('清理所有已完成日程？') && save(records.filter(row => !row.done), '已清理已完成日程。') && !records.some(row => row.id === editing)) reset();
  });
  document.querySelector('[data-export]').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ version: 1, kind, exportedAt: new Date().toISOString(), records }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zaiye-${kind}-${today()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.textContent = `已导出 ${records.length} 条记录。`;
  });
  document.querySelector('[data-import]').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data) && (!data || typeof data !== 'object')) throw Error('备份格式无效，请选择 JSON 记录数组或备份文件。');
      if (!Array.isArray(data) && Object.hasOwn(data, 'kind') && data.kind !== kind) throw Error('备份类型与当前页面不匹配，请到对应工作区导入。');
      const rows = Array.isArray(data) ? data : data.records;
      if (!Array.isArray(rows)) throw Error('备份中未找到有效的 records 数组。');
      const incoming = normalizeRows(rows);
      const merged = new Map(records.map(row => [row.id, row]));
      let added = 0, updated = 0;
      incoming.forEach(row => { if (merged.has(row.id)) updated++; else added++; merged.set(row.id, row); });
      const ignored = rows.length - incoming.length;
      if (save([...merged.values()], `已导入 ${incoming.length} 条记录（新增 ${added}，更新 ${updated}）` + (ignored ? `，已跳过 ${ignored} 条无效或重复记录。` : '。'))) reset();
    } catch (error) { message.textContent = error instanceof SyntaxError ? 'JSON 解析失败，请检查备份文件。' : error.message || '无法读取备份文件。'; }
    finally { fileInput.value = ''; }
  });
  window.addEventListener('focus', render);
  render();
})();
