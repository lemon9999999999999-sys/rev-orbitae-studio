import { PROJECTS, STEPS, DARK_SECTIONS } from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function runLoader(onDone) {
  const num = $('#loaderNum'), bar = $('#loaderBar'), el = $('#loader');
  let v = 0, t0 = performance.now();
  (function tick(now) {
    const p = Math.min(1, (now - t0) / 1600);
    v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
    num.textContent = String(v).padStart(3, '0'); bar.style.width = v + '%';
    if (p < 1) return requestAnimationFrame(tick);
    setTimeout(() => { el.classList.add('done'); document.body.classList.remove('is-loading'); onDone && onDone(); }, 250);
  })(t0);
}

export function splitText() {
  $$('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) => `<span class="w"><span style="transition-delay:${i * 60}ms">${w}</span></span>`).join(' ');
  });
}

export function buildLists() {
  $('#workList').innerHTML = PROJECTS.map((p, i) =>
    `<li><a href="#work" data-i="${i}"><span class="work__no">${String(i + 1).padStart(2, '0')}</span><span class="work__name">${p.name}</span><span class="work__tags">${p.tags}</span></a></li>`).join('');
  $('#steps').innerHTML = STEPS.map(s =>
    `<article class="step" data-reveal><b>${s.n}</b><div><h3>${s.t}</h3><p>${s.p}</p></div></article>`).join('');
}

export function setupReveal() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    if (e.target.dataset.count) countUp(e.target);
  }), { threshold: 0.15 });
  $$('[data-reveal],[data-split]').forEach(el => io.observe(el));
  $$('[data-count]').forEach(el => io.observe(el));
  $$('[data-reveal]').forEach(el => { if (el.matches('h2')) splitHeading(el); });
}

function splitHeading(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.removeAttribute('data-reveal'); el.style.opacity = 1; el.style.transform = 'none';
  el.innerHTML = words.map((w, i) => `<span class="w"><span style="transition-delay:${i * 50}ms">${w}</span></span>`).join(' ');
  el.setAttribute('data-split', '');
}

function countUp(el) {
  const end = +el.dataset.count, t0 = performance.now();
  (function f(n) {
    const p = Math.min(1, (n - t0) / 1400);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
    if (p < 1) requestAnimationFrame(f);
  })(t0);
}

export function setupMenu() {
  const btn = $('#menuBtn'), menu = $('#menu');
  const set = open => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open); document.body.style.overflow = open ? 'hidden' : ''; };
  btn.addEventListener('click', () => set(!menu.classList.contains('open')));
  $$('[data-close]').forEach(a => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
}

export function setupPeek() {
  const peek = $('#peek'), art = $('#peekArt'), title = $('#peekTitle');
  let x = 0, y = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true });
  (function loop() {
    cx += (x - cx) * 0.14; cy += (y - cy) * 0.14;
    const on = peek.classList.contains('on');
    peek.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%) scale(${on ? 1 : .7}) rotate(${(x - cx) * 0.05}deg)`;
    requestAnimationFrame(loop);
  })();
  $$('.work__list a').forEach(a => {
    a.addEventListener('pointerenter', () => {
      const p = PROJECTS[a.dataset.i];
      art.style.background = `radial-gradient(circle at 30% 25%, ${p.b}, transparent 55%), linear-gradient(160deg, ${p.a}, #000)`;
      title.textContent = p.name; peek.classList.add('on');
    });
    a.addEventListener('pointerleave', () => peek.classList.remove('on'));
  });
}

export function setupTheme() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) document.body.classList.toggle('dark', !!DARK_SECTIONS[e.target.id]);
  }), { rootMargin: '-45% 0px -45% 0px' });
  $$('main section[id]').forEach(s => io.observe(s));
}

export function setupForm() {
  $('#mailForm').addEventListener('submit', e => {
    e.preventDefault(); $('#mailOk').hidden = false; e.target.reset();
  });
}
