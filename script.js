(function(){
  // Mobile menu
  var burger=document.getElementById('burger'),menu=document.getElementById('menu');
  burger.addEventListener('click',function(){
    var open=menu.classList.toggle('open');
    burger.setAttribute('aria-expanded',open?'true':'false');
    burger.setAttribute('aria-label',open?'Close menu':'Open menu');
  });
  menu.addEventListener('click',function(e){
    if(e.target.tagName==='A'){menu.classList.remove('open');burger.setAttribute('aria-expanded','false');}
  });

  // Demo tabs: phone tabs + step cards stay in sync
  var tabs=document.querySelectorAll('[data-tab]');
  var panels=document.querySelectorAll('[data-panel]');
  function select(name,scroll){
    tabs.forEach(function(t){t.setAttribute('aria-selected',t.getAttribute('data-tab')===name?'true':'false');});
    panels.forEach(function(p){p.classList.toggle('on',p.getAttribute('data-panel')===name);});
    if(scroll){
      var phone=document.querySelector('.phone-wrap');
      if(phone && window.innerWidth<900){phone.scrollIntoView({behavior:'smooth',block:'center'});}
    }
  }
  tabs.forEach(function(t){
    t.addEventListener('click',function(){
      select(t.getAttribute('data-tab'), t.classList.contains('step'));
    });
  });

  // Copy download link
  var btn=document.getElementById('copy-btn'),input=document.getElementById('dl-link');
  btn.addEventListener('click',function(){
    var label=btn.querySelector('.copy-label');
    function done(){
      btn.classList.remove('copied'); void btn.offsetWidth;
      btn.classList.add('copied'); label.textContent='✓ Copied';
      clearTimeout(btn._copyTimer);
      btn._copyTimer=setTimeout(function(){btn.classList.remove('copied');label.textContent='Copy';},2100);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(input.value).then(done,function(){input.select();document.execCommand('copy');done();});
    }else{input.select();document.execCommand('copy');done();}
  });

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  // Scroll progress
  var progress = document.getElementById('progress');
  function onScrollProgress(){
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScrollProgress, {passive:true});
  onScrollProgress();

  // Cursor glow
  var glow = document.getElementById('cursor-glow');
  if (finePointer && !reduced) {
    var gx = -500, gy = -500, tx = -500, ty = -500, glowRaf = null;
    function glowLoop(){
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) glowRaf = requestAnimationFrame(glowLoop);
      else glowRaf = null;
    }
    window.addEventListener('mousemove', function(e){
      tx = e.clientX; ty = e.clientY; glow.style.opacity = '1';
      if (!glowRaf) glowRaf = requestAnimationFrame(glowLoop);
    }, {passive:true});
    document.addEventListener('mouseleave', function(){ glow.style.opacity = '0'; });
  }

  // Animated spider-web canvas
  var canvas = document.getElementById('web-canvas');
  if (canvas && !reduced) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, nodes = [], mouse = {x:-9999, y:-9999}, running = true;
    function sizeCanvas(){
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(64, Math.max(26, Math.floor(W / 22)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .32, vy: (Math.random() - .5) * .32,
          r: Math.random() * 1.6 + .7, venom: i % 5 === 0});
      }
    }
    function drawWeb(){
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      var link = 132;
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < link * link) {
            var alpha = (1 - Math.sqrt(d2) / link) * .30;
            ctx.strokeStyle = (a.venom || b.venom)
              ? 'rgba(140,220,40,' + alpha + ')'
              : 'rgba(124,58,237,' + alpha + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        var mdx = a.x - mouse.x, mdy = a.y - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 170) {
          ctx.strokeStyle = 'rgba(182,255,59,' + ((1 - md / 170) * .55) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        ctx.fillStyle = a.venom ? 'rgba(182,255,59,.85)' : 'rgba(150,120,230,.75)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(drawWeb);
    }
    var resizeTimer;
    window.addEventListener('resize', function(){
      clearTimeout(resizeTimer); resizeTimer = setTimeout(sizeCanvas, 180);
    });
    window.addEventListener('mousemove', function(e){ mouse.x = e.clientX; mouse.y = e.clientY; }, {passive:true});
    document.addEventListener('visibilitychange', function(){
      var was = running; running = !document.hidden;
      if (running && !was) requestAnimationFrame(drawWeb);
    });
    sizeCanvas(); requestAnimationFrame(drawWeb);
  }

  // 3D depth: mouse, touch drag and device tilt drive the same layered scene
  var hero = document.querySelector('.hero'), phone = document.querySelector('.phone');
  var chips = document.querySelectorAll('.chip');
  var spider = document.querySelector('.spider-3d');
  var bgwords = document.querySelectorAll('.hero-bgword');
  var poster = document.querySelector('.poster-card');
  var tiltBtn = document.getElementById('tilt-btn');
  if (hero && phone && !reduced) {
    var tX = 0, tY = 0, cX = 0, cY = 0, raf3d = null, lastInput = 0;
    function render3d(){
      cX += (tX - cX) * 0.08; cY += (tY - cY) * 0.08;
      phone.style.transform = 'rotate(2.5deg) rotateY(' + (cX * 14) + 'deg) rotateX(' + (-cY * 11) + 'deg) translateZ(30px)';
      chips.forEach(function(c, i){
        var depth = (i + 1) * 9;
        c.style.translate = (cX * depth) + 'px ' + (cY * depth) + 'px';
      });
      if (spider) spider.style.translate = (cX * -34) + 'px ' + (cY * -24) + 'px';
      if (poster) poster.style.translate = (cX * 16) + 'px ' + (cY * 12) + 'px';
      bgwords.forEach(function(w, i){
        w.style.translate = (cX * (i ? -22 : 28)) + 'px ' + (cY * 10) + 'px';
      });
      if (Math.abs(tX - cX) > 0.001 || Math.abs(tY - cY) > 0.001 || Date.now() - lastInput < 120) {
        raf3d = requestAnimationFrame(render3d);
      } else { raf3d = null; }
    }
    function setTarget(x, y){
      tX = Math.max(-0.6, Math.min(0.6, x));
      tY = Math.max(-0.6, Math.min(0.6, y));
      lastInput = Date.now();
      if (!raf3d) raf3d = requestAnimationFrame(render3d);
    }
    // Mouse + touch drag over the hero (vertical page scroll still works: touch-action pan-y)
    hero.addEventListener('pointermove', function(e){
      var r = hero.getBoundingClientRect();
      setTarget((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
    }, {passive:true});
    hero.addEventListener('pointerleave', function(){ setTarget(0, 0); });
    hero.addEventListener('pointerup', function(e){
      if (e.pointerType !== 'mouse') setTimeout(function(){ setTarget(0, 0); }, 900);
    }, {passive:true});

    // Device tilt (gyroscope) for phones
    var baseBeta = null;
    function onOrient(e){
      if (e.gamma === null || e.beta === null) return;
      if (baseBeta === null) baseBeta = e.beta;
      setTarget(e.gamma / 55, (e.beta - baseBeta) / 55);
    }
    function startTilt(){
      window.addEventListener('deviceorientation', onOrient, {passive:true});
      if (tiltBtn) tiltBtn.classList.remove('show');
    }
    if (window.DeviceOrientationEvent) {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        // iOS: motion access must be granted from a tap
        if (tiltBtn) {
          tiltBtn.classList.add('show');
          tiltBtn.addEventListener('click', function(){
            DeviceOrientationEvent.requestPermission().then(function(state){
              if (state === 'granted') startTilt();
              else tiltBtn.textContent = 'Tilt not allowed — drag the hero instead';
            }).catch(function(){ tiltBtn.classList.remove('show'); });
          });
        }
      } else if (!finePointer) {
        startTilt(); // Android phones: no permission prompt needed
      }
    }

    // Cards tilt in 3D under the pointer (desktop) / finger press (mobile)
    document.querySelectorAll('.shot-frame,.comm-card,.repo,.kshana,.step').forEach(function(card){
      var down = false;
      card.addEventListener('pointerdown', function(){ down = true; }, {passive:true});
      window.addEventListener('pointerup', function(){ down = false; }, {passive:true});
      card.addEventListener('pointermove', function(e){
        if (e.pointerType !== 'mouse' && !down) return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - .5;
        var py = (e.clientY - r.top) / r.height - .5;
        card.style.transform = 'perspective(900px) rotateY(' + (px * 9) + 'deg) rotateX(' + (-py * 8) + 'deg) translateY(-5px) scale(1.012)';
      }, {passive:true});
      function resetCard(){ card.style.transform = ''; }
      card.addEventListener('pointerleave', resetCard, {passive:true});
      card.addEventListener('pointerup', function(){ setTimeout(resetCard, 350); }, {passive:true});
      card.addEventListener('pointercancel', resetCard, {passive:true});
    });
  }

  // Scroll parallax: phone drifts slower than the page
  var phoneWrap = document.querySelector('.phone-wrap');
  if (phoneWrap && !reduced) {
    var ticking = false;
    window.addEventListener('scroll', function(){
      if (ticking) return; ticking = true;
      requestAnimationFrame(function(){
        var y = window.scrollY;
        if (y < window.innerHeight) phoneWrap.style.transform = 'translateY(' + (y * 0.07) + 'px)';
        ticking = false;
      });
    }, {passive:true});
  }

  // Scroll reveal
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll(
      'section .wrap > .eyebrow, section .wrap > h2, section .wrap > .lede,' +
      ' .step, .flagship, .row, .tcard, .pcard, .comm-card, .about-grid > div, .final .wrap > *');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, {threshold: 0.1, rootMargin: '0px 0px -6% 0px'});
    targets.forEach(function(el, i){
      el.classList.add('reveal');
      if (el.matches('.step,.tcard,.pcard,.row')) el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(el);
    });
  }

  // Typing agent terminal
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
      (function typeLoop(){
        var cmd = commands[ci];
        pos += deleting ? -1 : 1;
        typed.textContent = cmd.slice(0, pos);
        var delay = deleting ? 26 : 52;
        if (!deleting && pos === cmd.length) { delay = 1900; deleting = true; }
        else if (deleting && pos === 0) { deleting = false; ci = (ci + 1) % commands.length; delay = 420; }
        setTimeout(typeLoop, document.hidden ? 900 : delay);
      })();
    }
  }
  // Liquid-glass specular highlight follows the pointer across buttons
  if (finePointer && !reduced) {
    document.querySelectorAll('.btn').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      }, {passive:true});
    });
  }

})();
