/* 休闲博彩拆解站 · 交互（无依赖） */
(function () {
  var d = document, root = d.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- 主题：默认深色，记住选择；「自动」跟随系统 ---------- */
  var KEY = 'sct-theme', mode = 'dark', SEGW = 32;
  try { mode = localStorage.getItem(KEY) || 'dark'; } catch (e) {}
  function system() { return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }
  function resolved() { return mode === 'auto' ? system() : mode; }
  function applyTheme() {
    var t = resolved();
    root.setAttribute('data-theme', t);
    applyImages(t);
    var seg = d.querySelector('.seg'), thumb = seg && seg.querySelector('.thumb');
    if (seg) {
      var idx = ['auto', 'light', 'dark'].indexOf(mode); if (idx < 0) idx = 2;
      seg.querySelectorAll('button').forEach(function (b, i) {
        b.setAttribute('aria-checked', i === idx ? 'true' : 'false');
        b.tabIndex = i === idx ? 0 : -1;
      });
      if (thumb) thumb.style.transform = 'translateX(' + idx * SEGW + 'px)';
    }
  }
  function applyImages(t) {
    d.querySelectorAll('img[data-l]').forEach(function (img) {
      var want = t === 'light' ? img.getAttribute('data-l') : img.getAttribute('data-d');
      if (want && img.getAttribute('src') !== want) img.setAttribute('src', want);
    });
  }
  root.setAttribute('data-theme', resolved());
  d.addEventListener('DOMContentLoaded', function () {
    applyTheme();
    var seg = d.querySelector('.seg');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        mode = b.getAttribute('data-mode');
        try { localStorage.setItem(KEY, mode); } catch (err) {}
        applyTheme();
      });
      seg.addEventListener('keydown', function (e) {
        var btns = Array.prototype.slice.call(seg.querySelectorAll('button'));
        var i = btns.indexOf(d.activeElement); if (i < 0) return;
        var j = e.key === 'ArrowRight' ? (i + 1) % btns.length : e.key === 'ArrowLeft' ? (i + btns.length - 1) % btns.length : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : -1;
        if (j < 0) return; e.preventDefault(); btns[j].focus(); btns[j].click();
      });
    }

    /* ---------- 进场 ---------- */
    var els = d.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || reduced) { els.forEach(function (el) { el.classList.add('in'); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
      els.forEach(function (el) { io.observe(el); });
    }

    /* ---------- 数字滚动 ---------- */
    var nums = d.querySelectorAll('[data-n]');
    function setNum(el, p) {
      var raw = el.getAttribute('data-n'), n = parseFloat(raw), dec = (raw.split('.')[1] || '').length;
      var v = n * p, txt = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
      el.textContent = (el.getAttribute('data-pre') || '') + txt;
    }
    if (nums.length) {
      if (reduced) nums.forEach(function (el) { setNum(el, 1); });
      else {
        var nio = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!en.isIntersecting) return; nio.unobserve(en.target);
            var el = en.target, t0 = performance.now(), ease = function (x) { return 1 - Math.pow(1 - x, 4); };
            (function tick(t) { var p = Math.min(1, (t - t0) / 850); setNum(el, ease(p)); if (p < 1) requestAnimationFrame(tick); })(t0);
          });
        }, { threshold: 0.35 });
        nums.forEach(function (el) { setNum(el, 0); nio.observe(el); });
      }
    }

    /* ---------- 10 × 9 矩阵 ---------- */
    var mx = d.getElementById('mxdata'), panel = d.getElementById('mxdetail');
    if (mx && panel) {
      var data = JSON.parse(mx.textContent);
      var cells = Array.prototype.slice.call(d.querySelectorAll('.mx .cell'));
      var SEVN = ['一级', '二级', '三级'];
      function detail(c) {
        return '<div class="mxd-head hd"><img src="' + c.icon + '" width="40" height="40" alt=""><div class="who"><a href="' + c.href + '">' + esc(c.g) + '</a><span>' + esc(c.m) + ' · ' + esc(c.en) + '</span></div><a class="go" href="' + c.href + '">完整拆解 →</a></div>' +
          '<div class="mxd-sev"><span class="sev" data-s="' + c.s + '" role="img" aria-label="烈度' + SEVN[c.s - 1] + '"><i></i><i></i><i></i></span><span class="sev-lv">' + SEVN[c.s - 1] + '</span>' +
          (c.top ? '<span class="tag acc">前三大痛点</span>' : '') + '<span class="ev ev-infer">推演</span></div>' +
          '<div class="mxd-block"><span>现状</span><p>' + esc(c.now) + '</p></div>' +
          '<div class="mxd-block pain"><span>痛点</span><p>' + esc(c.pain) + '</p></div>' +
          '<div class="mxd-block dir"><span>方向</span><p>' + esc(c.dir) + '</p></div>';
      }
      function show(g, m, btn, scroll) {
        var c = data[g + '/' + m]; if (!c) return;
        if (btn) cells.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        panel.innerHTML = detail(c);
        if (scroll && panel.getBoundingClientRect().top < 72) panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
      }
      function pick(btn, scroll) { if (btn) show(btn.getAttribute('data-g'), btn.getAttribute('data-m'), btn, scroll); }
      var mxWrap = d.querySelector('.mx');
      mxWrap.addEventListener('click', function (e) { var b = e.target.closest('.cell'); if (b) pick(b, true); });
      mxWrap.addEventListener('mouseover', function (e) { var b = e.target.closest('.cell'); if (b && window.matchMedia('(hover: hover)').matches) pick(b, false); });
      mxWrap.addEventListener('focusin', function (e) { var b = e.target.closest('.cell'); if (b) pick(b, false); });
      mxWrap.addEventListener('keydown', function (e) {
        var b = e.target.closest('.cell'); if (!b) return;
        var key = e.key, g = b.getAttribute('data-g'), m = b.getAttribute('data-m');
        var order = ['flow', 'hook', 'fogg', 'peak', 'load', 'vr', 'journey', 'oct', 'sdt'];
        var curM = order.indexOf(m), nxt = null;
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          var rowG = Array.prototype.map.call(mxWrap.querySelectorAll('th.row a'), function (a) { return a.getAttribute('href').match(/games\/([^.#]+)\.html/)[1]; });
          var ri = rowG.indexOf(g), ni = ri + (key === 'ArrowDown' ? 1 : -1);
          if (ni >= 0 && ni < rowG.length) nxt = '.cell[data-g="' + rowG[ni] + '"][data-m="' + m + '"]';
        } else if (key === 'ArrowRight' || key === 'ArrowLeft') {
          var nm = curM + (key === 'ArrowRight' ? 1 : -1);
          if (nm >= 0 && nm < order.length) nxt = '.cell[data-g="' + g + '"][data-m="' + order[nm] + '"]';
        }
        if (!nxt) return;
        var t = mxWrap.querySelector(nxt); if (t) { e.preventDefault(); t.focus(); pick(t, false); }
      });
      var initial = d.querySelector('.mx .cell[data-g="jackpotmaster"][data-m="vr"]') || cells[0];
      if (initial) pick(initial, false);

      /* 首屏热力速览：点击任意格，跳到矩阵并自动选中 */
      var heat = d.querySelector('.heat');
      if (heat) heat.addEventListener('click', function (e) {
        var a = e.target.closest('.hcell'); if (!a) return;
        var b = d.querySelector('.mx .cell[data-g="' + a.getAttribute('data-tg') + '"][data-m="' + a.getAttribute('data-tm') + '"]');
        if (b) pick(b, false);
      });
    }

    /* ---------- 选项卡（APG：方向键移动焦点并激活） ---------- */
    d.querySelectorAll('[role="tablist"]').forEach(function (list) {
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
          var p = d.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on;
        });
        if (focus) tab.focus();
      }
      list.addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) select(t, false); });
      list.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(d.activeElement); if (i < 0) return;
        var k = e.key, n = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i + tabs.length - 1) % tabs.length;
        else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
        if (n < 0) return; e.preventDefault(); select(tabs[n], true);
      });
    });

    /* ---------- 灯箱 ---------- */
    var lb = d.querySelector('.lightbox');
    if (lb) {
      var img = lb.querySelector('img'), cap = lb.querySelector('.cap');
      d.addEventListener('click', function (e) {
        var b = e.target.closest('[data-zoom]'); if (!b) return;
        var src = b.querySelector('img'); if (!src) return;
        img.src = src.currentSrc || src.src; cap.textContent = b.getAttribute('data-cap') || '';
        if (lb.showModal) lb.showModal(); else window.open(img.src);
      });
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.x')) lb.close(); });
    }

    /* ---------- 子导航高亮 ---------- */
    var sub = d.querySelector('.subnav');
    if (sub && 'IntersectionObserver' in window) {
      var links = Array.prototype.slice.call(sub.querySelectorAll('a'));
      var sio = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      links.forEach(function (a) { var s = d.getElementById(a.getAttribute('href').slice(1)); if (s) sio.observe(s); });
    }
  });
})();
