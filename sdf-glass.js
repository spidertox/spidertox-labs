/* SpiderTox Labs — 2D Signed Distance Field Smoked Optical Glass Engine
 * Clean vanilla implementation of 2D SDF primitives (sdCircle, sdCapsuleH,
 * sdRoundBox, polynomial smin) + damped harmonic springs rendered on Canvas.
 * Accessible DOM controls sit directly over the glass geometry so keyboard,
 * screen readers, SEO links, and reduced-motion fallbacks work natively.
 */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Math & 2D SDF primitives ---
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep(e0, e1, x) {
    if (x === undefined) { x = e0; e0 = 0; e1 = 1; }
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function seg(p, a, b) {
    return clamp((p - a) / (b - a), 0, 1);
  }
  function sdCircle(px, py, cx, cy, r) {
    var dx = px - cx, dy = py - cy;
    return Math.sqrt(dx * dx + dy * dy) - r;
  }
  function sdCapsuleH(px, py, cx, cy, w, h) {
    var r = h * 0.5;
    var hs = Math.max(0, w * 0.5 - r);
    var dx = Math.abs(px - cx) - hs;
    var dy = py - cy;
    if (dx < 0) dx = 0;
    return Math.sqrt(dx * dx + dy * dy) - r;
  }
  function sdRoundBox(px, py, cx, cy, bw, bh, r) {
    var qx = Math.abs(px - cx) - (bw * 0.5 - r);
    var qy = Math.abs(py - cy) - (bh * 0.5 - r);
    var ox = qx > 0 ? qx : 0;
    var oy = qy > 0 ? qy : 0;
    return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - r;
  }
  function smin(a, b, k) {
    if (k <= 0) return a < b ? a : b;
    var h = Math.max(k - Math.abs(a - b), 0) / k;
    return (a < b ? a : b) - h * h * k * 0.25;
  }

  // --- Damped harmonic spring ---
  function Spring(initial, stiffness, damping) {
    this.x = initial;
    this.v = 0;
    this.target = initial;
    this.stiffness = stiffness || 240;
    this.damping = damping || 22;
  }
  Spring.prototype.step = function (dt) {
    dt = Math.min(dt, 0.04);
    var force = (this.target - this.x) * this.stiffness;
    var accel = force - this.v * this.damping;
    this.v += accel * dt;
    this.x += this.v * dt;
    return this.x;
  };
  Spring.prototype.settled = function () {
    return Math.abs(this.target - this.x) < 0.002 && Math.abs(this.v) < 0.004;
  };

  // --- Smoked optical glass SDF renderer ---
  function createGlassRenderer(canvas, width, height) {
    var ctx = canvas.getContext('2d');
    var scale = 1;
    var rw = Math.round(width * scale);
    var rh = Math.round(height * scale);
    canvas.width = rw;
    canvas.height = rh;
    var img = ctx.createImageData(rw, rh);
    var data = img.data;

    return {
      width: width,
      height: height,
      resize: function (w, h) {
        if (w === width && h === height) return;
        width = w;
        height = h;
        rw = Math.max(1, Math.round(w * scale));
        rh = Math.max(1, Math.round(h * scale));
        canvas.width = rw;
        canvas.height = rh;
        img = ctx.createImageData(rw, rh);
        data = img.data;
        this.width = w;
        this.height = h;
      },
      render: function (sdf, bounds, accentRgb, accentAmt, shadowOffY) {
        var ar = accentRgb ? accentRgb[0] : 182;
        var ag = accentRgb ? accentRgb[1] : 255;
        var ab = accentRgb ? accentRgb[2] : 59;
        var aAmt = accentAmt || 0;
        var shY = shadowOffY === undefined ? 8 : shadowOffY;

        // Clear buffer fast
        data.fill(0);

        var x0 = Math.max(0, Math.floor(bounds.x0));
        var y0 = Math.max(0, Math.floor(bounds.y0));
        var x1 = Math.min(rw - 1, Math.ceil(bounds.x1));
        var y1 = Math.min(rh - 1, Math.ceil(bounds.y1));

        // Normalized light directions (top-left key, bottom-right rim caustic)
        var l1x = -0.38, l1y = -0.82, l1z = 0.42;
        var l2x = 0.46, l2y = 0.72, l2z = 0.52;
        var eps = 1.4;

        for (var y = y0; y <= y1; y++) {
          var rowOffset = y * rw * 4;
          var py = y + 0.5;
          for (var x = x0; x <= x1; x++) {
            var px = x + 0.5;
            var d = sdf(px, py);

            if (d > 22) {
              // Check drop shadow offset
              var sd = sdf(px, py - shY);
              if (sd > 0 && sd < 24) {
                var shA = Math.exp(-sd * 0.145) * 0.42;
                var idxS = rowOffset + x * 4;
                data[idxS] = 4;
                data[idxS + 1] = 2;
                data[idxS + 2] = 9;
                data[idxS + 3] = Math.round(shA * 255);
              }
              continue;
            }

            var idx = rowOffset + x * 4;

            if (d > 1.25) {
              var sOut = sdf(px, py - shY);
              var sAlpha = Math.exp(-Math.max(0, sOut) * 0.145) * 0.46;
              var glow = Math.exp(-d * 0.18) * 0.22 * aAmt;
              var oa = clamp(sAlpha + glow, 0, 1);
              data[idx] = Math.round(ar * glow * 1.4 / (oa + 0.001));
              data[idx + 1] = Math.round(ag * glow * 1.4 / (oa + 0.001));
              data[idx + 2] = Math.round(ab * glow * 1.4 / (oa + 0.001));
              data[idx + 3] = Math.round(oa * 255);
              continue;
            }

            // Inside or AA edge of smoked optical glass
            var cov = clamp(0.5 - d / 1.35, 0, 1);
            var gx = sdf(px + eps, py) - sdf(px - eps, py);
            var gy = sdf(px, py + eps) - sdf(px, py - eps);
            var glen = Math.sqrt(gx * gx + gy * gy) || 1;
            var depth = Math.max(0, -d);

            // Curved meniscus normal tilts steeply near boundary, flat in interior
            var bevelSlope = Math.exp(-depth * 0.155);
            var nx = (gx / glen) * bevelSlope * 0.92;
            var ny = (gy / glen) * bevelSlope * 0.92;
            var nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));

            var ndl1 = Math.max(0, nx * l1x + ny * l1y + nz * l1z);
            var ndl2 = Math.max(0, nx * l2x + ny * l2y + nz * l2z);
            var fres = Math.pow(1 - nz, 1.55) * 0.9 + Math.exp(-depth * 0.85) * 0.55;
            var spec = Math.pow(ndl1, 10) * 0.72 * bevelSlope;
            var rimEdge = Math.exp(-Math.abs(d) * 0.95);
            var innerCaustic = Math.exp(-depth * 0.11) * (0.28 + 0.72 * ndl2) * aAmt;

            // Deep smoked obsidian-indigo optical body
            var bodyR = 16 + bevelSlope * 14;
            var bodyG = 13 + bevelSlope * 12;
            var bodyB = 28 + bevelSlope * 20;

            // Top-left cool ice refraction + subtle bottom-right violet/accent caustic
            var r = bodyR + fres * (84 + ndl1 * 115) + spec * 215 + rimEdge * (105 + ndl1 * 110) + innerCaustic * ar * 0.62;
            var g = bodyG + fres * (82 + ndl1 * 112) + spec * 212 + rimEdge * (102 + ndl1 * 108) + innerCaustic * ag * 0.62;
            var b = bodyB + fres * (112 + ndl1 * 118) + spec * 230 + rimEdge * (138 + ndl1 * 110) + innerCaustic * ab * 0.62;

            var alpha = cov * lerp(0.84, 0.96, bevelSlope);
            data[idx] = clamp(Math.round(r), 0, 255);
            data[idx + 1] = clamp(Math.round(g), 0, 255);
            data[idx + 2] = clamp(Math.round(b), 0, 255);
            data[idx + 3] = clamp(Math.round(alpha * 255), 0, 255);
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    };
  }

  // --- Widget 1: Live Search SDF Optical Glass Bar with rising "✓ N found" bud ---
  function initSearchBud() {
    var root = document.getElementById('search-sdf');
    if (!root) return;
    var canvas = root.querySelector('.sdf-canvas');
    var toggleBtn = root.querySelector('.search-orb-btn');
    var input = root.querySelector('.search-sdf-input');
    var clearBtn = root.querySelector('.search-sdf-clear');
    var budEl = root.querySelector('.search-bud-pill');
    var budText = root.querySelector('.search-bud-text');
    var budIco = root.querySelector('.search-bud-ico');
    var emptyState = document.getElementById('repo-empty');
    var emptyReset = document.getElementById('repo-empty-reset');
    var filterStatus = document.getElementById('filter-status');
    var cards = Array.prototype.slice.call(document.querySelectorAll('#repo-grid .repo'));

    var W = 320, H = 108;
    var BASE_Y = 78;
    var BASE_H = 44;
    var isOpen = false;
    var query = '';
    var matchCount = cards.length;
    var openSpr = new Spring(0, 250, 23);
    var budSpr = new Spring(0, 220, 20);
    var rafId = null;
    var lastTime = 0;

    var renderer = (!reduced && canvas) ? createGlassRenderer(canvas, W, H) : null;

    function measureWidth() {
      var rect = root.getBoundingClientRect();
      W = clamp(Math.round(rect.width || 320), 260, 340);
      if (renderer) renderer.resize(W, H);
    }

    function applyFilter() {
      var q = query.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var catOk = card.getAttribute('data-cat-match') !== 'false';
        var text = (card.textContent || '').toLowerCase();
        var qOk = !q || text.indexOf(q) !== -1;
        card.setAttribute('data-search-match', qOk ? 'true' : 'false');
        var visible = catOk && qOk;
        card.hidden = !visible;
        if (visible) {
          shown++;
          card.classList.add('in');
        }
      });
      matchCount = shown;
      if (budText) budText.textContent = shown + ' found';
      if (budEl) budEl.classList.toggle('is-zero', shown === 0);
      if (budIco) budIco.setAttribute('data-state', shown === 0 ? 'zero' : 'ok');
      if (emptyState) emptyState.hidden = shown !== 0;
      if (filterStatus) {
        filterStatus.textContent = 'Showing ' + shown + (shown === 1 ? ' repository' : ' repositories');
      }
      if (isOpen && q.length > 0) {
        budSpr.target = 1;
      } else {
        budSpr.target = isOpen ? 0.92 : 0;
      }
      kick();
    }

    function drawFrame(now) {
      rafId = null;
      var dt = lastTime ? (now - lastTime) / 1000 : 0.016;
      lastTime = now;

      var op = clamp(openSpr.step(dt), -0.05, 1.12);
      var bud = clamp(budSpr.step(dt), 0, 1.15);
      var opC = clamp(op, 0, 1);

      var cx = W * 0.5;
      var w = lerp(46, W - 20, op);
      var h = BASE_H;
      var budW = 104;
      var budH = 28;
      var budY = lerp(BASE_Y - 4, BASE_Y - 50, bud);
      var budK = lerp(26, 15, smoothstep(bud));

      // Align accessible DOM overlays cleanly with SDF geometry
      root.classList.toggle('is-open', isOpen);
      if (toggleBtn) {
        var iconX = lerp(cx, cx - w * 0.5 + 22, opC);
        toggleBtn.style.transform = 'translate(' + Math.round(iconX - 20) + 'px,' + Math.round(BASE_Y - 20) + 'px)';
      }
      if (input) {
        input.style.width = Math.max(0, Math.round(w - 78)) + 'px';
        input.style.transform = 'translate(' + Math.round(cx - w * 0.5 + 40) + 'px,' + Math.round(BASE_Y - 19) + 'px)';
        input.style.opacity = String(smoothstep(0.32, 0.85, opC));
      }
      if (clearBtn) {
        clearBtn.style.transform = 'translate(' + Math.round(cx + w * 0.5 - 38) + 'px,' + Math.round(BASE_Y - 17) + 'px)';
        clearBtn.style.opacity = String(smoothstep(0.45, 0.9, opC));
      }
      if (budEl) {
        budEl.style.transform = 'translate(' + Math.round(cx - budW * 0.5) + 'px,' + Math.round(budY - budH * 0.5) + 'px) scale(' + lerp(0.75, 1, clamp(bud, 0, 1)) + ')';
        budEl.style.opacity = String(smoothstep(0.28, 0.82, clamp(bud, 0, 1)));
      }

      if (renderer) {
        var accentRgb = matchCount === 0 ? [255, 118, 102] : [182, 255, 59];
        var accentAmt = lerp(0.18, matchCount === 0 ? 0.55 : 0.42, clamp(bud, 0, 1));
        var sdf = function (px, py) {
          var bar = sdCapsuleH(px, py, cx, BASE_Y, Math.max(h, w), h);
          if (bud <= 0.02) return bar;
          var chip = sdRoundBox(px, py, cx, budY, budW, budH, budH * 0.5);
          return smin(bar, chip, budK);
        };
        var bounds = {
          x0: cx - Math.max(w, budW) * 0.5 - 24,
          x1: cx + Math.max(w, budW) * 0.5 + 24,
          y0: Math.min(BASE_Y - h * 0.5, budY - budH * 0.5) - 20,
          y1: BASE_Y + h * 0.5 + 32
        };
        renderer.render(sdf, bounds, accentRgb, accentAmt, 7);
      }

      if (!openSpr.settled() || !budSpr.settled()) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        lastTime = 0;
      }
    }

    function kick() {
      if (reduced) {
        drawFrame(performance.now());
        return;
      }
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    function setOpen(next, focusInput) {
      isOpen = next;
      openSpr.target = next ? 1 : 0;
      budSpr.target = next ? (query.trim() ? 1 : 0.92) : 0;
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
      if (input) {
        input.tabIndex = next ? 0 : -1;
        if (next && focusInput) setTimeout(function () { input.focus(); }, 60);
      }
      if (clearBtn) clearBtn.tabIndex = next ? 0 : -1;
      kick();
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        if (!isOpen) setOpen(true, true);
        else if (input) input.focus();
      });
    }
    if (input) {
      input.addEventListener('input', function () {
        query = input.value;
        applyFilter();
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          if (query) { query = ''; input.value = ''; applyFilter(); }
          setOpen(false, false);
          if (toggleBtn) toggleBtn.focus();
        }
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (query) {
          query = '';
          if (input) { input.value = ''; input.focus(); }
          applyFilter();
        } else {
          setOpen(false, false);
          if (toggleBtn) toggleBtn.focus();
        }
      });
    }
    if (emptyReset) {
      emptyReset.addEventListener('click', function () {
        query = '';
        if (input) input.value = '';
        var allBtn = document.querySelector('.filter-pill[data-filter="all"]');
        if (allBtn) allBtn.click();
        else applyFilter();
      });
    }

    document.addEventListener('repo-filter-change', applyFilter);
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !isOpen && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '')) {
        var sec = document.getElementById('products');
        if (sec) {
          var r = sec.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            e.preventDefault();
            setOpen(true, true);
          }
        }
      }
    });

    window.addEventListener('resize', function () {
      measureWidth();
      kick();
    }, { passive: true });

    measureWidth();
    applyFilter();
    setOpen(false, false);
  }

  // --- Widget 2: Share Bloom SDF Optical Glass Hub (HN / DEV.to / Reddit / Copy) ---
  function initShareBloom() {
    var root = document.getElementById('bloom-sdf');
    if (!root) return;
    var canvas = root.querySelector('.sdf-canvas');
    var trigger = root.querySelector('.bloom-trigger');
    var triggerLabel = root.querySelector('.bloom-trigger-label');
    var sats = Array.prototype.slice.call(root.querySelectorAll('.bloom-sat'));
    var toast = root.querySelector('.bloom-toast');

    var W = 340, H = 196;
    var PILL_Y = 148;
    var BASE_W = 196, BASE_H = 48;
    var isOpen = false;
    var bloomSpr = new Spring(0, 210, 20);
    var rafId = null;
    var lastTime = 0;

    // 4 radial optical satellite targets fanning cleanly above the capsule
    var orbOffsets = [
      { dx: -116, dy: -66, r: 24 }, // HN
      { dx: -40,  dy: -94, r: 24 }, // DEV.to
      { dx: 40,   dy: -94, r: 24 }, // Reddit
      { dx: 116,  dy: -66, r: 24 }  // Copy
    ];

    var renderer = (!reduced && canvas) ? createGlassRenderer(canvas, W, H) : null;

    function measureWidth() {
      var rect = root.getBoundingClientRect();
      W = clamp(Math.round(rect.width || 340), 280, 360);
      var spread = clamp(W / 340, 0.84, 1.04);
      orbOffsets[0].dx = -114 * spread;
      orbOffsets[1].dx = -39 * spread;
      orbOffsets[2].dx = 39 * spread;
      orbOffsets[3].dx = 114 * spread;
      if (renderer) renderer.resize(W, H);
    }

    function drawFrame(now) {
      rafId = null;
      var dt = lastTime ? (now - lastTime) / 1000 : 0.016;
      lastTime = now;

      var p = clamp(bloomSpr.step(dt), 0, 1.12);
      var pC = clamp(p, 0, 1);
      var cx = W * 0.5;
      var w = lerp(BASE_W, 134, smoothstep(0, 0.8, pC));
      var k = lerp(34, 11, smoothstep(seg(pC, 0.35, 0.88)));

      root.classList.toggle('is-open', isOpen);
      if (trigger) {
        trigger.style.width = Math.round(w) + 'px';
        trigger.style.transform = 'translate(' + Math.round(cx - w * 0.5) + 'px,' + Math.round(PILL_Y - BASE_H * 0.5) + 'px)';
      }

      var orbs = [];
      for (var i = 0; i < orbOffsets.length; i++) {
        var stagger = clamp((p - i * 0.05) / 0.85, 0, 1.08);
        var stC = clamp(stagger, 0, 1);
        var o = orbOffsets[i];
        var ox = lerp(cx, cx + o.dx, stagger);
        var oy = lerp(PILL_Y, PILL_Y + o.dy, stagger);
        orbs.push({ ox: ox, oy: oy, r: o.r * lerp(0.55, 1, stC), p: stC, k: k });

        var el = sats[i];
        if (el) {
          el.style.transform = 'translate(' + Math.round(ox - o.r) + 'px,' + Math.round(oy - o.r) + 'px) scale(' + lerp(0.5, 1, stC) + ')';
          el.style.opacity = String(smoothstep(0.28, 0.85, stC));
        }
      }

      if (renderer) {
        var sdf = function (px, py) {
          var d = sdCapsuleH(px, py, cx, PILL_Y, w, BASE_H);
          for (var j = 0; j < orbs.length; j++) {
            var ob = orbs[j];
            if (ob.p > 0.03) {
              d = smin(d, sdCircle(px, py, ob.ox, ob.oy, ob.r), ob.k);
            }
          }
          return d;
        };
        var bounds = {
          x0: cx - (isOpen || pC > 0.02 ? 156 : w * 0.5 + 26),
          x1: cx + (isOpen || pC > 0.02 ? 156 : w * 0.5 + 26),
          y0: Math.max(0, PILL_Y - (isOpen || pC > 0.02 ? 136 : BASE_H * 0.5 + 24)),
          y1: Math.min(H - 1, PILL_Y + BASE_H * 0.5 + 28)
        };
        renderer.render(sdf, bounds, [182, 255, 59], lerp(0.14, 0.36, pC), 8);
      }

      if (!bloomSpr.settled()) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        lastTime = 0;
      }
    }

    function kick() {
      if (reduced) {
        drawFrame(performance.now());
        return;
      }
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    function setOpen(next) {
      isOpen = next;
      bloomSpr.target = next ? 1 : 0;
      if (trigger) trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
      if (triggerLabel) triggerLabel.textContent = next ? 'Close' : 'Share & follow';
      sats.forEach(function (el) {
        el.tabIndex = next ? 0 : -1;
        el.setAttribute('aria-hidden', next ? 'false' : 'true');
      });
      kick();
    }

    if (trigger) {
      trigger.addEventListener('click', function () {
        setOpen(!isOpen);
      });
    }
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        setOpen(false);
        if (trigger) trigger.focus();
      }
    });

    // Copy link satellite action
    var copySat = root.querySelector('[data-bloom-copy]');
    if (copySat) {
      copySat.addEventListener('click', function () {
        var url = window.location.href && window.location.href.indexOf('http') === 0
          ? window.location.href
          : 'https://github.com/spidertox/spidertox-labs';
        function showToast() {
          copySat.classList.add('copied');
          if (toast) toast.textContent = 'Link copied';
          clearTimeout(copySat._t);
          copySat._t = setTimeout(function () {
            copySat.classList.remove('copied');
            if (toast) toast.textContent = '';
          }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(showToast, showToast);
        } else {
          showToast();
        }
      });
    }

    window.addEventListener('resize', function () {
      measureWidth();
      kick();
    }, { passive: true });

    measureWidth();
    setOpen(false);
  }

  initSearchBud();
  initShareBloom();
})();
