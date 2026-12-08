(() => {
'use strict';
const doc = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
let accRGB = '255,107,74'; // current accent as "r,g,b" (updated by the colour picker)
const readAccent = () => { accRGB = getComputedStyle(doc).getPropertyValue('--acc-rgb').trim() || accRGB; };
readAccent();
addEventListener('accentchange', readAccent);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// run after the browser has painted, so start-up code never forces an early full-page layout
const afterPaint = fn => requestAnimationFrame(() => setTimeout(fn, 0));

/* ---------- preloader (always gone in under 1 second) ---------- */
const loader = $('#loader');
const start = performance.now();
let ready = false;
const hideLoader = () => {
  if (ready) return; ready = true;
  loader && loader.classList.add('done');
  doc.classList.add('ready');
  setTimeout(() => loader && loader.remove(), 600);
};
if (reduce) hideLoader();
else {
  const done = () => setTimeout(hideLoader, Math.max(0, 450 - (performance.now() - start)));
  if (document.readyState === 'complete') done(); else addEventListener('load', done, { once: true });
  setTimeout(hideLoader, 850); // hard cap: never wait on slow fonts or images
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- lightbox (certificates + screenshot galleries) ---------- */
let lb = null, lbItems = [], lbIndex = 0, lbReturn = null;
function buildLightbox() {
  lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Image viewer');
  lb.innerHTML = '<button class="lb-btn lb-close" type="button" aria-label="Close">✕</button>' +
    '<button class="lb-btn lb-prev" type="button" aria-label="Previous image">←</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="lb-btn lb-next" type="button" aria-label="Next image">→</button>';
  document.body.appendChild(lb);
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  $('.lb-close', lb).addEventListener('click', closeLightbox);
  $('.lb-prev', lb).addEventListener('click', () => showLightbox(lbIndex - 1));
  $('.lb-next', lb).addEventListener('click', () => showLightbox(lbIndex + 1));
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
    else if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
    else if (e.key === 'Tab') { // keep focus inside the viewer
      const f = $$('button:not([hidden])', lb), i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
}
function showLightbox(i) {
  lbIndex = (i + lbItems.length) % lbItems.length;
  const it = lbItems[lbIndex], img = $('img', lb);
  img.src = it.src; img.alt = it.caption || '';
  $('figcaption', lb).textContent = it.caption || '';
  lb.classList.toggle('lb-doc', !!it.doc); lb.scrollTop = 0; // tall document pages scroll inside the viewer
  const many = lbItems.length > 1;
  $('.lb-prev', lb).hidden = !many; $('.lb-next', lb).hidden = !many;
}
function openLightbox(items, i = 0) {
  if (!items.length) return;
  if (!lb) buildLightbox();
  lbItems = items; lbReturn = document.activeElement;
  showLightbox(i);
  lb.classList.add('open'); doc.classList.add('lb-lock');
  setTimeout(() => $('.lb-close', lb).focus(), 30);
}
function closeLightbox() {
  lb.classList.remove('open'); doc.classList.remove('lb-lock');
  lbReturn && lbReturn.focus && lbReturn.focus();
}

/* ---------- certificates (data lives in js/certificates.js) ---------- */
const certGrid = $('#cert-grid');
if (certGrid && Array.isArray(window.CERTIFICATES)) {
  const ribbon = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" style="stroke:var(--acc)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 13.8L7 22l5-3 5 3-1.5-8.2"/><path d="M9.5 9l1.7 1.7L14.8 7"/></svg>';
  certGrid.innerHTML = window.CERTIFICATES.map((c, i) => `
    <article class="cert-card glass rv" data-i="${i}">
      <div class="cert-thumb">
        <div class="ph">${ribbon}<span>Certificate image coming soon</span><code>${esc(c.image || '')}</code></div>
        ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.title)} certificate" width="${c.width || 1600}" height="${c.height || 1200}" loading="lazy" decoding="async">` : ''}
      </div>
      <div class="cert-info">
        ${c.logo ? `<img class="cert-logo" src="${esc(c.logo)}" alt="${esc(c.logoAlt || '')}" width="${c.logoWidth || 300}" height="${c.logoHeight || 100}" loading="lazy" decoding="async">` : ''}
        <h3>${esc(c.title)}</h3>
        <div class="cert-issuer">${esc(c.issuer || '')}</div>
        <div class="cert-date">${esc(c.date || '')}</div>
        <div class="cert-actions">
          <button class="btn sm p cert-view" type="button">View</button>
          ${c.pdf ? `<a class="pl" href="${esc(c.pdf)}" target="_blank" rel="noopener">PDF ↗</a>` : ''}
        </div>
      </div>
    </article>`).join('');
  const certOk = new Set(), tall = new Set(); // tall = portrait certificates, shown wide and scrollable in the viewer
  $$('.cert-card', certGrid).forEach(card => {
    const i = +card.dataset.i, c = window.CERTIFICATES[i], img = $('.cert-thumb img', card), btn = $('.cert-view', card);
    if (img) {
      const ok = () => { if (img.naturalWidth) { certOk.add(i); if (img.naturalHeight > img.naturalWidth) tall.add(i); } };
      img.addEventListener('load', ok); if (img.complete) ok();
      img.addEventListener('error', () => img.remove());
    }
    const logo = $('.cert-logo', card);
    if (logo) logo.addEventListener('error', () => logo.remove());
    btn.addEventListener('click', () => {
      if (certOk.has(i)) {
        const list = [...certOk].sort((a, b) => a - b);
        openLightbox(list.map(k => ({ src: window.CERTIFICATES[k].image, caption: `${window.CERTIFICATES[k].title} · ${window.CERTIFICATES[k].issuer}`, doc: tall.has(k) })), list.indexOf(i));
      } else if (img && !img.complete) {
        img.loading = 'eager'; // not loaded yet: load it, then open
        img.addEventListener('load', () => btn.click(), { once: true });
      } else if (c.pdf) {
        open(c.pdf, '_blank', 'noopener'); // image missing: fall back to the PDF
      }
    });
    $('.cert-thumb', card).addEventListener('click', () => btn.click());
  });
}

/* ---------- screenshot galleries (case-study pages) ---------- */
$$('.gallery').forEach(g => {
  const track = $('.g-track', g), prev = $('.g-prev', g), next = $('.g-next', g);
  const shots = $$('.shot', g);
  shots.forEach(s => {
    const img = $('img', s), zoom = $('.zoom', s);
    if (!img) return;
    img.addEventListener('error', () => zoom.remove()); // missing file: leave the placeholder showing
    if (img.complete && !img.naturalWidth && img.getAttribute('src')) zoom.remove();
    zoom.addEventListener('click', () => {
      const live = shots.filter(x => $('.zoom', x));
      openLightbox(live.map(x => ({ src: $('img', x).currentSrc || $('img', x).src, caption: $('figcaption', x)?.textContent || '', doc: x.classList.contains('doc') })), live.indexOf(s));
    });
  });
  const step = () => (shots[0] ? shots[0].getBoundingClientRect().width + 18 : track.clientWidth);
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= max;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
  track.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  afterPaint(update);
});

/* ---------- demo video: only shown when the file exists ---------- */
$$('.vid-block').forEach(block => {
  const v = $('video', block), src = v && (v.dataset.src || v.getAttribute('src'));
  if (!src) return;
  fetch(src, { method: 'HEAD' }).then(r => {
    if (!r.ok) return;
    if (!v.getAttribute('src')) v.src = src;
    block.hidden = false;
  }).catch(() => {});
});

/* ---------- contact form → /api/contact (Vercel function + Resend) ---------- */
const form = $('#cform');
if (form) {
  const status = $('#cf-status');
  const fields = {
    name: { el: $('#cf-name'), check: v => v.length >= 2 || 'Please enter your name.' },
    email: { el: $('#cf-email'), check: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Please enter a valid email address.' },
    message: { el: $('#cf-msg'), check: v => v.length >= 10 || 'Please write a message of at least 10 characters.' }
  };
  const setErr = (f, msg) => {
    const wrap = f.el.closest('.field'), err = $('.err', wrap);
    wrap.classList.remove('bad'); void wrap.offsetWidth; // restart the shake animation
    if (msg) wrap.classList.add('bad');
    err.textContent = msg || '';
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    msg ? f.el.setAttribute('aria-describedby', err.id) : f.el.removeAttribute('aria-describedby');
  };
  const validate = f => { const r = f.check(f.el.value.trim()); setErr(f, r === true ? '' : r); return r === true; };
  Object.values(fields).forEach(f => f.el.addEventListener('blur', () => { if (f.el.value) validate(f); }));
  Object.values(fields).forEach(f => f.el.addEventListener('input', () => { if (f.el.closest('.field').classList.contains('bad')) validate(f); }));
  const show = (type, html) => { status.className = 'form-status'; void status.offsetWidth; status.className = `form-status show ${type}`; status.innerHTML = html; };
  const tick = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3ddc84" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" opacity=".35"/><path class="draw" d="M7 12.5l3.2 3.2L17 9"/></svg>';
  const cross = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ff8a8a" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10" opacity=".35"/><path class="draw" d="M9 9l6 6M15 9l-6 6"/></svg>';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const okAll = Object.values(fields).map(validate).every(Boolean);
    if (!okAll) { Object.values(fields).find(f => f.el.getAttribute('aria-invalid') === 'true').el.focus(); return; }
    form.classList.add('sending'); status.className = 'form-status';
    const body = { name: fields.name.el.value.trim(), email: fields.email.el.value.trim(), message: fields.message.el.value.trim(), company: $('#cf-company').value };
    try {
      const res = await fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.status === 404 || res.status === 405) { // no form backend on this host: open the email app with the message filled in
        location.href = 'mailto:aryan2004bhopal@gmail.com?subject=' + encodeURIComponent('Portfolio enquiry from ' + body.name) + '&body=' + encodeURIComponent(body.message + '\n\n' + body.name + ' · ' + body.email);
        show('ok', `${tick}<span><b>Almost there!</b> Your email app should open with the message ready. Just press send.</span>`);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Request failed');
      form.reset(); Object.values(fields).forEach(f => setErr(f, ''));
      show('ok', `${tick}<span><b>Message sent!</b> Thanks, ${esc(body.name.split(' ')[0])} – I'll reply to ${esc(body.email)} soon.</span>`);
    } catch (err) {
      show('fail', `${cross}<span><b>Sorry, that didn't send.</b> Please try again, or email me directly at <a href="mailto:aryan2004bhopal@gmail.com">aryan2004bhopal@gmail.com</a>.</span>`);
    } finally {
      form.classList.remove('sending');
    }
  });
}

/* ---------- hero name: letter-by-letter, then shimmer ---------- */
const title = $('#title');
if (title && !reduce) {
  title.classList.add('splitting');
  let i = 0;
  const words = $$('.w', title);
  words.forEach(w => {
    const text = w.textContent; w.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; s.style.setProperty('--i', i++);
      w.appendChild(s);
    }
  });
  // when the last letter lands, put "Shrivastava" back as plain text so the gradient shimmer can run across it
  const last = $$('.ch', title).pop();
  last && last.addEventListener('animationend', () => {
    $$('.w', title).forEach(w => { w.textContent = w.textContent; });
    title.classList.remove('splitting');
  }, { once: true });
}

