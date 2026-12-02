(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- theme toggle ---------- */
  var root = document.documentElement;
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.dataset.theme = t;
    if (themeMeta) themeMeta.setAttribute('content', t === 'light' ? '#f7f7f4' : '#111113');
  }
  applyTheme(root.dataset.theme || 'dark');
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  });

  /* ---------- active nav link ---------- */
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('#sbNav a, #mobileNav a');
  function setActive(id) {
    navLinks.forEach(function (a) { a.classList.toggle('active', a.dataset.target === id); });
  }
  var navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { setActive(entry.target.id); }
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  sections.forEach(function (s) { navObserver.observe(s); });

  /* ---------- staggered reveal ---------- */
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty('--i', i);
    });
  });
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });

  /* ---------- scroll progress ---------- */
  var progress = document.getElementById('progress');
  var ticking = false;
  function updateProgress() {
    if (!progress) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = 'scaleX(' + p + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------- typed role ---------- */
  var typed = document.getElementById('typed');
  if (typed && !reduceMotion) {
    var text = typed.dataset.text;
    var idx = 0;
    typed.textContent = '';
    setTimeout(function step() {
      typed.textContent = text.slice(0, ++idx);
      if (idx < text.length) { setTimeout(step, 45 + Math.random() * 55); }
    }, 500);
  }

  /* ---------- hex scramble on nav hover ---------- */
  var HEX = '0123456789ABCDEF';
  function scramble(el) {
    if (el._scrambling) return;
    el._scrambling = true;
    var original = el.dataset.text || (el.dataset.text = el.textContent);
    var frame = 0;
    var total = original.length * 2 + 4;
    (function tick() {
      var out = '';
      for (var i = 0; i < original.length; i++) {
        out += (i < (frame - 4) / 2 || original[i] === ' ')
          ? original[i]
          : HEX[Math.floor(Math.random() * 16)];
      }
      el.textContent = out;
      if (++frame <= total) { setTimeout(tick, 28); }
      else { el.textContent = original; el._scrambling = false; }
    })();
  }
  if (!reduceMotion) {
    document.querySelectorAll('.sb-nav a').forEach(function (a) {
      var label = a.querySelector('.label');
      a.addEventListener('mouseenter', function () { scramble(label); });
    });
  }

  /* ---------- cursor glow + card spotlight (mouse only) ---------- */
  var glowEl = document.getElementById('cursorGlow');
  if (finePointer && glowEl) {
    var glow = glowEl;
    var gx = 0, gy = 0, tx = 0, ty = 0, glowRunning = false;
    function animateGlow() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) {
        requestAnimationFrame(animateGlow);
      } else { glowRunning = false; }
    }
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add('on');
      if (reduceMotion) { gx = tx; gy = ty; glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)'; return; }
      if (!glowRunning) { glowRunning = true; requestAnimationFrame(animateGlow); }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { glow.classList.remove('on'); });

    document.querySelectorAll('.feat-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- copy email ---------- */
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.dataset.email).then(function () {
        copyBtn.textContent = 'copied ✓';
        copyBtn.classList.add('done');
        setTimeout(function () {
          copyBtn.textContent = 'copy';
          copyBtn.classList.remove('done');
        }, 1600);
      });
    });
  } else if (copyBtn) {
    copyBtn.hidden = true;
  }
})();
