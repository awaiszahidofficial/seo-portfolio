(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme');
  function currentTheme() {
    return doc.getAttribute('data-theme') || 'light';
  }
  function updateMeta(t) {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#faf9ff' : '#0a0912');
  }
  updateMeta(currentTheme());
  themeBtn.addEventListener('click', function () {
    var next = currentTheme() === 'light' ? 'dark' : 'light';
    doc.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    updateMeta(next);
  });

  /* ---------- Mobile menu ---------- */
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  function closeMenu() { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Chart bars grow when scrolled into view ---------- */
  var bars = document.querySelectorAll('.bars');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.35 });
    bars.forEach(function (b) { io.observe(b); });
  } else {
    bars.forEach(function (b) { b.classList.add('in'); });
  }

  /* ---------- Highlight current section in the nav ---------- */
  var links = Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]'));
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (l) { l.classList.remove('active'); });
          if (!map[en.target.id].classList.contains('btn')) map[en.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  /* ---------- Service links preselect the contact form ---------- */
  var select = document.getElementById('service');
  document.querySelectorAll('[data-service]').forEach(function (a) {
    a.addEventListener('click', function () { select.value = a.getAttribute('data-service'); });
  });

  /* Contact form */
  var form = document.getElementById('form');
  var status = document.getElementById('status');
  var whatsapp = document.getElementById('whatsapp');

  function setStatus(msg, cls) { status.textContent = msg; status.className = 'status' + (cls ? ' ' + cls : ''); }

  function openWhatsApp(data) {
    var body = encodeURIComponent(
      'Name: ' + data.get('name') +
      '\nEmail: ' + data.get('email') +
      '\nBusiness: ' + (data.get('business') || '-') +
      '\nService: ' + data.get('service') +
      '\n\n' + data.get('message'));
    window.open(whatsapp.href + '?text=' + body, '_blank', 'noopener,noreferrer');
    setStatus('Review your message in WhatsApp and tap Send.', 'ok');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = false;
    form.querySelectorAll('[required]').forEach(function (f) {
      var invalid = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.toggle('err', invalid);
      if (invalid) bad = true;
    });
    if (bad) { setStatus('Please fill in your name, a valid email and a message.', 'bad'); return; }

    var data = new FormData(form);
    if (data.get('_gotcha')) return; /* spam trap */
    openWhatsApp(data);
  });

  /* ---------- Optional console screenshots ----------
     For each card, try assets/<name>.png/.jpg/.jpeg/.webp. The block stays hidden if none exists. */
  document.querySelectorAll('.shot[data-base]').forEach(function (box) {
    var base = box.getAttribute('data-base');
    var img = box.querySelector('img');
    var exts = ['png', 'jpg', 'jpeg', 'webp'];
    var i = 0;
    function next() {
      if (i >= exts.length) return;
      var url = base + '.' + exts[i++];
      var probe = new Image();
      probe.onload = function () { img.src = url; box.href = url; box.hidden = false; };
      probe.onerror = next;
      probe.src = url;
    }
    next();
  });

  /* ---------- Footer year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

/* Animate each group as it enters the viewport. Content stays visible without JS. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const tiles = hero.querySelectorAll('.float');
  hero.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return;
    const bounds = hero.getBoundingClientRect();
    tiles.forEach((tile, index) => {
      const depth = index ? 36 : -32;
      tile.style.setProperty('--x', (event.clientX - bounds.left - bounds.width / 2) / bounds.width * depth + 'px');
      tile.style.setProperty('--y', (event.clientY - bounds.top - bounds.height / 2) / bounds.height * depth + 'px');
    });
  });
  hero.addEventListener('pointerleave', () => {
    tiles.forEach(tile => {
      tile.style.removeProperty('--x');
      tile.style.removeProperty('--y');
    });
  });

  function count(label) {
    const original = label.textContent;
    const target = parseFloat(original.replaceAll(',', ''));
    const suffix = original.match(/[k%]$/)?.[0] || '';
    const digits = original.match(/\.(\d+)/)?.[1].length || 0;
    const start = performance.now();
    label.setAttribute('aria-label', original);
    function frame(now) {
      const t = Math.max(0, (now - start) / 1250);
      if (t >= 1 || reduced.matches) {
        label.textContent = original;
        return;
      }
      const value = target * (1 - (1 - t) ** 3);
      label.textContent = value.toLocaleString('en-US', { maximumFractionDigits: digits }) + suffix;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (!('IntersectionObserver' in window)) return;
  // Pause offscreen effects without hiding or transforming the card contents.
  const cardObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  });
  document.querySelectorAll('.client').forEach(card => cardObserver.observe(card));

  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        entry.target.classList.remove('appearing');
        continue;
      }
      const element = entry.target;

      if (reduced.matches) continue;
      element.style.setProperty('--delay', delay + 'ms');
      element.classList.add('appearing');
      delay = Math.min(delay + 85, 340);
      if (element.matches('.stat') && !element.dataset.counted) {
        element.dataset.counted = 'true';
        count(element.querySelector('b'));
      }
    }
  });
  document.querySelectorAll('.stat, .sec h2, .prose p, .svc, .steps li, .why li, .faq details, .contact form, .logos, .cl, .svc-body li, form label')
    .forEach(element => observer.observe(element));
})();




/* Hero choreography and pointer feedback */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const heading = hero.querySelector('h1');
  let order = 0;
  for (const line of heading.children) {
    const node = line.firstChild;
    const parts = node.textContent.split(/(\s+)/).map(word => {
      if (!word.trim()) return word;
      const part = document.createElement('i');
      part.textContent = word;
      part.style.setProperty('--order', order++);
      return part;
    });
    node.replaceWith(...parts);
  }
  heading.querySelector('em').style.setProperty('--order', order);
  const streak = document.createElement('div');
  streak.className = 'streak';
  streak.setAttribute('aria-hidden', 'true');
  hero.querySelector('.id-card').prepend(streak);

  document.querySelectorAll('.client, .steps li, .svc, .btn, .stat').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--mx', x * 100 + '%');
      card.style.setProperty('--my', y * 100 + '%');
      if (card.matches('.btn')) {
        card.style.translate = (x - .5) * 16 + 'px ' + (y - .5) * 10 + 'px';
      } else if (card.matches('.steps li')) {
        const angle = 10;
        card.style.transform = 'perspective(1100px) translateY(-6px) rotateX(' +
          (.5 - y) * angle + 'deg) rotateY(' + (x - .5) * angle + 'deg)';
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('transform');
      card.style.removeProperty('translate');
    });
  });

  // Layered waves with points of light travelling along the curves.
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'waves';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.IntersectionObserver) return;
  let width, height, frame, last = 0, visible = false;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  function render(now) {
    frame = requestAnimationFrame(render);
    if (now - last < 30) return;
    last = now;
    const t = now / 1000;
    const mobile = width <= 760;
    const color = document.documentElement.dataset.theme === 'dark' ? '185,145,255' : '114,59,223';
    ctx.clearRect(0, 0, width, height);
    const wave = (x, j) => height * (mobile ? .76 : .69) +
      (mobile ? 44 : 86) * Math.sin(x * 7 - t * .68 + j * .084) +
      34 * Math.sin(x * 11 + t * .82 - j * .06) + (j - 10) * 4;
    for (let j = 0; j < 21; j++) {
      ctx.beginPath();
      for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, wave(x / width, j));
      ctx.lineWidth = j === 10 ? 1.7 : .8;
      ctx.strokeStyle = 'rgba(' + color + ',' + (j === 10 ? .74 : .23) + ')';
      ctx.stroke();
      const x = (t * (.075 + j * .003) + j * .617) % 1;
      ctx.fillStyle = 'rgba(' + color + ',.95)';
      ctx.beginPath();
      ctx.arc(x * width, wave(x, j), j % 3 ? 1.7 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let j = 0; j < 65; j++) {
      const x = ((j * .618 + t * .006) % 1) * width;
      const y = (1 - (j * .263 + t * .038) % 1) * height;
      const r = 1.4 + 1.1 * Math.cos(j + t * 2);
      ctx.fillStyle = 'rgba(' + color + ',.8)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(render);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