/* ---------- typing roles ---------- */
const roles = ['Software Developer', 'Python Developer', 'Next.js Developer', 'Full-Stack Builder', 'Performance Marketer'];
const roleEl = $('#role');
if (roleEl && !reduce) {
  let ri = 0, ci = roles[0].length, del = true;
  const tick = () => {
    const w = roles[ri]; ci += del ? -1 : 1; roleEl.textContent = w.slice(0, ci);
    let t = del ? 40 : 80;
    if (!del && ci === w.length) { del = true; t = 1800; }
    else if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; t = 300; }
    setTimeout(tick, t);
  };
  setTimeout(tick, 2200);
}

/* ---------- code editor typing ---------- */
const seg = [['class ','k'],['Aryan','c'],[':\n',''],['    role = ',''],['"Support Software Developer"\n','s'],['    company = ',''],['"Skytec Global"\n','s'],['    based_in = ',''],['"Mumbai (on-site)"\n','s'],['    hometown = ',''],['"Indore, MP"\n','s'],['    stack = [',''],['"Python"','s'],[', ',''],['"Next.js"','s'],[', ',''],['"React.js"','s'],[', ',''],['"Node.js"','s'],[']\n\n',''],['    ',''],['def ','k'],['build','f'],['(self, idea):\n',''],['        ',''],['# payments, APIs, real users\n','m'],['        ',''],['return ','k'],['ship','f'],['(idea)\n\n',''],['print','f'],['(Aryan().build(',''],['"your next product"','s'],['))','']];
const code = $('#code');
const render = n => { let left = n, out = ''; for (const [t, c] of seg) { if (left <= 0) break; const p = t.slice(0, left); left -= p.length; out += c ? `<span class="${c}">${esc(p)}</span>` : esc(p); } return out; };
const total = seg.reduce((a, [t]) => a + t.length, 0);
if (code) {
  if (reduce) code.innerHTML = render(total);
  else {
    let n = 0, onScreen = true, waiting = false;
    const step = () => {
      if (!onScreen || document.hidden) { waiting = true; return; }
      n = Math.min(total, n + 3); code.innerHTML = render(n) + '<span class="cur"></span>';
      if (n < total) setTimeout(step, 70); else setTimeout(() => { n = 0; step(); }, 6000);
    };
    const resume = () => { if (waiting && onScreen && !document.hidden) { waiting = false; step(); } };
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; resume(); }).observe(code);
    document.addEventListener('visibilitychange', resume);
    setTimeout(step, 1400);
  }
}

