(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- footer year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- mobile menu ---------- */
  var menuBtn = $('.menu-btn');
  var nav = $('#site-nav');
  var mobileMQ = window.matchMedia('(max-width: 900px)');

  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    // keep hidden nav out of the tab order on mobile
    if (mobileMQ.matches) { nav.inert = !open; } else { nav.inert = false; }
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });
  var onMQ = function () { setMenu(false); };
  if (mobileMQ.addEventListener) mobileMQ.addEventListener('change', onMQ); else mobileMQ.addListener(onMQ);
  setMenu(false);

  /* ---------- active nav link ---------- */
  var navLinks = $$('.nav-list a');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- work tabs (WAI-ARIA tabs pattern) ---------- */
  var tabs = $$('[role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var n = tabs.length, next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % n];
      else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + n) % n];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[n - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });
  // show the right panel on load (all but the first start hidden in markup)
  var firstSel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
  if (firstSel) selectTab(firstSel, false);

  /* ---------- photography filter ---------- */
  var chips = $$('.chip');
  var photoItems = $$('[data-gallery="photo"] > li');
  var statusEl = $('#filter-status');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      var shown = 0;
      photoItems.forEach(function (li) {
        var show = f === 'all' || li.getAttribute('data-cat') === f;
        li.hidden = !show;
        if (show) shown++;
      });
      if (statusEl) statusEl.textContent = 'Showing ' + shown + ' photo' + (shown === 1 ? '' : 's') + (f === 'all' ? '' : ' in ' + chip.textContent);
    });
  });

  /* ---------- viewer (native <dialog>: focus trap + Esc built in) ---------- */
  var viewer = $('#viewer');
  var stage = $('#viewer-stage');
  var vTitle = $('#viewer-title');
  var vSub = $('#viewer-sub');
  var btnPrev = $('#viewer-prev');
  var btnNext = $('#viewer-next');
  var btnClose = $('#viewer-close');
  var current = { items: [], index: 0, opener: null };

  function clearMedia() {
    $$('img, video', stage).forEach(function (m) {
      if (m.tagName === 'VIDEO') { m.pause(); m.removeAttribute('src'); m.load(); }
      m.remove();
    });
  }

  function render() {
    var btn = current.items[current.index];
    clearMedia();
    var kind = btn.getAttribute('data-viewer');
    var el;
    if (kind === 'video') {
      el = document.createElement('video');
      el.controls = true;
      el.autoplay = true;
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.poster = btn.getAttribute('data-poster') || '';
      el.src = btn.getAttribute('data-full');
      el.setAttribute('aria-label', btn.getAttribute('data-title'));
      el.style.maxHeight = 'calc(100dvh - 11rem)';
      el.style.aspectRatio = '9 / 16';
    } else {
      el = document.createElement('img');
      el.src = btn.getAttribute('data-full');
      el.alt = btn.querySelector('img') ? btn.querySelector('img').alt : btn.getAttribute('data-title');
      el.style.maxHeight = 'calc(100dvh - 11rem)';
    }
    stage.insertBefore(el, btnPrev);
    vTitle.textContent = btn.getAttribute('data-title') || '';
    vSub.textContent = (btn.getAttribute('data-sub') || '') + (current.items.length > 1 ? '  ·  ' + (current.index + 1) + ' / ' + current.items.length : '');
    var multi = current.items.length > 1;
    btnPrev.hidden = !multi;
    btnNext.hidden = !multi;
  }

  function step(d) {
    var n = current.items.length;
    if (n < 2) return;
    current.index = (current.index + d + n) % n;
    render();
  }

  function openViewer(btn) {
    var group = btn.closest('ul');
    current.items = $$('[data-viewer]', group).filter(function (b) { return !b.closest('li').hidden; });
    current.index = Math.max(0, current.items.indexOf(btn));
    current.opener = btn;
    render();
    if (typeof viewer.showModal === 'function') viewer.showModal(); else viewer.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
    btnClose.focus();
  }

  $$('[data-viewer]').forEach(function (btn) {
    btn.addEventListener('click', function () { openViewer(btn); });
  });
  btnPrev.addEventListener('click', function () { step(-1); });
  btnNext.addEventListener('click', function () { step(1); });
  btnClose.addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('close', function () {
    clearMedia();
    document.body.style.overflow = '';
    if (current.opener) current.opener.focus();
  });
  // click on the dark backdrop closes
  viewer.addEventListener('click', function (e) {
    if (e.target === viewer || e.target === stage) viewer.close();
  });
  viewer.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
  // swipe
  var touchX = null;
  stage.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- hero: name drawn as even lines that fill the space beside the phone ---------- */
  // Every letter is drawn to its own width, so the line thickness never distorts.
  // draw(w, h, s): box width, box height, line thickness -> SVG path
  function poly(p) { return 'M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z'; }
  function box(x, y, w, h) { return poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
  function slant(s, run, rise) { return s * Math.sqrt(1 + Math.pow(run / rise, 2)); } // width of a sloped line, cut flat
  var draw = {
    A: function (w, h, s) {
      var t = slant(s, (w - s) / 2, h), m = w / 2;
      var y = h * (1 - (m - t) / (m - t / 2)), top = h * 0.64;
      var edge = function (v) { return t / 2 + (m - t / 2) * (1 - v / h); };
      return poly([[0, h], [m - t / 2, 0], [m + t / 2, 0], [w, h], [w - t, h], [m, y], [t, h]]) +
        poly([[edge(top), top], [w - edge(top), top], [w - edge(top + s), top + s], [edge(top + s), top + s]]);
    },
    D: function (w, h, s) {
      var r = Math.min(w - s * 1.3, h / 2), x = w - r;
      return 'M0 0H' + x + 'A' + r + ' ' + h / 2 + ' 0 0 1 ' + x + ' ' + h + 'H0Z' +
        'M' + s + ' ' + s + 'V' + (h - s) + 'H' + x + 'A' + (r - s) + ' ' + (h / 2 - s) + ' 0 0 0 ' + x + ' ' + s + 'Z';
    },
    I: function (w, h) { return box(0, 0, w, h); },
    T: function (w, h, s) { return box(0, 0, w, s) + box((w - s) / 2, 0, s, h); },
    Y: function (w, h, s) {
      var j = h * 0.56, run = (w - s) / 2, t = slant(s, run, j), m = w / 2;
      return poly([[0, 0], [t, 0], [m, (m - t) * j / run], [w - t, 0], [w, 0], [m + s / 2, j], [m + s / 2, h], [m - s / 2, h], [m - s / 2, j]]);
    },
    K: function (w, h, s) {
      var y1 = h * 0.5, t = slant(s, w - 2 * s, y1), k = (w - t - s) / y1; // k: x moved per unit of y
      var py = h * 0.36, left = w - t - py * k, t2 = Math.min(t, slant(s, w - s - left, h - py));
      return box(0, 0, s, h) + poly([[w - t, 0], [w, 0], [s, (w - s) / k], [s, y1]]) +
        poly([[left, py], [left + t2, py], [w, h], [w - t2, h]]);
    },
    L: function (w, h, s) { return box(0, 0, s, h) + box(0, h - s, w, s); },
    E: function (w, h, s) { return box(0, 0, s, h) + box(0, 0, w, s) + box(0, (h - s) / 2, w * 0.92, s) + box(0, h - s, w, s); }
  };
  var SHARE = { A: 1, D: 0.95, T: 0.9, Y: 0.98, K: 0.95, L: 0.8, E: 0.86 };
  var SVG = 'http://www.w3.org/2000/svg';
  var words = $$('[data-word]').map(function (el) {
    var svg = document.createElementNS(SVG, 'svg');
    el.appendChild(svg);
    return {
      el: el, W: 0, H: 0,
      letters: el.getAttribute('data-word').split('').map(function (ch) {
        var p = document.createElementNS(SVG, 'path');
        svg.appendChild(p);
        return { p: p, ch: ch, k: 1, to: 1, mid: 0 };
      })
    };
  });
  var frame = 0;

  function drawWord(w) {
    if (!w.W || !w.H) return;
    var s = w.H * 0.13, gap = s * 0.5, x = 0, thin = 0, sum = 0;
    w.letters.forEach(function (o) { if (o.ch === 'I') thin += s; else sum += SHARE[o.ch] * o.k; });
    var room = w.W - gap * (w.letters.length - 1) - thin;
    w.letters.forEach(function (o) {
      var width = o.ch === 'I' ? s : room * SHARE[o.ch] * o.k / sum;
      o.mid = x + width / 2;
      o.p.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)');
      o.p.setAttribute('d', draw[o.ch](width, w.H, s));
      x += width + gap;
    });
  }
  function sizeWords() {
    words.forEach(function (w) { w.W = w.el.clientWidth; w.H = w.el.clientHeight; drawWord(w); });
  }
  function tick() {
    frame = 0;
    var live = false;
    words.forEach(function (w) {
      var moved = false;
      w.letters.forEach(function (o) {
        var d = o.to - o.k;
        if (Math.abs(d) > 0.002) { o.k += d * 0.1; moved = true; }
      });
      if (moved) { drawWord(w); live = true; }
    });
    if (live) frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }

  sizeWords();
  if ('ResizeObserver' in window) new ResizeObserver(sizeWords).observe($('.hero'));
  else window.addEventListener('resize', sizeWords);
  if (!reduceMotion) {
    // on load the letters open out to their resting widths
    words.forEach(function (w) { w.letters.forEach(function (o, i) { o.k = i % 2 ? 1.7 : 0.6; }); drawWord(w); });
    wake();
    $('.hero').addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      words.forEach(function (w) {
        var px = e.clientX - w.el.getBoundingClientRect().left;
        w.letters.forEach(function (o) { o.to = 1 + 0.7 * Math.exp(-Math.pow((px - o.mid) / (w.W * 0.25), 2)); });
      });
      wake();
    });
    $('.hero').addEventListener('pointerleave', function () {
      words.forEach(function (w) { w.letters.forEach(function (o) { o.to = 1; }); });
      wake();
    });
  }

  /* ---------- hero: phone feed ---------- */
  var phone = $('.phone');
  var feed = $('.phone-feed');
  var clips = $$('video', feed);
  var cap = $('.phone-cap');
  var likeBtn = $('.phone-btn.like');
  var holdBtn = $('.phone-btn.hold');
  var liked = {}, slide = 0, timer = 0, held = reduceMotion, onScreen = true, dragY = null;

  function playing() { return !held && onScreen && !viewer.open && !document.hidden; }
  function syncFeed() {
    clearTimeout(timer);
    clips.forEach(function (v, i) {
      if (i === slide && playing()) { var p = v.play(); if (p) p.catch(function () {}); }
      else v.pause();
    });
    if (playing()) timer = setTimeout(function () { showClip(slide + 1); }, 4300);
  }
  function showClip(n) {
    slide = (n + clips.length) % clips.length;
    clips[(slide + 1) % clips.length].preload = 'auto';
    clips[slide].currentTime = 0;
    clips.forEach(function (v, i) { v.setAttribute('aria-hidden', String(i !== slide)); });
    feed.style.transform = 'translateY(' + (-100 * slide) + '%)';
    $('strong', cap).textContent = clips[slide].getAttribute('data-cap');
    likeBtn.setAttribute('aria-pressed', String(!!liked[slide]));
    syncFeed();
  }
  function showHold() {
    $('use', holdBtn).setAttribute('href', held ? '#i-play' : '#i-pause');
    holdBtn.setAttribute('aria-label', held ? 'Play' : 'Pause');
  }
  function hearts() {
    for (var n = 0; n < 7; n++) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'burst');
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<use href="#i-heart"/>';
      $('.phone-screen').appendChild(s);
      var end = 'translate(' + (-Math.random() * 150) + 'px,' + (-120 - Math.random() * 230) + 'px) rotate(' + (Math.random() * 70 - 35) + 'deg) scale(' + (1 + Math.random()) + ')';
      s.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: end, opacity: 0 }], { duration: 900 + n * 90, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = s.remove.bind(s);
    }
  }
  holdBtn.addEventListener('click', function () { held = !held; showHold(); syncFeed(); });
  $('.phone-btn.next').addEventListener('click', function () { showClip(slide + 1); });
  likeBtn.addEventListener('click', function () {
    liked[slide] = !liked[slide];
    likeBtn.setAttribute('aria-pressed', String(liked[slide]));
    if (liked[slide] && !reduceMotion) hearts();
  });
  cap.addEventListener('click', function () {
    var tile = $('[data-full="' + clips[slide].getAttribute('data-reel') + '"]');
    if (!tile) return;
    openViewer(tile);
    current.opener = cap;
    syncFeed();
  });
  viewer.addEventListener('close', syncFeed);
  document.addEventListener('visibilitychange', syncFeed);
  phone.addEventListener('pointerdown', function (e) { dragY = e.pointerType === 'mouse' ? e.clientY : null; });
  window.addEventListener('pointerup', function (e) {
    if (dragY !== null && Math.abs(e.clientY - dragY) > 40) showClip(slide + (e.clientY < dragY ? 1 : -1));
    dragY = null;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; syncFeed(); }).observe(phone);
  }
  showHold();
  showClip(0);

  /* ---------- enquiry form ---------- */
  var form = $('#enquiry');
  var status = $('#form-status');
  var fields = {
    name: $('#f-name'),
    email: $('#f-email'),
    message: $('#f-msg'),
    service: $('#f-service')
  };
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validate() {
    var ok = true, first = null;
    var rules = [
      [fields.name, fields.name.value.trim().length > 0],
      [fields.email, emailRe.test(fields.email.value.trim())],
      [fields.message, fields.message.value.trim().length > 0]
    ];
    rules.forEach(function (r) {
      var bad = !r[1];
      r[0].setAttribute('aria-invalid', String(bad));
      if (bad) { ok = false; if (!first) first = r[0]; }
    });
    if (first) first.focus();
    return ok;
  }
  Object.keys(fields).forEach(function (k) {
    fields[k].addEventListener('input', function () {
      if (fields[k].getAttribute('aria-invalid') === 'true') fields[k].setAttribute('aria-invalid', 'false');
    });
  });

  function messageText() {
    return 'Hi Aditya,\n\n' + fields.message.value.trim() +
      '\n\nService: ' + fields.service.value +
      '\nName: ' + fields.name.value.trim() +
      '\nEmail: ' + fields.email.value.trim();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    if (!validate()) { status.textContent = 'Please fix the highlighted fields.'; return; }
    var subject = 'Portfolio enquiry: ' + fields.service.value;
    window.location.href = 'mailto:' + window.SITE.email +
      '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(messageText());
    status.textContent = 'Opening your email app. If nothing opens, email me directly at ' + window.SITE.email + '.';
  });

  $('#send-wa').addEventListener('click', function () {
    status.textContent = '';
    if (!validate()) { status.textContent = 'Please fix the highlighted fields.'; return; }
    window.open('https://wa.me/' + window.SITE.wa + '?text=' + encodeURIComponent(messageText()), '_blank', 'noopener');
    status.textContent = 'Opening WhatsApp in a new tab.';
  });
})();
