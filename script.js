// Sticker Bomb: motion layer. Content never depends on JS (no-JS = everything visible).
(function () {
  var d = document, de = d.documentElement;
  var y = d.getElementById('yr');
  if (y) y.textContent = String(new Date().getFullYear());
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };

  // ---------- horizontal drop rail: buttons + mouse drag (touch/trackpad scroll natively)
  $$('.rail').forEach(function (rail) {
    var wall = rail.querySelector('.wall');
    if (!wall) return;
    $$('.rail-btn', rail).forEach(function (b) {
      b.addEventListener('click', function () {
        var t = wall.querySelector('.tile');
        var step = t ? t.getBoundingClientRect().width + 34 : 360;
        wall.scrollBy({ left: step * Number(b.getAttribute('data-dir')), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var down = false, sx = 0, sl = 0, moved = false;
    wall.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = wall.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; wall.classList.add('dragging'); }
      if (moved) { wall.scrollLeft = sl - dx; e.preventDefault(); }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      setTimeout(function () { wall.classList.remove('dragging'); }, 0);
    });
    wall.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    wall.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  // pause the clothesline while someone drags/touches it
  $$('.line').forEach(function (l) {
    var tr = l.querySelector('.line-track');
    l.addEventListener('pointerdown', function () { tr.style.animationPlayState = 'paused'; });
    window.addEventListener('pointerup', function () { tr.style.animationPlayState = ''; });
  });

  // tap a sticker to re-slap it
  if (!reduce) $$('.peel').forEach(function (el) {
    el.addEventListener('click', function () {
      el.animate([{ transform: 'scale(1) rotate(0deg)' }, { transform: 'scale(1.08) rotate(-4deg)' }, { transform: 'scale(.97) rotate(2deg)' }, { transform: 'scale(1) rotate(0deg)' }],
        { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    });
  });
  // pause infinite loops (ticker, clothesline) while they are off screen
  if ('IntersectionObserver' in window) {
    var po = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    $$('.ticker, .line').forEach(function (el) { po.observe(el); });
  }
  if (reduce || !('IntersectionObserver' in window)) return;

  // ---------- slap-down reveals
  var SLAP = '.tile, .slap, .sb-slap, .flyer, .hero-slap, .order-slap, .order-slap2, .about-art';
  var SOFT = '.line-copy, .flag-study, .receipt, .about-paper, .board-wrap, .pole, .howto-steps li, .custom-paper, .mystery-badge';
  $$(SLAP + ',' + SOFT).forEach(function (el, i) {
    el.classList.add('rv');
    if (el.matches(SOFT)) el.classList.add('rv--soft');
    var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
    el.style.setProperty('--d', ((sib % 7) * 0.085).toFixed(3) + 's');
    el.style.setProperty('--sr', ((i * 37 % 19) - 9) + 'deg');
  });

  // ---------- stroke-draw reveals on hand-drawn SVG
  $$('.study-art, .crown-doodle, .arm-art, .headline-art').forEach(function (svg) {
    svg.classList.add('draw');
    $$('path', svg).forEach(function (p, k) {
      if (p.getAttribute('fill') !== 'none') return;
      var L; try { L = p.getTotalLength(); } catch (e) { return; }
      if (!L || L < 8) return;
      p.classList.add('dp');
      p.style.strokeDasharray = L + ' ' + L;
      p.style.strokeDashoffset = String(L);
      p.style.transitionDelay = (Math.min(k, 40) * 0.012).toFixed(3) + 's';
    });
  });

  var LINES = '.x, .hero-strike .raw, .spec div, .about-lede u, .tile-foot a';
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add('in');
      if (el.classList.contains('draw')) {
        $$('path.dp', el).forEach(function (p) { p.style.strokeDashoffset = '0'; });
        // strokes draw clean (no live turbulence while animating), then the oil grain settles back on once
        setTimeout(function () { el.classList.add('dry'); }, 1650);
      }
      io.unobserve(el);
    });
  }, { threshold: 0.02, rootMargin: '0px 0px -4% 0px' });
  $$('.rv, .draw, ' + LINES).forEach(function (el) { io.observe(el); });

  // ---------- scroll-linked drift / parallax (small, clamped)
  // Layout is measured once (and on resize/load); the scroll handler only writes 'translate' on
  // pre-promoted layers, so scrolling never forces layout or repaints.
  var items = [];
  function measure() {
    var sy = window.scrollY;
    items = [];
    $$('[data-par]').forEach(function (el) {
      el.style.translate = '';
      var r = el.getBoundingClientRect();
      items.push({ el: el, k: 'par', top: r.top + sy, h: r.height, f: Number(el.getAttribute('data-par')) });
    });
    $$('.drift').forEach(function (el) {
      if (!el.firstElementChild) return;
      var r = el.getBoundingClientRect();
      items.push({ el: el.firstElementChild, k: 'drift', top: r.top + sy, h: r.height, f: Number(el.getAttribute('data-drift')) });
    });
    var ld = d.querySelector('.line-drift');
    if (ld) { ld.style.translate = ''; var r = ld.getBoundingClientRect(); items.push({ el: ld, k: 'line', top: r.top + sy, h: r.height, f: 1 }); }
    frame();
  }
  var ticking = false, vh = window.innerHeight;
  function frame() {
    ticking = false;
    var sy = window.scrollY;
    for (var n = 0; n < items.length; n++) {
      var it = items[n], top = it.top - sy, c, v;
      if (it.k === 'par') {
        c = Math.max(-vh, Math.min(vh, top + it.h / 2 - vh / 2));
        v = '0 ' + (c * it.f).toFixed(1) + 'px';
      } else if (it.k === 'drift') {
        c = Math.max(-vh, Math.min(vh, top - vh / 2));
        v = (c * 0.035 * it.f).toFixed(1) + 'px 0';
      } else {
        c = Math.max(-vh, Math.min(vh, top - vh / 2));
        v = (-(c + vh) * 0.12).toFixed(1) + 'px 0';
      }
      if (it.v !== v) { it.v = v; it.el.style.translate = v; }
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { vh = window.innerHeight; measure(); }, 120); }, { passive: true });
  window.addEventListener('load', measure);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  measure();
})();