/* ---------- particle network in the hero ---------- */
const hero = $('.hero'), cv = $('#net');
if (hero && cv && cv.getContext) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, pts = [], visible = true, raf = 0;
  const mouse = { x: 0, y: 0, on: false };
  const LINK = 130, MOUSE_R = 180;
  const make = () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .45, vy: (Math.random() - .5) * .45, r: Math.random() * 1.4 + .8, c: Math.random() < .22 ? 1 : 0 });
  const size = () => {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(W < 640 ? 20 : 50, (W * H) / 24000));
    while (pts.length < want) pts.push(make());
    pts.length = want;
    pts.forEach(p => { p.x = Math.min(p.x, W); p.y = Math.min(p.y, H); });
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!reduce) {
        if (mouse.on) { // gentle pull towards the cursor
          const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
          if (d < MOUSE_R && d > 1) { p.x += dx / d * .35; p.y += dy / d * .35; }
        }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          ctx.strokeStyle = `rgba(124,196,255,${(1 - Math.sqrt(d2) / LINK) * .11})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse.on) {
        const d = Math.hypot(mouse.x - a.x, mouse.y - a.y);
        if (d < MOUSE_R) {
          ctx.strokeStyle = `rgba(${accRGB},${(1 - d / MOUSE_R) * .28})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
    for (const p of pts) {
      ctx.fillStyle = p.c ? `rgba(${accRGB},.5)` : 'rgba(124,196,255,.4)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  };
  const loop = () => { draw(); raf = requestAnimationFrame(loop); };
  // touch devices (phones, tablets) get a still network: saves battery and keeps the page fast
  const animate = !reduce && finePointer;
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (animate && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  afterPaint(() => {
    size(); draw();
    new ResizeObserver(() => { size(); draw(); }).observe(hero);
    // pause when the hero is off-screen or the tab is hidden
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
    document.addEventListener('visibilitychange', run);
  });
  hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; }, { passive: true });
  hero.addEventListener('pointerleave', () => { mouse.on = false; });
}

