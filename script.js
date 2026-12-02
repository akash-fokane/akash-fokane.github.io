(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- theme toggle ---------- */
  var root = document.documentElement;
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.dataset.theme = t;
    if (themeMeta) themeMeta.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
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

  /* ---------- tile glow: follows the cursor inside each tile (mouse only) ---------- */
  if (finePointer) {
    document.querySelectorAll('.tile').forEach(function (tile) {
      tile.addEventListener('pointermove', function (e) {
        var r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        tile.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }

  /* ---------- GitHub repo data (public API, no token) ---------- */
  function fetchRepo(full) {
    var key = 'gh:' + full;
    try {
      var cached = sessionStorage.getItem(key);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) {}
    return fetch('https://api.github.com/repos/' + full, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var repo = {
          description: d.description,
          language: d.language,
          stars: d.stargazers_count,
          pushed: d.pushed_at
        };
        try { sessionStorage.setItem(key, JSON.stringify(repo)); } catch (e) {}
        return repo;
      });
  }

  function timeAgo(iso) {
    var days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (days < 1) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return days + ' days ago';
    var months = Math.floor(days / 30);
    if (months < 12) return months + (months === 1 ? ' month ago' : ' months ago');
    var years = Math.floor(days / 365);
    return years + (years === 1 ? ' year ago' : ' years ago');
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  /* homepage: show "updated …" only for recently active repos */
  var ACTIVE_DAYS = 60;
  document.querySelectorAll('[data-repo-activity]').forEach(function (stack) {
    fetchRepo(stack.dataset.repoActivity).then(function (repo) {
      if (!repo.pushed) return;
      var days = (Date.now() - new Date(repo.pushed).getTime()) / 86400000;
      if (days <= ACTIVE_DAYS) {
        stack.appendChild(el('span', 'feat-updated', ' · updated ' + timeAgo(repo.pushed)));
      }
    }).catch(function () {});
  });

  /* ---------- expandable project entries ---------- */
  var featured = document.querySelector('.featured');
  if (featured) {
    featured.classList.add('js-collapsible');
    featured.querySelectorAll('.feat-card').forEach(function (card) {
      var btn = card.querySelector('.feat-toggle');
      var panel = card.querySelector('.feat-more');
      if (!btn || !panel) return;
      function set(open) {
        card.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open);
        panel.inert = !open;
      }
      set(false);
      // whole tile toggles, except clicks on links or while selecting text
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        if (String(window.getSelection())) return;
        set(!card.classList.contains('open'));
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
