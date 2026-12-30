import { CONFIG, PRODUCTS, BRANCHES, DAY_NAMES } from './data.js';

export const parseDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const localISO = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Price is only promised on the promo day; any other day is confirmed by the shop. */
export function quote(productId, qty, isoDate) {
  const p = PRODUCTS.find((x) => x.id === productId);
  if (!p) return { total: null, label: 'Elige una caja' };
  if (p.price == null) return { total: null, label: 'Precio a cotizar' };
  const total = p.price * qty;
  if (isoDate && parseDay(isoDate).getDay() === p.day) return { total, label: `${total} Bs (promo de ${DAY_NAMES[p.day]})` };
  return { total: null, label: `Precio a confirmar. Los ${DAY_NAMES[p.day]} sale a ${total} Bs` };
}

export function orderMessage(o) {
  const p = PRODUCTS.find((x) => x.id === o.product);
  const b = BRANCHES.find((x) => x.id === o.branch);
  const date = o.date ? parseDay(o.date).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  return [
    '¡Hola Donatella! 🍩 Quiero hacer un pedido.',
    '',
    p && `Pedido: ${o.qty} x ${p.name}`,
    o.flavors?.length && `Sabores que me gustan: ${o.flavors.join(', ')}`,
    b && `Sucursal: ${b.name}`,
    date && `Para: ${date}${o.time ? `, ${o.time}` : ''}`,
    p && `Precio: ${quote(o.product, o.qty, o.date).label}`,
    o.name && `A nombre de: ${o.name}`,
    o.note && `Nota: ${o.note}`,
  ].filter((l) => l === '' || l).join('\n');
}

export const whatsappUrl = (text) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;

/** Opens WhatsApp, or copies the text and opens Instagram DM when no number is set. */
export async function sendToShop(text) {
  if (CONFIG.whatsapp) {
    window.open(whatsappUrl(text), '_blank', 'noopener');
    return 'whatsapp';
  }
  const copy = navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);
  window.open(CONFIG.instagramDM, '_blank', 'noopener');
  return (await copy) ? 'instagram' : 'instagram-nocopy';
}