/* ---------- scroll reveal (headings slide up, cards fade in staggered) ---------- */
const io = new IntersectionObserver(es => {
  for (const e of es) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    io.unobserve(e.target);
    // clear the stagger delay afterwards so hover effects respond instantly
    setTimeout(() => { e.target.style.transitionDelay = ''; }, 1400);
  }
}, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
$$('.rv').forEach(el => {
  const sibs = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
  el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 90 + 'ms';
  io.observe(el);
});
$$('.h-rv, .fill-on').forEach(el => io.observe(el));

/* ---------- count-up numbers (Indian number format) ---------- */
const fmt = (n, dec) => n.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const counters = $$('[data-count]');
const show = (el, v) => { const d = +(el.dataset.dec || 0); el.textContent = (el.dataset.pre || '') + fmt(v, d) + (el.dataset.suf || ''); };
if (!reduce) {
  counters.forEach(el => show(el, 0));
  const co = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      const el = e.target, end = +el.dataset.count, d = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1600;
      co.unobserve(el);
      const f = now => {
        const k = Math.min(1, (now - t0) / dur), v = end * (1 - Math.pow(1 - k, 3));
        show(el, k < 1 ? (d ? v : Math.round(v)) : end);
        if (k < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }
  }, { threshold: .5 });
  counters.forEach(el => co.observe(el));
}

