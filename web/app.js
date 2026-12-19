(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var state = { data: null, tab: 'chars', q: '', lb: null };
  var zoom = { z: 1, x: 0, y: 0 };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function load() {
    fetch('manifest.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (m) { state.data = m; init(m); })
      .catch(function (e) { $('count').textContent = '清单读取失败：' + e.message; });
  }

  function init(m) {
    var labels = { chars: '角色立绘', posters: '映像收藏', heads: '头像', expressions: '表情', wallpapers: '手机壁纸' };
    var st = $('stats');
    m.sections.forEach(function (s) {
      var d = el('div', 'stat');
      d.appendChild(el('b', null, String(m.stats[s.key] || s.items.length)));
      d.appendChild(el('span', null, labels[s.key] || s.label));
      st.appendChild(d);
    });
    m.sections.forEach(function (s) {
      var b = el('button', 'tab', s.label + ' ' + (m.stats[s.key] || s.items.length));
      b.dataset.key = s.key;
      b.onclick = function () { state.tab = s.key; render(); };
      $('tabs').appendChild(b);
    });
    $('q').addEventListener('input', function () { state.q = this.value.trim().toLowerCase(); render(); });
    $('lbClose').onclick = closeLb;
    $('lightbox').addEventListener('click', function (e) { if (e.target === this) closeLb(); });
    $('zIn').onclick = function () { setZoom(zoom.z * 1.25); };
    $('zOut').onclick = function () { setZoom(zoom.z / 1.25); };
    $('zReset').onclick = function () { setZoom(1); };
    initZoom();
    document.addEventListener('keydown', function (e) {
      if ($('lightbox').hidden) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === '+' || e.key === '=') setZoom(zoom.z * 1.25);
      else if (e.key === '-') setZoom(zoom.z / 1.25);
      else if (e.key === '0') setZoom(1);
    });
    render();
  }

  function sec(key) { return state.data.sections.filter(function (s) { return s.key === key; })[0]; }

  function labelOf(key, it) {
    if (key === 'chars') return { title: it.name, sub: 'No.' + String(it.no).padStart(2, '0') + ' · ' + it.code + ' · ' + it.title };
    if (key === 'posters') return { title: it.title, sub: '映像收藏 · No.' + String(it.no).padStart(3, '0') };
    return { title: it.label, sub: sec(key).label };
  }

  function render() {
    var s = sec(state.tab);
    $$('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.key === state.tab); });
    var q = state.q;
    var items = s.items.filter(function (it) {
      return !q || (String(it.search || '') + ' ' + labelOf(state.tab, it).title).toLowerCase().indexOf(q) >= 0;
    });
    $('count').textContent = '显示 ' + items.length + ' / ' + s.items.length + ' 条 · ' + s.label;
    var g = $('grid'); g.innerHTML = '';
    var frag = document.createDocumentFragment();
    items.forEach(function (it) {
      var lb = labelOf(state.tab, it);
      var first = it.variants ? it.variants[0] : it;
      var c = el('button', 'card'); c.type = 'button'; c.title = lb.title;
      var th = el('div', 'thumb' + (state.tab === 'chars' ? '' : ' contain'));
      var img = document.createElement('img'); img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
      img.src = first.thumb || first.preview || first.file;
      img.onerror = function () { this.onerror = null; this.src = first.preview || first.file; };
      th.appendChild(img);
      if (state.tab === 'posters') th.appendChild(el('span', 'badge', 'No.' + String(it.no).padStart(3, '0')));
      if (state.tab === 'chars' && it.variants && it.variants.length > 1) th.appendChild(el('span', 'badge', it.variants.length + ' 张'));
      c.appendChild(th);
      c.appendChild(el('div', 'cname', lb.title));
      c.appendChild(el('div', 'csub', lb.sub));
      c.onclick = function () { openLb(state.tab, it, lb); };
      frag.appendChild(c);
    });
    g.appendChild(frag);
    $('empty').hidden = items.length !== 0;
  }

  function variantOf(it, i) { return it.variants ? it.variants[i] : it; }

  function showVariant(i) {
    var L = state.lb; if (!L) return;
    var v = variantOf(L.it, i); L.vi = i;
    var title = L.lb.title;
    $('lbImg').src = v.preview || v.file;
    var dl = $('lbDl'); dl.href = v.file; dl.download = title + (L.it.variants ? '_' + (i + 1) : '') + '.png';
    var og = $('lbOrig'); if (og) og.href = v.file;
    if (L.it.variants) {
      $$('#lbVariants .vchip').forEach(function (b, bi) { b.classList.toggle('on', bi === i); });
      $('lbSub').textContent = L.lb.sub + ' · ' + (v.label || ('立绘 ' + (i + 1)));
    } else $('lbSub').textContent = L.lb.sub;
    setZoom(1);
  }

  function openLb(key, it, lb) {
    state.lb = { key: key, it: it, lb: lb, vi: 0 };
    $('lbTitle').textContent = lb.title;
    $('lbSub').textContent = lb.sub;
    $('lbDesc').textContent = it.desc || '';
    $('lbDesc').style.display = it.desc ? '' : 'none';
    var vb = $('lbVariants'); vb.innerHTML = '';
    if (it.variants && it.variants.length > 1) {
      it.variants.forEach(function (v, i) {
        var b = el('button', 'vchip', v.label || ('立绘 ' + (i + 1)));
        b.type = 'button';
        b.onclick = function () { showVariant(i); };
        vb.appendChild(b);
      });
      vb.style.display = '';
    } else vb.style.display = 'none';
    showVariant(0);
    $('lightbox').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLb() {
    $('lightbox').hidden = true;
    $('lbImg').src = '';
    state.lb = null;
    document.body.style.overflow = '';
  }

  /* ---------- zoom / pan ---------- */
  function applyZoom() {
    var img = $('lbImg');
    img.style.transform = 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.z + ')';
    $('zVal').textContent = Math.round(zoom.z * 100) + '%';
  }
  function setZoom(z) {
    zoom.z = Math.max(0.5, Math.min(6, z));
    if (zoom.z <= 1) { zoom.x = 0; zoom.y = 0; }
    applyZoom();
  }
  function initZoom() {
    var stage = $('lbStage');
    var dragging = false, sx = 0, sy = 0, moved = false;
    stage.addEventListener('wheel', function (e) {
      if ($('lightbox').hidden) return;
      e.preventDefault();
      setZoom(zoom.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });
    stage.addEventListener('pointerdown', function (e) {
      if ($('lightbox').hidden || e.button !== 0) return;
      if (e.target.closest && e.target.closest('.lb-zoom')) return;
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      stage.classList.add('grabbing');
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (zoom.z > 1) { zoom.x += dx; zoom.y += dy; }
      sx = e.clientX; sy = e.clientY;
      applyZoom();
    });
    function up() { dragging = false; stage.classList.remove('grabbing'); }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('dblclick', function () { setZoom(zoom.z > 1.05 ? 1 : 2); });
  }

  load();
})();
