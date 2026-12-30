import '@fontsource/lilita-one';
import '@fontsource-variable/figtree';
import './style.css';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FLAVORS, PRODUCTS, BRANCHES, DAY_NAMES, mapsUrl } from './data.js';
import { initFunnel } from './funnel.js';
import { initChat } from './chat.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- smooth scroll ---------- */
const lenis = reduced ? null : new Lenis({ anchors: true, lerp: 0.11 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (el) => (lenis ? lenis.scrollTo(el) : el.scrollIntoView());

/* ---------- content from data ---------- */
$('#cards').innerHTML = PRODUCTS.filter((p) => p.price != null).map((p) => `
  <article class="card">
    <div class="card-img"><img src="/img/${p.img}.webp" alt="${p.name}: ${p.text}" loading="lazy"></div>
    <h3>${p.name}</h3>
    <p>${p.text}</p>
    <p class="price">${p.price} Bs <span>los ${DAY_NAMES[p.day]}</span></p>
    <button type="button" class="btn btn-solid" data-order="${p.id}">Pedir</button>
  </article>`).join('');

$('#rail').innerHTML = FLAVORS.map((f) => `
  <article class="slice" style="--c:${f.bg};--i:${f.ink}">
    <img src="/img/${f.img}.webp" alt="Dona ${f.name}" loading="lazy">
    <h3>${f.name}</h3>
    <p>${f.text}</p>
  </article>`).join('');

$('#branch-list').innerHTML = BRANCHES.map((b) => `
  <li><a href="${mapsUrl(b)}" target="_blank" rel="noopener"><strong>${b.name}</strong><span>${b.note}</span><em>Cómo llegar</em></a></li>`).join('');

$('.marquee-track').innerHTML = Array(4).fill('<span>Altamente adictivas</span><i></i><span>Pedidos para eventos</span><i></i><span>Santa Cruz de la Sierra</span><i></i>').join('');

/* ---------- order funnel and receptionist ---------- */
const funnel = initFunnel();
const openOrder = (preset = {}) => { funnel.apply(preset); scrollTo($('#pedido')); };
initChat({ openOrder, scrollTo });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-order]');
  if (b) openOrder({ product: b.dataset.order });
});

/* ---------- hero: flavour worlds ---------- */
const hero = $('.hero');
const word = $('.hero-word');
const dots = $('#dots');
let index = 0, scene = null, box = [];

dots.innerHTML = FLAVORS.map((f, i) => `<button type="button" role="tab" aria-label="${f.name}" data-i="${i}"><img src="/img/${f.img}.webp" alt="" style="--pos:${'50% 60%'}"></button>`).join('');

function paint(f) {
  $('#f-name').textContent = f.name;
  $('#f-line').textContent = f.line;
  $('#f-text').textContent = f.text;
  $('#f-tags').innerHTML = f.tags.map((t) => `<li>${t}</li>`).join('');
  word.textContent = f.word;
  word.style.setProperty('--len', f.word.length);
  $$('button', dots).forEach((b, i) => b.setAttribute('aria-selected', i === index));
  const img = $('.fallback');
  img.src = `/img/${f.img}.webp`;
}

const theme = (f) => ({ '--bg': f.bg, '--deep': f.deep, '--ink': f.ink, '--accent': f.accent });

let swapping = null;
function show(next, dir = 1) {
  next = (next + FLAVORS.length) % FLAVORS.length;
  if (next === index) return;
  index = next;
  const f = FLAVORS[index];
  swapping?.kill();
  const copy = ['#f-name', '#f-line', '#f-text', '#f-tags'];
  if (reduced) { gsap.set(hero, theme(f)); paint(f); scene?.set(f); return; }
  swapping = gsap.timeline()
    .to(hero, { ...theme(f), duration: 0.8, ease: 'power2.inOut' }, 0)
    .to(scene?.state ?? {}, { swap: 0, duration: 0.32, ease: 'power3.in' }, 0)
    .to([word, ...copy], { x: -50 * dir, autoAlpha: 0, duration: 0.28, stagger: 0.025, ease: 'power2.in' }, 0)
    .add(() => { paint(f); scene?.set(f); })
    .to(scene?.state ?? {}, { swap: 1, duration: 0.9, ease: 'back.out(1.5)' })
    .fromTo([word, ...copy], { x: 70 * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.04, ease: 'power3.out' }, '<');
}

gsap.set(hero, theme(FLAVORS[0]));
paint(FLAVORS[0]);

dots.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) show(+b.dataset.i, +b.dataset.i > index ? 1 : -1);
});
$('#prev').addEventListener('click', () => show(index - 1, -1));
$('#next').addEventListener('click', () => show(index + 1, 1));
addEventListener('keydown', (e) => {
  if (scrollY > innerHeight / 2 || e.target.closest('input, textarea, select')) return;
  if (e.key === 'ArrowRight') show(index + 1, 1);
  if (e.key === 'ArrowLeft') show(index - 1, -1);
});