/* ---------- timeline fill ---------- */
const tl = $('#tl');
if (tl) {
  const tlo = new IntersectionObserver(es => { if (es[0].isIntersecting) { tl.querySelector('.fill').style.height = 'calc(100% - 12px)'; tlo.disconnect(); } }, { threshold: .25 });
  tlo.observe(tl);
}

/* ---------- 811 ticket flow: plays step by step when scrolled into view ---------- */
$$('.flow').forEach(f => {
  if (reduce) { f.classList.add('play'); return; }
  const fo = new IntersectionObserver(es => { if (es[0].isIntersecting) { f.classList.add('play'); fo.disconnect(); } }, { threshold: .5 });
  fo.observe(f);
});

/* ---------- nav, progress bar, back-to-top ring ---------- */
const bar = $('#bar'), nav = $('#nav'), toTop = $('.to-top'), ring = $('.tt-ring');
const RING = 2 * Math.PI * 23;
const navLinks = $$('.links a'), menuLinks = $$('.menu-links a');
// every section the menu panel lists (the top bar shows only some of them);
// only same-page links ("#about") can be highlighted, links to other pages ("../index.html#about") are skipped
const secs = menuLinks.map(a => { const h = a.getAttribute('href'); return h.startsWith('#') ? $(h) : null; });
// sections with no link of their own in the top bar light up the link they are reached from
const parentLink = { products: 'work' };
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = doc.scrollTop, max = doc.scrollHeight - doc.clientHeight, p = max > 0 ? y / max : 0;
  bar.style.width = p * 100 + '%';
  nav.classList.toggle('s', y > 10);
  toTop.classList.toggle('show', y > 500);
  ring.style.strokeDashoffset = RING * (1 - p);
  let cur = -1;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 160) cur = i; });
  if (max > 0 && y >= max - 4 && secs[secs.length - 1]) cur = secs.length - 1; // the last section is short: mark it once the page bottom is reached
  const id = cur >= 0 ? secs[cur].id : '';
  const topId = parentLink[id] || id;
  navLinks.forEach(a => a.classList.toggle('on', !!id && a.getAttribute('href') === '#' + topId));
  menuLinks.forEach((a, i) => a.classList.toggle('on', i === cur));
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
afterPaint(onScroll);
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

/* ---------- mobile menu ---------- */
const burger = $('.burger'), menu = $('#menu'), scrim = $('#scrim'), closeBtn = $('.menu-close');
const setMenu = open => {
  doc.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) { menu.removeAttribute('inert'); setTimeout(() => menuLinks[0].focus(), 80); }
  else { menu.setAttribute('inert', ''); }
};
burger.addEventListener('click', () => setMenu(true));
closeBtn.addEventListener('click', () => { setMenu(false); burger.focus(); });
scrim.addEventListener('click', () => setMenu(false));
$$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && doc.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
matchMedia('(min-width: 1201px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

/* ---------- copy buttons ---------- */
$$('.cp').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied ✓'; } catch (e) { b.textContent = 'Copy failed'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1800);
}));

