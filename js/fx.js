/* fx.js — 全ページ共通の演出（依存ライブラリなし） */
(function () {
  'use strict';
  window.__fx = 1;
  var d = document, root = d.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  var isHome = !!$('[data-home]');

  /* ===== カバー（初回ローダー／遷移幕） ===== */
  var cover = $('#fx-cover');
  function openCover() {
    root.classList.add('is-ready');
    if (!cover) return;
    cover.classList.add('is-open');
    setTimeout(function () { cover.classList.add('is-done'); }, 1050);
  }
  var seen = false;
  try { seen = !!sessionStorage.getItem('fx-seen'); } catch (e) {}
  var intro = cover && cover.hasAttribute('data-intro') && !seen && !reduce;

  if (reduce || !cover) {
    openCover();
  } else if (intro) {
    var num = $('.fx-cover-count', cover), bar = $('.fx-cover-bar i', cover);
    var t0 = performance.now(), loaded = d.readyState === 'complete';
    addEventListener('load', function () { loaded = true; });
    setTimeout(function () { loaded = true; }, 4500);
    (function tick(now) {
      var p = clamp((now - t0) / 1900, 0, 1);
      var shown = loaded ? p : Math.min(p, .9);
      num.textContent = ('00' + Math.round(shown * 100)).slice(-3) + ' %';
      bar.style.transform = 'scaleX(' + shown + ')';
      if (shown >= 1) {
        try { sessionStorage.setItem('fx-seen', '1'); } catch (e) {}
        setTimeout(openCover, 260);
        return;
      }
      requestAnimationFrame(tick);
    })(t0);
  } else {
    cover.classList.add('is-quick');
    setTimeout(openCover, 160);
  }

  // 戻る操作（bfcache）で幕が残らないように
  addEventListener('pageshow', function (e) {
    if (e.persisted && cover) {
      cover.className = 'fx-cover is-quick is-open is-done';
      root.classList.add('is-ready');
    }
  });

  // 内部リンクは幕を閉じてから遷移
  d.addEventListener('click', function (e) {
    if (!cover || reduce) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (!/^(https?|file):$/.test(u.protocol) || u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    cover.className = 'fx-cover is-quick is-leaving';
    setTimeout(function () { location.href = u.href; }, 580);
  });

  $$('.mobile-menu a').forEach(function (a, i) { a.style.setProperty('--i', i); });

  /* ===== 文字分割（見出し） ===== */
  function splitChars(el) {
    if (el.__split) return; el.__split = 1;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ''));
    var c = 0;
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var f = d.createDocumentFragment();
          ch.textContent.split('').forEach(function (s) {
            if (/\s/.test(s)) { f.appendChild(d.createTextNode(s)); return; }
            var sp = d.createElement('span');
            sp.className = 'fx-ch'; sp.setAttribute('aria-hidden', 'true');
            sp.style.setProperty('--c', c++); sp.textContent = s; f.appendChild(sp);
          });
          n.replaceChild(f, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') { walk(ch); }
      });
    })(el);
  }
  $$('.page-hero h1:not([data-nosplit]), [data-split]').forEach(splitChars);

  // サブページ：見出し背後の透かし文字
  var ph = $('.page-hero');
  if (ph) {
    var eb = $('.page-hero-eyebrow', ph);
    ph.setAttribute('data-wm', eb ? eb.textContent.trim() : '');
  }

  /* ===== 自動リビール（サブページ） ===== */
  if (!isHome) {
    $$('section:not(.page-hero) .container > *, section:not(.page-hero) [class*="grid"] > *').forEach(function (el, i) {
      if (el.classList.contains('fade-up') || el.closest('.fade-up') || el.classList.contains('fx-r')) return;
      if (/^(SCRIPT|STYLE)$/.test(el.tagName)) return;
      el.classList.add('fx-r');
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', (idx % 4) * 90 + 'ms');
    });
  }
  // 手動で書いた data-fx 要素にも .fx-r を付ける
  $$('[data-fx]').forEach(function (el) { el.classList.add('fx-r'); });

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    });
  }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
  $$('.fx-r').forEach(function (el) { io.observe(el); });
  // clip-path で面積ゼロの要素は交差判定されないため、親を観測する
  var cio2 = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (en.isIntersecting) {
        $$('.fx-clip', en.target).forEach(function (c) { c.classList.add('is-in'); });
        cio2.unobserve(en.target);
      }
    });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  $$('.fx-clip').forEach(function (el) { if (!el.parentNode.__o) { el.parentNode.__o = 1; cio2.observe(el.parentNode); } });

  /* ===== 数字カウントアップ ===== */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, target = parseInt(el.dataset.target, 10), t0 = performance.now(), dur = 1800;
      (function step(now) {
        var p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(target * e).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      })(t0);
      cio.unobserve(el);
    });
  }, { threshold: .5 });
  $$('.count[data-target]').forEach(function (el) { cio.observe(el); });

  /* ===== スクロールで点灯する文章 ===== */
  var words = $$('.fx-words');
  words.forEach(function (el) {
    var txt = el.textContent.trim(); el.setAttribute('aria-label', txt); el.textContent = '';
    txt.split('').forEach(function (ch) {
      var s = d.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; el.appendChild(s);
    });
    el.__w = $$('.w', el);
  });

  /* ===== 横スクロール型のセクション ===== */
  var hs = $('.hs'), hsTrack = hs && $('.hs-track', hs), hsBar = hs && $('.hs-bar i', hs), hsDist = 0;
  function hsLayout() {
    if (!hs) return;
    if (innerWidth <= 900) { hs.style.height = ''; hsTrack.style.transform = ''; return; }
    hsDist = hsTrack.scrollWidth - innerWidth;
    hs.style.height = (hsDist + innerHeight) + 'px';
  }

  /* ===== マウスで動く図形・マグネットボタン・カーソル ===== */
  var mx = 0, my = 0, tx = 0, ty = 0;
  var mouseEls = $$('[data-mouse]');
  if (fine && !reduce) {
    var ring = d.createElement('div'); ring.className = 'fx-cursor'; d.body.appendChild(ring);
    var rx = 0, ry = 0, cx = 0, cy = 0;
    addEventListener('mousemove', function (e) {
      cx = e.clientX; cy = e.clientY; ring.classList.add('is-on');
      mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5);
    }, { passive: true });
    d.addEventListener('mouseover', function (e) {
      ring.classList.toggle('is-hover', !!(e.target.closest && e.target.closest('a, button, .btn, [data-cursor]')));
    });
    d.addEventListener('mouseleave', function () { ring.classList.remove('is-on'); });
    (function loop() {
      rx += (cx - rx) * .16; ry += (cy - ry) * .16;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      tx += (mx - tx) * .06; ty += (my - ty) * .06;
      mouseEls.forEach(function (el) {
        var k = parseFloat(el.dataset.mouse) || 20;
        el.style.translate = (tx * k) + 'px ' + (ty * k) + 'px';
      });
      requestAnimationFrame(loop);
    })();
    $$('.btn').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .22) + 'px');
        b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .3) + 'px');
      });
      b.addEventListener('mouseleave', function () { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* ===== スクロール連動（パララックス・進捗・ヘッダー・文字点灯・走るトラック） ===== */
  var prog = $('.fx-progress'), header = $('#site-header'), lastY = scrollY, ticking = false;
  var pars = $$('[data-parallax]'), trucks = $$('[data-truck]');

  function frame() {
    ticking = false;
    var y = scrollY, vh = innerHeight, doc = root.scrollHeight - vh;
    if (prog) prog.style.transform = 'scaleX(' + (doc > 0 ? y / doc : 0) + ')';

    if (header) {
      var menuOpen = $('#mobile-menu.open');
      if (y > 320 && y > lastY + 4 && !menuOpen) header.classList.add('is-hide');
      else if (y < lastY - 4 || y < 320) header.classList.remove('is-hide');
    }
    lastY = y;

    pars.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var k = parseFloat(el.dataset.parallax) || .1;
      el.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * -k).toFixed(1) + 'px,0)';
    });

    if (ph) ph.style.setProperty('--wx', (-y * .12).toFixed(1) + 'px');

    words.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = clamp((vh * .82 - r.top) / (r.height + vh * .32), 0, 1), n = el.__w.length, on = Math.floor(p * n * 1.05);
      for (var i = 0; i < n; i++) el.__w[i].classList.toggle('on', i < on);
    });

    if (hs && innerWidth > 900) {
      var hr = hs.getBoundingClientRect();
      var p2 = clamp(-hr.top / (hs.offsetHeight - vh), 0, 1);
      hsTrack.style.transform = 'translate3d(' + (-p2 * hsDist).toFixed(1) + 'px,0,0)';
      if (hsBar) hsBar.style.transform = 'scaleX(' + p2 + ')';
    }

    trucks.forEach(function (road) {
      var r = road.parentNode.getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh + r.height), 0, 1), t = $('.truck', road);
      t.style.transform = 'translate3d(' + (-130 + p * (road.offsetWidth + 130)) + 'px,0,0)';
    });
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { hsLayout(); req(); });
  addEventListener('load', function () { hsLayout(); req(); });
  hsLayout(); frame();
})();
