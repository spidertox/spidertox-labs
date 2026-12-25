(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  // 1. Delegated Intelli obsidian-glass pill specular sheen (--gx / --gy)
  if (finePointer && !reduced) {
    document.addEventListener('pointermove', function (e) {
      var pill = e.target && e.target.closest ? e.target.closest('.og-pill') : null;
      if (!pill) return;
      var r = pill.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var gx = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
      var gy = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
      pill.style.setProperty('--gx', gx.toFixed(1) + '%');
      pill.style.setProperty('--gy', gy.toFixed(1) + '%');
    }, { passive: true });
  }

  // 2. Header scroll state
  var header = document.getElementById('site-header');
  function updateHeader() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 18);
  }

  // 3. Mobile menu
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
    }, { passive: true });
  }

  // 4. Demo tabs + sliding obsidian-emerald pill + synced console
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
    t.addEventListener('click', function () { selectTab(t.getAttribute('data-tab'), false); });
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
    s.addEventListener('click', function () { selectTab(s.getAttribute('data-tab'), false); });
  });
  window.addEventListener('resize', function () { moveTabPill(false); }, { passive: true });
  window.addEventListener('load', function () { moveTabPill(false); });
  moveTabPill(false);

  // 5. Copy download link
  var copyBtn = document.getElementById('copy-btn');
  var dlInput = document.getElementById('dl-link');
  if (copyBtn && dlInput) {
    copyBtn.addEventListener('click', function () {
      var label = copyBtn.querySelector('.copy-label');
      function done() {
        copyBtn.classList.add('copied');
        if (label) label.textContent = 'Copied';
        clearTimeout(copyBtn._copyTimer);
        copyBtn._copyTimer = setTimeout(function () {
          copyBtn.classList.remove('copied');
          if (label) label.textContent = 'Copy';
        }, 2000);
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

  // 6. Fast GPU Live Search + category filter pills
  var filterPills = Array.prototype.slice.call(document.querySelectorAll('.filter-pill[data-filter]'));
  var repoCards = Array.prototype.slice.call(document.querySelectorAll('#repo-grid .repo'));
  var filterStatus = document.getElementById('filter-status');
  var searchRoot = document.getElementById('search-glass');
  var searchOrb = searchRoot ? searchRoot.querySelector('.search-orb-btn') : null;
  var searchInput = document.getElementById('repo-search-input');
  var searchClear = searchRoot ? searchRoot.querySelector('.search-clear') : null;
  var searchBud = searchRoot ? searchRoot.querySelector('.search-bud') : null;
  var budText = searchRoot ? searchRoot.querySelector('.search-bud-text') : null;
  var budIco = searchRoot ? searchRoot.querySelector('.search-bud-ico') : null;
  var emptyState = document.getElementById('repo-empty');
  var emptyReset = document.getElementById('repo-empty-reset');
  var activeCat = 'all';
  var searchQuery = '';

  function applyRepoFilter() {
    var q = searchQuery.trim().toLowerCase();
    var shown = 0;
    repoCards.forEach(function (card) {
      var catOk = activeCat === 'all' || card.getAttribute('data-category') === activeCat;
      var qOk = !q || (card.textContent || '').toLowerCase().indexOf(q) !== -1;
      var visible = catOk && qOk;
      card.hidden = !visible;
      if (visible) {
        shown++;
        card.classList.add('in');
      }
    });
    if (budText) budText.textContent = shown + ' found';
    if (searchBud) searchBud.classList.toggle('is-zero', shown === 0);
    if (budIco) budIco.setAttribute('data-state', shown === 0 ? 'zero' : 'ok');
    if (emptyState) emptyState.hidden = shown !== 0;
    if (filterStatus) {
      filterStatus.textContent = 'Showing ' + shown + (shown === 1 ? ' repository' : ' repositories');
    }
  }

  filterPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      activeCat = pill.getAttribute('data-filter') || 'all';
      filterPills.forEach(function (p) {
        p.setAttribute('aria-pressed', p === pill ? 'true' : 'false');
      });
      applyRepoFilter();
    });
  });

  function setSearchOpen(open, focusInput) {
    if (!searchRoot) return;
    searchRoot.classList.toggle('is-open', open);
    if (searchOrb) searchOrb.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (searchInput) {
      searchInput.tabIndex = open ? 0 : -1;
      if (open && focusInput) setTimeout(function () { searchInput.focus(); }, 40);
    }
    if (searchClear) searchClear.tabIndex = open ? 0 : -1;
  }

  if (searchOrb) {
    searchOrb.addEventListener('click', function () {
      var isOpen = searchRoot.classList.contains('is-open');
      if (!isOpen) setSearchOpen(true, true);
      else if (searchInput) searchInput.focus();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      applyRepoFilter();
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (searchQuery) { searchQuery = ''; searchInput.value = ''; applyRepoFilter(); }
        setSearchOpen(false, false);
        if (searchOrb) searchOrb.focus();
      }
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', function () {
      if (searchQuery) {
        searchQuery = '';
        if (searchInput) { searchInput.value = ''; searchInput.focus(); }
        applyRepoFilter();
      } else {
        setSearchOpen(false, false);
        if (searchOrb) searchOrb.focus();
      }
    });
  }
  if (emptyReset) {
    emptyReset.addEventListener('click', function () {
      searchQuery = '';
      activeCat = 'all';
      if (searchInput) searchInput.value = '';
      filterPills.forEach(function (p) {
        p.setAttribute('aria-pressed', p.getAttribute('data-filter') === 'all' ? 'true' : 'false');
      });
      applyRepoFilter();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && searchRoot && !searchRoot.classList.contains('is-open') &&
      !/input|textarea|select/i.test((document.activeElement || {}).tagName || '')) {
      var sec = document.getElementById('products');
      if (sec) {
        var r = sec.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          e.preventDefault();
          setSearchOpen(true, true);
        }
      }
    }
  });
  applyRepoFilter();

  // 7. Pure GPU Share Bloom hub
  var bloom = document.getElementById('bloom-hub');
  if (bloom) {
    var bTrigger = bloom.querySelector('.bloom-trigger');
    var bLabel = bloom.querySelector('.bloom-trigger-label');
    var bSats = Array.prototype.slice.call(bloom.querySelectorAll('.bloom-sat'));
    var bToast = bloom.querySelector('.bloom-toast');
    var bCopy = bloom.querySelector('[data-bloom-copy]');

    function setBloom(open) {
      bloom.classList.toggle('is-open', open);
      if (bTrigger) bTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (bLabel) bLabel.textContent = open ? 'Close' : 'Share & follow';
      bSats.forEach(function (el) {
        el.tabIndex = open ? 0 : -1;
        el.setAttribute('aria-hidden', open ? 'false' : 'true');
      });
    }
    if (bTrigger) {
      bTrigger.addEventListener('click', function () {
        setBloom(!bloom.classList.contains('is-open'));
      });
    }
    bloom.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && bloom.classList.contains('is-open')) {
        setBloom(false);
        if (bTrigger) bTrigger.focus();
      }
    });
    if (bCopy) {
      bCopy.addEventListener('click', function () {
        var url = 'https://spidertox-labs.pages.dev/';
        function ok() {
          bCopy.classList.add('copied');
          if (bToast) bToast.textContent = 'Link copied';
          clearTimeout(bCopy._t);
          bCopy._t = setTimeout(function () {
            bCopy.classList.remove('copied');
            if (bToast) bToast.textContent = '';
          }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(ok, ok);
        } else { ok(); }
      });
    }
  }

  // 8. Screenshot lightbox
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
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) lightbox.close(); });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') renderSlide(lbIndex - 1);
      else if (e.key === 'ArrowRight') renderSlide(lbIndex + 1);
    });
    lightbox.addEventListener('close', function () {
      if (lbOpener) { lbOpener.focus(); lbOpener = null; }
    });
  }

  // 9. Lightweight scroll progress + header + back-to-top + hero canvas visibility gate
  var progress = document.getElementById('progress');
  var toTop = document.getElementById('to-top');
  var heroVisible = true;
  var scrollTick = false;

  function updateScrollUI() {
    scrollTick = false;
    var y = window.scrollY;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    updateHeader();
    if (toTop) toTop.classList.toggle('show', y > 560);
    heroVisible = y < window.innerHeight * 1.15;
    if (heroVisible && resumeWeb) resumeWeb();
  }
  window.addEventListener('scroll', function () {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  // 10. Scroll-spy active nav highlight
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('#menu a[href^="#"]'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var linkById = {};
    navLinks.forEach(function (a) { linkById[a.getAttribute('href').slice(1)] = a; });
    var spyTargets = Object.keys(linkById).map(function (id) { return document.getElementById(id); }).filter(Boolean);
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

  // 11. Scroll reveal (only below-the-fold items)
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = Array.prototype.slice.call(document.querySelectorAll(
      '.step, .demo-console, .shot, .flagship, .repo, .kshana, .tcard, .pcard, .post-card, .comm-card'
    ));
    var revealIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealIo.unobserve(en.target);
        }
      });
    }, { threshold: 0.06 });

    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
        el.classList.add('in');
        return;
      }
      el.classList.add('reveal');
      revealIo.observe(el);
    });
  }

  // 12. Ultra-light hero-only spider-web canvas (dpr=1, throttled ~24fps, pauses when scrolled past hero or tab hidden)
  var resumeWeb = null;
  var canvas = document.getElementById('web-canvas');
  if (canvas && !reduced) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, nodes = [], timerId = null, lastDraw = 0;

    function sizeCanvas() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
      var count = W < 640 ? 15 : 26;
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: i % 5 === 0 ? 1.8 : 1.1,
          venom: i % 5 === 0
        });
      }
    }

    function drawWeb(now) {
      timerId = null;
      if (document.hidden || !heroVisible) return;
      if (now - lastDraw < 40) { // ~25fps max — saves tons of mobile battery/GPU!
        timerId = requestAnimationFrame(drawWeb);
        return;
      }
      lastDraw = now;
      ctx.clearRect(0, 0, W, H);
      var link = W < 640 ? 120 : 145;
      var link2 = link * link;
      ctx.lineWidth = 1;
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
              ? 'rgba(150,224,48,' + alpha.toFixed(2) + ')'
              : 'rgba(124,58,237,' + alpha.toFixed(2) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = a.venom ? 'rgba(168,240,58,.78)' : 'rgba(148,116,228,.64)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      timerId = requestAnimationFrame(drawWeb);
    }

    resumeWeb = function () {
      if (!document.hidden && heroVisible && !timerId) {
        timerId = requestAnimationFrame(drawWeb);
      }
    };

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { sizeCanvas(); resumeWeb(); }, 220);
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) resumeWeb();
    });
    sizeCanvas();
    resumeWeb();
  }

  // 13. Hero 3D tilt (desktop fine pointer + opt-in mobile gyroscope — zero continuous idle cost)
  var hero = document.querySelector('.hero');
  var phone = document.querySelector('.phone');
  var spider = document.querySelector('.spider-3d');
  var tiltBtn = document.getElementById('tilt-btn');
  if (hero && phone && !reduced) {
    var tX = 0, tY = 0, cX = 0, cY = 0, raf3d = null;
    function render3d() {
      raf3d = null;
      cX += (tX - cX) * 0.14;
      cY += (tY - cY) * 0.14;
      phone.style.transform = 'rotate(2.5deg) rotateY(' + (cX * 10) + 'deg) rotateX(' + (-cY * 8) + 'deg)';
      if (spider) spider.style.transform = 'translate3d(' + (cX * -18).toFixed(1) + 'px,' + (cY * -12).toFixed(1) + 'px,0)';
      if (Math.abs(tX - cX) > 0.004 || Math.abs(tY - cY) > 0.004) {
        raf3d = requestAnimationFrame(render3d);
      }
    }
    function setTarget(x, y) {
      tX = Math.max(-0.5, Math.min(0.5, x));
      tY = Math.max(-0.5, Math.min(0.5, y));
      if (!raf3d) raf3d = requestAnimationFrame(render3d);
    }
    if (finePointer) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        setTarget((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      }, { passive: true });
      hero.addEventListener('pointerleave', function () { setTarget(0, 0); });
    } else if (tiltBtn && window.DeviceOrientationEvent) {
      var gyroActive = false, baseB = null, baseG = null;
      function onOrient(e) {
        if (e.gamma === null || e.beta === null) return;
        if (baseB === null) { baseB = e.beta; baseG = e.gamma; }
        setTarget((e.gamma - baseG) / 48, (e.beta - baseB) / 48);
      }
      function setUI(on, text) {
        tiltBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        var lbl = tiltBtn.querySelector('.tilt-label');
        if (lbl) lbl.textContent = text;
      }
      tiltBtn.classList.add('show');
      tiltBtn.addEventListener('click', function () {
        if (gyroActive) {
          gyroActive = false; baseB = null; baseG = null;
          window.removeEventListener('deviceorientation', onOrient);
          setTarget(0, 0); setUI(false, 'Enable 3D tilt');
          return;
        }
        function enable() {
          baseB = null; baseG = null; gyroActive = true;
          window.addEventListener('deviceorientation', onOrient, { passive: true });
          setUI(true, '3D tilt: On');
        }
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          DeviceOrientationEvent.requestPermission().then(function (s) {
            if (s === 'granted') enable(); else setUI(false, 'Tilt blocked');
          }).catch(function () { setUI(false, 'Tilt unavailable'); });
        } else { enable(); }
      });
    }
  }

  // 14. Typing agent terminal (runs only when hero visible & Agent tab active)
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
        if (document.hidden || !heroVisible || activeTab !== 'agent') {
          setTimeout(typeLoop, 900);
          return;
        }
        var cmd = commands[ci];
        pos += deleting ? -1 : 1;
        typed.textContent = cmd.slice(0, pos);
        var delay = deleting ? 26 : 54;
        if (!deleting && pos === cmd.length) { delay = 1900; deleting = true; }
        else if (deleting && pos === 0) { deleting = false; ci = (ci + 1) % commands.length; delay = 420; }
        setTimeout(typeLoop, delay);
      })();
    }
  }

  updateScrollUI();
})();