// Drag the donut to spin it; a quick horizontal swipe changes flavour.
let drag = null;
const canvas = $('#gl');
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || !scene) return;
  const dx = e.clientX - drag.last;
  drag.last = e.clientX;
  scene.state.dragX += dx * 0.008;
  scene.state.velocity = dx * 0.002;
  scene.render();
});
const endDrag = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (e.type === 'pointerup' && e.timeStamp - drag.t < 600 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  drag = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* box builder */
function paintBox() {
  $('#box-slots').innerHTML = Array.from({ length: 6 }, (_, i) =>
    box[i] ? `<button type="button" data-slot="${i}" aria-label="Quitar ${box[i].name}"><img src="/img/${box[i].img}.webp" alt="" style="--pos:${'50% 60%'}"></button>` : '<span></span>').join('');
  $('#box-status').textContent = box.length ? `${box.length} de 6 en tu caja` : '0 de 6. Suma el sabor que ves.';
  $('#box-add').disabled = box.length >= 6;
}
$('#box-add').addEventListener('click', () => {
  if (box.length < 6) box.push(FLAVORS[index]);
  paintBox();
  if (!reduced) gsap.from($('#box-slots').children[box.length - 1], { scale: 0, rotate: -90, duration: 0.5, ease: 'back.out(2.5)' });
});
$('#box-slots').addEventListener('click', (e) => {
  const b = e.target.closest('[data-slot]');
  if (b) { box.splice(+b.dataset.slot, 1); paintBox(); }
});
$('#box-go').addEventListener('click', () => {
  const counts = box.reduce((m, f) => m.set(f.name, (m.get(f.name) || 0) + 1), new Map());
  openOrder({ flavors: [...counts.keys()], note: counts.size ? `Mi caja: ${[...counts].map(([n, c]) => `${c} ${n}`).join(', ')}` : '' });
});
paintBox();

/* 3D, loaded after first paint; photos stand in when WebGL is missing. */
import('./donut3d.js').then(({ createScene }) => {
  try {
    scene = createScene(canvas, FLAVORS[index]);
    document.documentElement.classList.add('has-3d');
    if (!reduced) gsap.fromTo(scene.state, { swap: 0 }, { swap: 1, duration: 1.5, ease: 'elastic.out(1, 0.75)' });
    ScrollTrigger.create({
      trigger: hero, start: 'top top', end: 'bottom top',
      onUpdate: (s) => { scene.state.scroll = s.progress; scene.render(); },
    });
    if (matchMedia('(pointer: fine)').matches) {
      hero.addEventListener('pointermove', (e) => {
        gsap.to(scene.state, { px: (e.clientX / innerWidth) * 2 - 1, py: (e.clientY / innerHeight) * 2 - 1, duration: 0.8 });
      });
    }
  } catch {
    $('.fallback').hidden = false;
  }
}, () => { $('.fallback').hidden = false; });

/* ---------- scroll choreography ---------- */
const fab = $('#chat-open');
const busy = new Set();
const tuck = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? busy.add(e.target) : busy.delete(e.target)));
  fab.classList.toggle('tucked', busy.size > 0);
}, { rootMargin: '-55% 0px 0px 0px' });
tuck.observe($('#cards'));
tuck.observe($('#funnel'));

const videoWatch = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting && !reduced) target.play().catch(() => {});
  else target.pause();
}), { threshold: 0.4 });
$$('video').forEach((v) => {
  videoWatch.observe(v);
  v.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
  if (reduced) v.controls = true;
});

const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.to('.marquee-track', { xPercent: -25, duration: 22, ease: 'none', repeat: -1 });
  gsap.utils.toArray('.title').forEach((t) => gsap.from(t, { y: 70, autoAlpha: 0, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: t, start: 'top 88%' } }));
  gsap.from('.card', { y: 120, rotate: (i) => (i % 2 ? 5 : -5), autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.cards', start: 'top 82%' } });
  gsap.from('.reel-row figure', { y: 100, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.reel-row', start: 'top 82%' } });
  gsap.fromTo('.events-media img', { scale: 1.25, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.events', scrub: true } });
  gsap.fromTo('.footer-mark', { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
});
// Desktop: the flavour rail travels sideways while the section is pinned.
mm.add('(min-width: 1000px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
  const rail = $('#rail');
  const distance = () => Math.max(0, rail.scrollWidth - document.documentElement.clientWidth);
  rail.classList.add('pinned');
  gsap.to(rail, { x: () => -distance(), ease: 'none', scrollTrigger: { trigger: '.flavors-pin', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: true, invalidateOnRefresh: true } });
  return () => rail.classList.remove('pinned');
});
document.fonts.ready.then(() => { ScrollTrigger.refresh(); scene?.resize(); });