/* ---------- mouse-only effects: cursor, glow, spotlight, tilt, magnetic buttons ---------- */
if (finePointer && !reduce) {
  doc.classList.add('has-cursor');
  const dot = $('.cursor-dot'), ringEl = $('.cursor-ring'), glow = $('#glow');
  let mx = -100, my = -100, rx = -100, ry = -100, followRaf = 0;
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px,${my}px)`;
    glow.style.left = mx + 'px'; glow.style.top = my + 'px';
    doc.classList.remove('cursor-hidden');
    doc.classList.toggle('in-nav', !!(e.target.closest && e.target.closest('nav, .menu')));
    if (!followRaf) followRaf = requestAnimationFrame(follow);
  }, { passive: true });
  document.addEventListener('pointerleave', () => doc.classList.add('cursor-hidden'));
  const follow = () => {
    rx += (mx - rx) * .18; ry += (my - ry) * .18; ringEl.style.transform = `translate(${rx}px,${ry}px)`;
    followRaf = Math.abs(mx - rx) + Math.abs(my - ry) > .3 ? requestAnimationFrame(follow) : 0;
  };
  const hoverSel = 'a, button, .chip, .mag';
  document.addEventListener('pointerover', e => { if (e.target.closest(hoverSel)) ringEl.classList.add('big'); });
  document.addEventListener('pointerout', e => { if (e.target.closest(hoverSel) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(hoverSel))) ringEl.classList.remove('big'); });

  // spotlight that follows the mouse on cards
  $$('.glass, .pin').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); });
    c.addEventListener('pointerleave', () => { c.style.removeProperty('--x'); c.style.removeProperty('--y'); });
  });

  // 3D tilt on project cards
  $$('.pc').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.classList.add('tilting');
      c.style.transform = `perspective(1000px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('tilting'); c.style.transform = ''; });
  });

  // 3D hero: the editor, badge and colour blobs follow the mouse at different depths
  const heroBox = $('.hero');
  if (heroBox) {
    let hr = null, px = 0, py = 0, praf = 0;
    const setP = () => { praf = 0; heroBox.style.setProperty('--px', px.toFixed(3)); heroBox.style.setProperty('--py', py.toFixed(3)); };
    heroBox.addEventListener('pointerenter', () => { hr = heroBox.getBoundingClientRect(); });
    heroBox.addEventListener('pointermove', e => {
      if (!hr) hr = heroBox.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, (e.clientX - hr.left) / hr.width * 2 - 1));
      py = Math.max(-1, Math.min(1, (e.clientY - hr.top) / hr.height * 2 - 1));
      if (!praf) praf = requestAnimationFrame(setP);
    }, { passive: true });
    heroBox.addEventListener('pointerleave', () => { hr = null; px = 0; py = 0; if (!praf) praf = requestAnimationFrame(setP); });
    addEventListener('scroll', () => { hr = null; }, { passive: true });
  }

  // 3D tilt on the small glass cards (stats, skills, education)
  $$('.st, .sg, .ec').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.classList.add('tilting');
      c.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('tilting'); c.style.transform = ''; });
  });

  // magnetic buttons
  $$('.mag').forEach(b => {
    let r = null;
    b.addEventListener('pointerenter', () => { r = b.getBoundingClientRect(); });
    b.addEventListener('pointermove', e => {
      if (!r) r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.transform = `translate(${dx * .25}px,${dy * .35}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; r = null; });
  });
}

/* ---------- device mockups: keep the placeholder when a screenshot is missing ---------- */
$$('.scr img').forEach(img => {
  const drop = () => img.remove();
  img.addEventListener('error', drop);
  if (img.complete && !img.naturalWidth && img.getAttribute('src')) drop();
});

/* ---------- project images zoom from 0.9 to 1 as they scroll into view ---------- */
const zoomEls = $$('.mock, .shot');
if (zoomEls.length && !reduce) {
  let zraf = 0;
  const zoom = () => {
    zraf = 0;
    const vh = innerHeight;
    zoomEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * .55)));
      el.style.setProperty('--sz', (.9 + .1 * p).toFixed(4));
      el.style.setProperty('--open', Math.min(1, p * 1.25).toFixed(4)); // laptop lid opening (CSS)
    });
  };
  const queue = () => { if (!zraf) zraf = requestAnimationFrame(zoom); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  afterPaint(zoom);
}

/* ---------- accent colour picker (saved in localStorage) ---------- */
{
  const THEMES = [
    { id: 'coral', name: 'Coral', c: '#ff6b4a' },
    { id: 'sky', name: 'Sky blue', c: '#6cbcff' },
    { id: 'green', name: 'Green', c: '#3ddc97' },
    { id: 'purple', name: 'Purple', c: '#b18cff' }
  ];
  let current = 'coral';
  try { current = localStorage.getItem('accent') || 'coral'; } catch (e) {}
  if (!THEMES.some(t => t.id === current)) current = 'coral';

  const wrap = document.createElement('div');
  wrap.className = 'theme';
  wrap.innerHTML =
    '<button class="theme-btn" type="button" aria-expanded="false" aria-controls="theme-pop" aria-label="Change accent colour">' +
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 100 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 004-4c0-4.3-4-7.7-9-7.7z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg></button>' +
    '<div class="theme-pop" id="theme-pop" role="radiogroup" aria-label="Accent colour" hidden><span aria-hidden="true">Accent</span>' +
    THEMES.map(t => `<button class="sw" type="button" role="radio" data-id="${t.id}" aria-label="${t.name}" title="${t.name}" style="--c:${t.c}"></button>`).join('') +
    '</div>';
  document.body.appendChild(wrap);
  const btn = $('.theme-btn', wrap), pop = $('.theme-pop', wrap), sws = $$('.sw', wrap);

  const apply = (id, save) => {
    current = id;
    if (id === 'coral') delete doc.dataset.accent; else doc.dataset.accent = id;
    sws.forEach(s => {
      const on = s.dataset.id === id;
      s.setAttribute('aria-checked', on); s.tabIndex = on ? 0 : -1;
    });
    if (save) { try { localStorage.setItem('accent', id); } catch (e) {} }
    window.dispatchEvent(new Event('accentchange'));
  };
  const open = () => { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); (sws.find(s => s.tabIndex === 0) || sws[0]).focus(); };
  const close = (focusBtn) => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus(); };

  apply(current, false);
  btn.addEventListener('click', () => (pop.hidden ? open() : close()));
  sws.forEach((s, i) => {
    s.addEventListener('click', () => apply(s.dataset.id, true));
    s.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % sws.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + sws.length) % sws.length;
      if (j !== null) { e.preventDefault(); sws[j].focus(); apply(sws[j].dataset.id, true); }
    });
  });
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) close(true); });
  document.addEventListener('click', e => { if (!pop.hidden && !wrap.contains(e.target)) close(false); });
}


/* ---------- 3D tech sphere around the code editor ---------- */
// words on a sphere, projected in 3D: the half behind the editor is drawn on .ts-back, the half in front on .ts-front
{
  const back = $('.ts-back'), front = $('.ts-front'), heroEl = $('.hero');
  if (back && front && heroEl && back.getContext) {
    const WORDS = ['Python', 'React.js', 'Next.js', 'Node.js', 'JavaScript', 'Java', 'C++', 'C', 'Supabase', 'Razorpay', 'MERN', 'IBM Watson',
      'REST APIs', 'Git', 'GitHub', 'HTML', 'CSS', 'Meta Ads', 'Meta Pixel', 'LocateOS', 'A/B testing', 'Debugging'];
    const HOT = new Set(['Python', 'React.js', 'Next.js', 'Node.js', 'Meta Ads']);
    const pts = WORDS.map((w, i) => { const y = 1 - 2 * (i + .5) / WORDS.length, r = Math.sqrt(1 - y * y), th = i * 2.39996; return { w, x: Math.cos(th) * r, y, z: Math.sin(th) * r, hot: HOT.has(w) }; });
    const cb = back.getContext('2d'), cf = front.getContext('2d');
    let W = 0, H = 0, R = 0, mob = false, ry = .6, rx = -.25, vy = .0035, vx = .0012, tvx = 0, tvy = 0, on = false, raf = 0, visible = true, animating = false;
    const size = () => {
      const r = back.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; mob = innerWidth < 900;
      [back, front].forEach(c => { c.width = Math.round(W * d); c.height = Math.round(H * d); c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); });
      R = Math.min(W * (mob ? .4 : .43), H * (mob ? .44 : .45));
    };
    const draw = () => {
      cb.clearRect(0, 0, W, H); cf.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, list = [];
      const c = Math.cos(ry), sn = Math.sin(ry), c2 = Math.cos(rx), s2 = Math.sin(rx);
      for (const p of pts) {
        let x = p.x * c - p.z * sn, z = p.x * sn + p.z * c, y = p.y;
        const y2 = y * c2 - z * s2; z = y * s2 + z * c2; y = y2;
        list.push({ p, x, y, z });
      }
      list.sort((a, b) => a.z - b.z);
      for (const q of list) {
        const ctx = q.z < 0 ? cb : cf, f = 2.8 / (2.8 - q.z), depth = q.z * .5 + .5;
        const fs = Math.round((q.p.hot ? (mob ? 15 : 20) : (mob ? 12 : 15)) * f);
        ctx.font = `${q.p.hot ? 700 : 600} ${fs}px Sora, "Sora Fallback", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const col = q.p.hot ? accRGB : (q.z < 0 ? '124,196,255' : '200,222,245');
        const a = q.z < 0 ? .22 + .5 * depth : .45 + .55 * depth;
        if (q.z > .55) { ctx.shadowColor = `rgba(${col},.75)`; ctx.shadowBlur = 14; } else ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`;
        ctx.fillText(q.p.w, cx + q.x * R * f, cy - q.y * R * f);
      }
      cf.shadowBlur = 0; cb.shadowBlur = 0;
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (on) { vy += (tvy - vy) * .05; vx += (tvx - vx) * .05; } else { vy += (.0035 - vy) * .02; vx += (.0012 - vx) * .02; }
      ry += vy; rx += vx; draw();
    };
    const run = () => {
      const go = animating && visible && !document.hidden;
      if (go && !raf) raf = requestAnimationFrame(loop);
      else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    // first, still frame once the page has loaded; the spin starts on the visitor's first move, scroll or tap (or after 4 s)
    const init = () => {
      size(); draw();
      new ResizeObserver(() => { size(); draw(); }).observe(back);
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(heroEl);
      document.addEventListener('visibilitychange', run);
      addEventListener('accentchange', () => { if (!raf) draw(); });
      if (reduce) return;
      let started = false, timer = 0;
      const evs = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'touchstart', 'keydown'];
      const start = () => { if (started) return; started = true; clearTimeout(timer); evs.forEach(e => removeEventListener(e, start, true)); animating = true; run(); };
      evs.forEach(e => addEventListener(e, start, { capture: true, passive: true }));
      timer = setTimeout(start, 4000);
      if (finePointer) {
        heroEl.addEventListener('pointermove', e => {
          const r = heroEl.getBoundingClientRect();
          tvy = ((e.clientX - r.left) / r.width - .5) * .03; tvx = ((e.clientY - r.top) / r.height - .5) * .02; on = true;
        }, { passive: true });
        heroEl.addEventListener('pointerleave', () => { on = false; });
      }
    };
    const later = () => ('requestIdleCallback' in window ? requestIdleCallback(init, { timeout: 2000 }) : setTimeout(init, 600));
    if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
  }
}

/* ---------- pause looping CSS animations while their section is off-screen ---------- */
if ('IntersectionObserver' in window) {
  const ao = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('anim-off', !e.isIntersecting)));
  $$('.hero, .marquee, .nf').forEach(el => ao.observe(el));
}

/* ---------- liquid glass: refraction filter (Chromium desktops only; other browsers keep the plain glass) ---------- */
// Chrome/Edge can bend the backdrop through an SVG filter; Safari and Firefox would drop the whole blur, so they don't get the class
if (finePointer && !reduce && window.chrome && CSS.supports('backdrop-filter', 'blur(1px)')) {
  afterPaint(() => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML = '<filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'
      + '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="2" seed="11" result="noise"/>'
      + '<feGaussianBlur in="noise" stdDeviation="2.5" result="soft"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="soft" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    document.documentElement.classList.add('lg-refract');
  });
}
})();
