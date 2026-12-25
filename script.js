(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  // Header scroll state
  var header = document.getElementById('site-header');
  function updateHeader() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 18);
  }

  // Mobile menu
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  function closeMenu(returnFocus) {
    if (!menu || !burger || !menu.classList.contains('open')) return;
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    if (returnFocus) burger.focus();
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('open') && !menu.contains(e.target) && !burger.contains(e.target)) {
        closeMenu(false);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu(true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeMenu(false);
    });
  }

  // Demo tabs: phone tabs + sliding liquid pill + step cards + inline console stay in sync
  var phoneTabs = Array.prototype.slice.call(document.querySelectorAll('.screen-tabs [role="tab"]'));
  var stepButtons = Array.prototype.slice.call(document.querySelectorAll('.step[data-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
  var consoleViews = Array.prototype.slice.call(document.querySelectorAll('[data-console]'));
  var consoleTitle = document.getElementById('console-title');
  var tabPill = document.querySelector('.tab-pill');
  var tabMeta = {
    agent: 'Step 01 · Agent session',
    diff: 'Step 02 · Diff review',
    browser: 'Step 03 · Built-in browser'
  };
  var activeTab = 'agent';

  function moveTabPill(animate) {
    if (!tabPill) return;
    var current = phoneTabs.find(function (t) { return t.getAttribute('data-tab') === activeTab; });
    if (!current) return;
    if (!animate) tabPill.style.transition = 'none';
    tabPill.style.width = current.offsetWidth + 'px';
    tabPill.style.transform = 'translateX(' + current.offsetLeft + 'px)';
    if (!animate) {
      void tabPill.offsetWidth;
      tabPill.style.transition = '';
    }
  }

  function selectTab(name, focusTab) {
    activeTab = name;
    phoneTabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      if (on && focusTab) t.focus();
    });
    stepButtons.forEach(function (s) {
      s.setAttribute('aria-pressed', s.getAttribute('data-tab') === name ? 'true' : 'false');
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-panel') === name;
      p.hidden = !on;
      p.classList.toggle('on', on);
    });
    consoleViews.forEach(function (v) {
      var on = v.getAttribute('data-console') === name;
      v.hidden = !on;
      v.classList.toggle('on', on);
    });
    if (consoleTitle && tabMeta[name]) consoleTitle.textContent = tabMeta[name];
    moveTabPill(true);
  }

  phoneTabs.forEach(function (t, idx) {
    t.addEventListener('click', function () {
      selectTab(t.getAttribute('data-tab'), false);
    });
    t.addEventListener('keydown', function (e) {
      var next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % phoneTabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + phoneTabs.length) % phoneTabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = phoneTabs.length - 1;
      if (next !== -1) {
        e.preventDefault();
        selectTab(phoneTabs[next].getAttribute('data-tab'), true);
      }
    });
  });
  stepButtons.forEach(function (s) {
    s.addEventListener('click', function () {
      selectTab(s.getAttribute('data-tab'), false);
    });
  });
  window.addEventListener('resize', function () { moveTabPill(false); }, { passive: true });
  window.addEventListener('load', function () { moveTabPill(false); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { moveTabPill(false); });
  }
  moveTabPill(false);

  // Copy download link
  var copyBtn = document.getElementById('copy-btn');
  var dlInput = document.getElementById('dl-link');
  if (copyBtn && dlInput) {
    copyBtn.addEventListener('click', function () {
      var label = copyBtn.querySelector('.copy-label');
      function done() {
        copyBtn.classList.remove('copied');
        void copyBtn.offsetWidth;
        copyBtn.classList.add('copied');
        if (label) label.textContent = '✓ Copied';
        clearTimeout(copyBtn._copyTimer);
        copyBtn._copyTimer = setTimeout(function () {
          copyBtn.classList.remove('copied');
          if (label) label.textContent = 'Copy';
        }, 2100);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(dlInput.value).then(done, function () {
          dlInput.select();
          document.execCommand('copy');
          done();
        });
      } else {
        dlInput.select();
        document.execCommand('copy');
        done();
      }
    });
  }

  // Repository category filter pills
  var filterPills = Array.prototype.slice.call(document.querySelectorAll('.filter-pill[data-filter]'));
  var repoCards = Array.prototype.slice.call(document.querySelectorAll('#repo-grid .repo'));
  var filterStatus = document.getElementById('filter-status');
  if (filterPills.length && repoCards.length) {
    filterPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var cat = pill.getAttribute('data-filter');
        var shown = 0;
        filterPills.forEach(function (p) {
          p.setAttribute('aria-pressed', p === pill ? 'true' : 'false');
        });
        repoCards.forEach(function (card) {
          var match = cat === 'all' || card.getAttribute('data-category') === cat;
          card.hidden = !match;
          if (match) {
            shown++;
            card.classList.add('in');
          }
        });
        if (filterStatus) {
          filterStatus.textContent = 'Showing ' + shown + (shown === 1 ? ' repository' : ' repositories');
        }
      });
    });
  }

  // Screenshot lightbox
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbCaption = document.getElementById('lightbox-caption');
  var lbCounter = document.getElementById('lightbox-counter');
  var lbClose = document.getElementById('lightbox-close');
  var lbPrev = document.getElementById('lightbox-prev');
  var lbNext = document.getElementById('lightbox-next');
  var shotTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  var lbSlides = [
    {
      src: 'assets/intelli-screenshot-1.webp',
      alt: 'Intelli agent chat on Android showing an OpenCode session, reply input, and model picker',
      caption: 'Agent chat · real session inside Intelli on Android'
    },
    {
      src: 'assets/intelli-screenshot-2.webp',
      alt: 'Intelli settings screen listing Theme, Appearance, Agents, Jarvis, Teams, Terminal and Connections',
      caption: 'Settings · agents, terminal and connections one tap away'
    }
  ];
  var lbIndex = 0;
  var lbOpener = null;

  function renderSlide(i) {
    lbIndex = (i + lbSlides.length) % lbSlides.length;
    var slide = lbSlides[lbIndex];
    if (lbImg) { lbImg.src = slide.src; lbImg.alt = slide.alt; }
    if (lbCaption) lbCaption.textContent = slide.caption;
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + ' / ' + lbSlides.length;
  }
  function openLightbox(i, opener) {
    if (!lightbox || typeof lightbox.showModal !== 'function') {
      window.open(lbSlides[i].src, '_blank', 'noopener');
      return;
    }
    lbOpener = opener || null;
    renderSlide(i);
    lightbox.showModal();
  }
  if (lightbox && shotTriggers.length) {
    shotTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLightbox(parseInt(btn.getAttribute('data-lightbox'), 10) || 0, btn);
      });
    });
    if (lbClose) lbClose.addEventListener('click', function () { lightbox.close(); });
    if (lbPrev) lbPrev.addEventListener('click', function () { renderSlide(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { renderSlide(lbIndex + 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') renderSlide(lbIndex - 1);
      else if (e.key === 'ArrowRight') renderSlide(lbIndex + 1);
    });
    lightbox.addEventListener('close', function () {
      if (lbOpener) { lbOpener.focus(); lbOpener = null; }
    });
  }

  // Scroll progress bar (GPU scaleX) + header shadow + back-to-top
  var progress = document.getElementById('progress');
  var toTop = document.getElementById('to-top');
  var phoneWrap = document.querySelector('.phone-wrap');
  var scrollTick = false;

  function updateScrollUI() {
    scrollTick = false;
    var y = window.scrollY;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    updateHeader();
    if (toTop) toTop.classList.toggle('show', y > 560);
    if (phoneWrap && !reduced && y < window.innerHeight * 1.1) {
      phoneWrap.style.transform = 'translateY(' + (y * 0.06) + 'px)';
    }
  }
  window.addEventListener('scroll', function () {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  updateScrollUI();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  // Scroll-spy active nav highlight
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('#menu a[href^="#"]'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var linkById = {};
    navLinks.forEach(function (a) { linkById[a.getAttribute('href').slice(1)] = a; });
    var spyIds = Object.keys(linkById);
    var spyTargets = spyIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var spyIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.remove('active'); });
        var match = linkById[en.target.id];
        if (match) match.classList.add('active');
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });
    spyTargets.forEach(function (el) { spyIo.observe(el); });
  }

  // Scroll reveal (only hide elements currently below the viewport)
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = Array.prototype.slice.call(document.querySelectorAll(
      'section .wrap > .eyebrow, section .wrap > h2, section .wrap > .lede,' +
      ' .step, .demo-console, .shot, .flagship, .repo, .kshana, .tcard, .pcard, .comm-card, .about-grid > div, .final .wrap > *'
    ));
    var revealIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealIo.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });

    targets.forEach(function (el, i) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('in');
        return;
      }
      el.classList.add('reveal');
      if (el.matches('.step,.tcard,.pcard,.repo,.shot')) {
        el.style.transitionDelay = ((i % 4) * 55) + 'ms';
      }
      revealIo.observe(el);
    });
  }

  // Cursor glow (desktop fine pointer)
  var glow = document.getElementById('cursor-glow');
  if (glow && finePointer && !reduced) {
    var gx = -500, gy = -500, tx = -500, ty = -500, glowRaf = null;
    function glowLoop() {
      gx += (tx - gx) * 0.14;
      gy += (ty - gy) * 0.14;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) glowRaf = requestAnimationFrame(glowLoop);
      else glowRaf = null;
    }
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      glow.style.opacity = '1';
      if (!glowRaf) glowRaf = requestAnimationFrame(glowLoop);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { glow.style.opacity = '0'; });
  }

  // Animated spider-web canvas (battery-friendly counts & pause on hidden tab)
  var canvas = document.getElementById('web-canvas');
  if (canvas && !reduced) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, nodes = [], mouse = { x: -9999, y: -9999 }, running = !document.hidden, rafId = null;

    function sizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = W < 640 ? 22 : Math.min(52, Math.max(26, Math.floor(W / 26)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          r: Math.random() * 1.5 + 0.7,
          venom: i % 5 === 0
        });
      }
    }

    function drawWeb() {
      if (!running) { rafId = null; return; }
      ctx.clearRect(0, 0, W, H);
      var link = W < 640 ? 112 : 136;
      var link2 = link * link;
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < link2) {
            var alpha = (1 - Math.sqrt(d2) / link) * 0.28;
            ctx.strokeStyle = (a.venom || b.venom)
              ? 'rgba(140,220,40,' + alpha + ')'
              : 'rgba(124,58,237,' + alpha + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (finePointer) {
          var mdx = a.x - mouse.x, mdy = a.y - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
          if (md < 168) {
            ctx.strokeStyle = 'rgba(182,255,59,' + ((1 - md / 168) * 0.52) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = a.venom ? 'rgba(182,255,59,.85)' : 'rgba(150,120,230,.72)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(drawWeb);
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sizeCanvas, 180);
    });
    if (finePointer) {
      window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    }
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running && !rafId) rafId = requestAnimationFrame(drawWeb);
    });
    sizeCanvas();
    if (running) rafId = requestAnimationFrame(drawWeb);
  }

  // 3D hero depth: smooth pointer / touch drag + opt-in calibrated gyroscope tilt
  var hero = document.querySelector('.hero');
  var phone = document.querySelector('.phone');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var spider = document.querySelector('.spider-3d');
  var bgwords = Array.prototype.slice.call(document.querySelectorAll('.hero-bgword'));
  var poster = document.querySelector('.poster-card');
  var tiltBtn = document.getElementById('tilt-btn');

  if (hero && phone && !reduced) {
    var tX = 0, tY = 0, cX = 0, cY = 0, raf3d = null, lastInput = 0;

    function render3d() {
      cX += (tX - cX) * 0.1;
      cY += (tY - cY) * 0.1;
      phone.style.transform = 'rotate(2.5deg) rotateY(' + (cX * 14) + 'deg) rotateX(' + (-cY * 11) + 'deg) translateZ(30px)';
      chips.forEach(function (c, i) {
        var depth = (i + 1) * 9;
        c.style.translate = (cX * depth) + 'px ' + (cY * depth) + 'px';
      });
      if (spider) spider.style.translate = (cX * -32) + 'px ' + (cY * -22) + 'px';
      if (poster) poster.style.translate = (cX * 16) + 'px ' + (cY * 12) + 'px';
      bgwords.forEach(function (w, i) {
        w.style.translate = (cX * (i ? -20 : 26)) + 'px ' + (cY * 9) + 'px';
      });
      if (Math.abs(tX - cX) > 0.001 || Math.abs(tY - cY) > 0.001 || Date.now() - lastInput < 120) {
        raf3d = requestAnimationFrame(render3d);
      } else {
        raf3d = null;
      }
    }

    function setTarget(x, y) {
      tX = Math.max(-0.6, Math.min(0.6, x));
      tY = Math.max(-0.6, Math.min(0.6, y));
      lastInput = Date.now();
      if (!raf3d) raf3d = requestAnimationFrame(render3d);
    }

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      setTarget((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { setTarget(0, 0); });
    hero.addEventListener('pointerup', function (e) {
      if (e.pointerType !== 'mouse') setTimeout(function () { setTarget(0, 0); }, 700);
    }, { passive: true });

    // Opt-in gyroscope toggle (works cleanly on both iOS and Android without sideways default)
    var gyroActive = false;
    var baseBeta = null;
    var baseGamma = null;

    function onOrient(e) {
      if (e.gamma === null || e.beta === null) return;
      if (baseBeta === null) { baseBeta = e.beta; baseGamma = e.gamma; }
      setTarget((e.gamma - baseGamma) / 48, (e.beta - baseBeta) / 48);
    }

    function setGyroUI(active, text) {
      if (!tiltBtn) return;
      tiltBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      var label = tiltBtn.querySelector('.tilt-label');
      if (label) label.textContent = text;
    }

    function toggleGyro() {
      if (gyroActive) {
        gyroActive = false;
        baseBeta = null;
        baseGamma = null;
        window.removeEventListener('deviceorientation', onOrient);
        setTarget(0, 0);
        setGyroUI(false, 'Enable 3D tilt');
        return;
      }
      function enable() {
        baseBeta = null;
        baseGamma = null;
        gyroActive = true;
        window.addEventListener('deviceorientation', onOrient, { passive: true });
        setGyroUI(true, '3D tilt: On (tap to stop)');
      }
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (state) {
          if (state === 'granted') enable();
          else setGyroUI(false, 'Tilt blocked — drag hero instead');
        }).catch(function () {
          setGyroUI(false, 'Tilt unavailable — drag hero');
        });
      } else {
        enable();
      }
    }

    if (tiltBtn && !finePointer && window.DeviceOrientationEvent) {
      tiltBtn.classList.add('show');
      tiltBtn.addEventListener('click', toggleGyro);
    }
  }

  // Card 3D tilt (single shared pointerup listener — no per-card window leaks!)
  if (!reduced) {
    var tiltCards = Array.prototype.slice.call(document.querySelectorAll('.shot-frame,.comm-card,.repo,.kshana,.step'));
    var pointerDown = false;
    window.addEventListener('pointerup', function () { pointerDown = false; }, { passive: true });
    window.addEventListener('pointercancel', function () { pointerDown = false; }, { passive: true });

    tiltCards.forEach(function (card) {
      card.addEventListener('pointerdown', function () { pointerDown = true; }, { passive: true });
      card.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' && !pointerDown) return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateY(' + (px * 8) + 'deg) rotateX(' + (-py * 7) + 'deg) translateY(-5px) scale(1.012)';
      }, { passive: true });
      function resetCard() { card.style.transform = ''; }
      card.addEventListener('pointerleave', resetCard, { passive: true });
      card.addEventListener('pointerup', function () { setTimeout(resetCard, 250); }, { passive: true });
      card.addEventListener('pointercancel', resetCard, { passive: true });
    });
  }

  // Typing agent terminal (pauses when tab hidden or Agent panel inactive)
  var typed = document.getElementById('typed');
  if (typed) {
    var commands = [
      'intelli agent "fix the settings crash"',
      'git diff --stat',
      'npm run dev',
      'intelli browser open localhost:5173'
    ];
    if (reduced) {
      typed.textContent = commands[0];
    } else {
      var ci = 0, pos = 0, deleting = false;
      (function typeLoop() {
        if (document.hidden || activeTab !== 'agent') {
          setTimeout(typeLoop, 700);
          return;
        }
        var cmd = commands[ci];
        pos += deleting ? -1 : 1;
        typed.textContent = cmd.slice(0, pos);
        var delay = deleting ? 26 : 52;
        if (!deleting && pos === cmd.length) { delay = 1900; deleting = true; }
        else if (deleting && pos === 0) { deleting = false; ci = (ci + 1) % commands.length; delay = 420; }
        setTimeout(typeLoop, delay);
      })();
    }
  }

  // Liquid-glass specular highlight follows pointer across buttons
  if (finePointer && !reduced) {
    document.querySelectorAll('.btn').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      }, { passive: true });
    });
  }
})();
