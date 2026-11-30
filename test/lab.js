(function () {
  "use strict";
  if (window.ZaiyeLabCleanup) window.ZaiyeLabCleanup();
  var lab = document.querySelector('[data-lab]');
  if (!lab) return;
  var controller = new AbortController(), signal = controller.signal;
  var interval = 0, duration = 25 * 60, remaining = duration, deadline = 0;
  var root = document.documentElement;
  function on(node, name, handler) { node.addEventListener(name, handler, { signal: signal }); }
  function get(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
  var fish = lab.querySelector('[data-fish]'), cursor = lab.querySelector('[data-cursor]');
  function sync() {
    var fishButton = document.querySelector('.fish-toggle');
    fish.checked = get('fish-motion', 'on') !== 'off';
    fish.disabled = !fishButton || fishButton.disabled;
    cursor.checked = get('zaiye-cursor-style', 'random') !== 'off';
    cursor.disabled = !document.querySelector('button[aria-label="鼠标特效"]');
    lab.querySelector('[data-motion-hint]').textContent = fishButton && fishButton.disabled ? '系统已开启减少动态效果，游鱼暂时休息。' : '';
  }
  on(fish, 'change', function () {
    var desired = fish.checked, button = document.querySelector('.fish-toggle');
    if (button && !button.disabled && (button.getAttribute('aria-pressed') === 'true') !== desired) button.click();
    save('fish-motion', desired ? 'on' : 'off'); sync();
  });
  on(cursor, 'change', function () {
    var desired = cursor.checked, button = document.querySelector('button[aria-label="鼠标特效"]');
    if (button && (get('zaiye-cursor-style', 'random') !== 'off') !== desired) button.click();
    save('zaiye-cursor-style', desired ? 'random' : 'off'); sync();
  });
  async function copy(value) {
    var status = lab.querySelector('[data-copy-status]');
    try { await navigator.clipboard.writeText(value); status.textContent = '已复制：' + value; }
    catch (e) { status.textContent = '复制未完成，请手动复制：' + value; }
  }
  function palette() {
    var computed = getComputedStyle(root), container = lab.querySelector('[data-swatches]');
    container.replaceChildren();
    ['--bg', '--surface', '--text', '--accent', '--line'].forEach(function (name) {
      var color = computed.getPropertyValue(name).trim();
      var probe = document.createElement('span'); probe.style.color = color; lab.appendChild(probe);
      var rgb = getComputedStyle(probe).color.match(/[\d.]+/g); probe.remove();
      var hex = rgb && rgb.length >= 3 ? '#' + rgb.slice(0, 3).map(function (n) { return Math.round(Number(n)).toString(16).padStart(2, '0'); }).join('').toUpperCase() : color;
      var button = document.createElement('button'); button.type = 'button'; button.title = '复制 ' + hex;
      var swatch = document.createElement('span'); swatch.className = 'lab-swatch'; swatch.style.background = color;
      var label = document.createElement('small'); label.textContent = name + ' ' + hex;
      button.append(swatch, label); on(button, 'click', function () { copy(hex); }); container.appendChild(button);
    });
    lab.querySelectorAll('[data-theme-choice]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.themeChoice === root.dataset.theme)); });
  }
  lab.querySelectorAll('[data-theme-choice]').forEach(function (button) {
    on(button, 'click', function () { var toggle = document.querySelector('.theme-toggle'); for (var i = 0; toggle && root.dataset.theme !== button.dataset.themeChoice && i < 3; i++) toggle.click(); });
  });
  var observer = new MutationObserver(function () { palette(); sync(); });
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  on(document, 'click', function (event) { if (event.target.closest('.fish-toggle, button[aria-label="鼠标特效"]')) sync(); });
  on(window, 'storage', sync);
  var draft = lab.querySelector('#lab-draft'), summary = '';
  function stats() {
    var text = draft.value, han = (text.match(/\p{Script=Han}/gu) || []).length;
    var words = (text.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) || []).length;
    var paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0;
    var minutes = Math.ceil((han + words) / 350);
    var values = [['总字符数', Array.from(text).length], ['汉字数', han], ['英文词数', words], ['段落数', paragraphs], ['预计阅读', minutes + ' 分钟']];
    var list = lab.querySelector('[data-stats]'); list.replaceChildren();
    values.forEach(function (item) { var cell = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = item[0]; dd.textContent = item[1]; cell.append(dt, dd); list.appendChild(cell); });
    summary = values.map(function (item) { return item.join('：'); }).join('；');
  }
  on(draft, 'input', stats); on(lab.querySelector('[data-clear]'), 'click', function () { draft.value = ''; stats(); draft.focus(); });
  on(lab.querySelector('[data-copy-stats]'), 'click', function () { copy(summary); });
  var start = lab.querySelector('[data-start]'), pause = lab.querySelector('[data-pause]'), status = lab.querySelector('[data-timer-status]');
  function render() { lab.querySelector('[data-time]').textContent = String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0'); start.disabled = !!interval; pause.disabled = !interval; }
  function stop() { clearInterval(interval); interval = 0; }
  function tick() { remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); if (!remaining) { stop(); status.textContent = '这一段时间结束了。伸个懒腰，看看窗外吧。'; } render(); }
  on(start, 'click', function () { if (interval) return; if (!remaining) remaining = duration; deadline = Date.now() + remaining * 1000; interval = setInterval(tick, 250); status.textContent = '慢慢读，时间在这里。'; render(); });
  on(pause, 'click', function () { tick(); stop(); status.textContent = '已暂停，回来后可以接着读。'; render(); });
  function reset() { stop(); remaining = duration; status.textContent = '准备好了，就从这一页开始。'; render(); }
  on(lab.querySelector('[data-reset]'), 'click', reset);
  lab.querySelectorAll('[data-minutes]').forEach(function (button) { on(button, 'click', function () { duration = Number(button.dataset.minutes) * 60; lab.querySelectorAll('[data-minutes]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); }); reset(); }); });
  function cleanup() { stop(); observer.disconnect(); controller.abort(); if (window.ZaiyeLabCleanup === cleanup) delete window.ZaiyeLabCleanup; }
  window.ZaiyeLabCleanup = cleanup;
  on(document, 'site:before-navigate', cleanup); on(window, 'pagehide', cleanup);
  palette(); sync(); stats(); render();
})();
