// Shared by the ten concept mockups: brand fonts, smooth scroll, order sheet.
import '@fontsource/lilita-one';
import '@fontsource-variable/figtree';
import 'lenis/dist/lenis.css';
import './kit.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FLAVORS, PRODUCTS, BRANCHES, mapsUrl, DAY_NAMES } from '../src/data.js';
import { orderMessage, sendToShop, localISO } from '../src/order.js';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger, FLAVORS, PRODUCTS, BRANCHES, DAY_NAMES, mapsUrl };
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduced) {
  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export const promos = () => PRODUCTS.filter((p) => p.price != null);
export const branchLinks = () => BRANCHES.map((b) => `<a href="${mapsUrl(b)}" target="_blank" rel="noopener">${b.name}</a>`).join('');
export const sticker = (f) => `<img class="cut" src="/img/cut/${f.img}.webp" alt="Dona ${f.name}" draggable="false">`;

/* One order sheet for every mockup; any [data-order] opens it. */
document.body.insertAdjacentHTML('beforeend', `
<dialog class="kit-sheet" data-lenis-prevent aria-label="Armar pedido">
  <form method="dialog">
    <h2>Arma tu pedido</h2>
    <label>Caja <select name="product">${PRODUCTS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
    <label>Sucursal <select name="branch">${BRANCHES.map((b) => `<option value="${b.id}">${b.name}</option>`).join('')}</select></label>
    <label>Fecha <input type="date" name="date" min="${localISO()}" required></label>
    <label>Tu nombre <input name="name" required maxlength="60" autocomplete="name"></label>
    <input type="hidden" name="note">
    <p class="kit-status" role="status"></p>
    <div><button value="close" formnovalidate>Cerrar</button><button value="send">Enviar pedido</button></div>
  </form>
</dialog>
<a class="kit-back" href="/mockups/${document.body.dataset.set ? 'marcas/' : ''}">${document.body.dataset.set ? 'Las 20 marcas' : 'Los 10 diseños'}</a>`);
const sheet = $('.kit-sheet');
const form = $('form', sheet);
export function openOrder(product, note = '') {
  if (product) form.elements.product.value = product;
  form.elements.note.value = note;
  $('.kit-status', sheet).textContent = '';
  sheet.showModal();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-order]');
  if (b) openOrder(b.dataset.order);
});
form.addEventListener('submit', async (e) => {
  if (e.submitter?.value !== 'send') return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  const how = await sendToShop(orderMessage({ ...d, qty: 1 }));
  $('.kit-status', sheet).textContent = how === 'whatsapp' ? 'Abrimos WhatsApp con tu mensaje.' : how === 'instagram' ? 'Mensaje copiado. Pégalo en el chat de Instagram.' : 'Abrimos Instagram. Escribe tu pedido en el chat.';
});

/* Brand-identity pages: cut-out photo helper and the identity sheet under each concept. */
export const cut = (f, extra = '') => `<img class="cut" src="/img/cut/${f.img ?? f}.webp" alt="Dona ${f.name ?? ''}" draggable="false" ${extra}>`;
export function board({ colors, type, voice }) {
  const copy = $('[data-logo]').cloneNode(true);
  copy.removeAttribute('data-logo');
  copy.removeAttribute('style');
  copy.classList.add('logo-copy');
  const logo = copy.outerHTML;
  $('main').insertAdjacentHTML('beforeend', `<section class="id">
  <h2>La identidad</h2>
  <div class="id-logo">${logo}</div>
  <ul class="id-sw">${colors.map(([n, h]) => `<li style="background:${h}"><span>${n}<br>${h}</span></li>`).join('')}</ul>
  <div class="id-type"><p class="id-big">Aa Ññ 36 Bs</p><p>${type}</p><p>“${voice}”</p></div>
  <div class="id-buy"><button class="cta" data-order="remix">Hacer un pedido</button><div class="links">${branchLinks()}</div></div>
</section>`);
  if (!reduced) gsap.from('.id-sw li', { yPercent: 60, autoAlpha: 0, stagger: 0.07, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.id-sw', start: 'top 85%' } });
}
