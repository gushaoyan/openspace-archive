(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var state = { data: null, tab: 'chars', q: '' };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function load() {
    fetch('manifest.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (m) { state.data = m; init(m); })
      .catch(function (e) { $('count').textContent = '清单读取失败：' + e.message; });
  }

  function init(m) {
    // stats
    var labels = { chars: '角色立绘', posters: '映像收藏', heads: '头像', expressions: '表情', wallpapers: '手机壁纸' };
    var st = $('stats');
    m.sections.forEach(function (s) {
      var d = el('div', 'stat');
      d.appendChild(el('b', null, String(m.stats[s.key] || s.items.length)));
      d.appendChild(el('span', null, labels[s.key] || s.label));
      st.appendChild(d);
    });
    // tabs
    m.sections.forEach(function (s) {
      var b = el('button', 'tab', s.label + ' ' + (m.stats[s.key] || s.items.length));
      b.dataset.key = s.key;
      b.onclick = function () { state.tab = s.key; render(); };
      $('tabs').appendChild(b);
    });
    $('q').addEventListener('input', function () { state.q = this.value.trim().toLowerCase(); render(); });
    $('lbClose').onclick = closeLb;
    $('lightbox').addEventListener('click', function (e) { if (e.target === this) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
    render();
  }

  function sec(key) {
    return state.data.sections.filter(function (s) { return s.key === key; })[0];
  }

  function labelOf(key, it) {
    if (key === 'chars') return { title: it.name, sub: '角色立绘 · No.' + String(it.no).padStart(2, '0') + (it.part > 1 ? ' · 立绘 ' + it.part : '') };
    if (key === 'posters') return { title: it.title, sub: '映像收藏 · No.' + String(it.no).padStart(3, '0') };
    return { title: it.label, sub: sec(key).label };
  }

  function render() {
    var m = state.data, s = sec(state.tab);
    $$('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.key === state.tab); });
    var q = state.q;
    var items = s.items.filter(function (it) { return !q || (String(it.search || '') + ' ' + labelOf(state.tab, it).title).toLowerCase().indexOf(q) >= 0; });
    $('count').textContent = '显示 ' + items.length + ' / ' + s.items.length + ' 条 · ' + s.label;
    var g = $('grid'); g.innerHTML = '';
    var frag = document.createDocumentFragment();
    items.forEach(function (it) {
      var lb = labelOf(state.tab, it);
      var c = el('button', 'card'); c.type = 'button'; c.title = lb.title;
      var th = el('div', 'thumb' + (state.tab === 'chars' ? '' : ' contain'));
      var img = document.createElement('img'); img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
      img.src = it.thumb || it.file;
      img.onerror = function () { this.src = it.file; };
      th.appendChild(img);
      if (state.tab === 'posters') th.appendChild(el('span', 'badge', 'No.' + String(it.no).padStart(3, '0')));
      c.appendChild(th);
      c.appendChild(el('div', 'cname', lb.title));
      c.appendChild(el('div', 'csub', lb.sub));
      c.onclick = function () { openLb(state.tab, it, lb); };
      frag.appendChild(c);
    });
    g.appendChild(frag);
    $('empty').hidden = items.length !== 0;
  }

  function openLb(key, it, lb) {
    var m = state.data;
    $('lbImg').src = it.preview || it.file;
    $('lbTitle').textContent = lb.title;
    $('lbSub').textContent = lb.sub;
    $('lbDesc').textContent = it.desc || '';
    $('lbDesc').style.display = it.desc ? '' : 'none';
    var dl = $('lbDl'); dl.href = it.file; dl.download = lb.title + '.png';
    var og = $('lbOrig'); if (og) { og.href = it.file; og.style.display = ''; }
    $('lightbox').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLb() {
    $('lightbox').hidden = true;
    $('lbImg').src = '';
    document.body.style.overflow = '';
  }

  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  load();
})();
