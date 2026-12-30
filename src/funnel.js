import { FLAVORS, PRODUCTS, BRANCHES, CONFIG } from './data.js';
import { orderMessage, sendToShop, localISO, quote } from './order.js';

export function toast(text) {
  const el = document.querySelector('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.hidden = true), 7000);
}

export const SENT = {
  whatsapp: 'Abrimos WhatsApp con tu mensaje listo.',
  instagram: 'Copiamos tu mensaje. Pégalo en el chat de Instagram que se abrió.',
  'instagram-nocopy': 'Abrimos Instagram. Escribe tu pedido en el chat.',
};

export function initFunnel() {
  const form = document.querySelector('#funnel');
  const steps = [...form.querySelectorAll('fieldset')];
  const error = form.querySelector('#form-error');
  const back = form.querySelector('#back');
  const forward = form.querySelector('#forward');
  let step = 0;

  form.querySelector('#product-choices').innerHTML = PRODUCTS.map((p) => `
    <label class="choice"><input type="radio" name="product" value="${p.id}">
    <span><strong>${p.name}</strong><em>${p.text}</em></span></label>`).join('');
  form.querySelector('#flavor-chips').innerHTML = FLAVORS.map((f) => `
    <label class="chip"><input type="checkbox" name="flavors" value="${f.name}"><span>${f.name}</span></label>`).join('');
  form.elements.branch.innerHTML = '<option value="">Elige una sucursal</option>' + BRANCHES.map((b) => `<option value="${b.id}">${b.name}</option>`).join('');
  form.elements.date.min = localISO();

  const read = () => {
    const d = new FormData(form);
    return {
      product: d.get('product'), qty: Math.min(50, Math.max(1, parseInt(d.get('qty'), 10) || 1)),
      flavors: d.getAll('flavors'), note: d.get('note').trim(), branch: d.get('branch'),
      date: d.get('date'), time: d.get('time'), name: d.get('name').trim(),
    };
  };

  function problem(o) {
    if (step === 0 && !o.product) return 'Elige una caja o el pedido para evento.';
    if (step === 2 && !o.branch) return 'Elige la sucursal.';
    if (step === 2 && !o.date) return 'Elige la fecha.';
    if (step === 2 && o.date < localISO()) return 'Esa fecha ya pasó.';
    if (step === 3 && !o.name) return 'Escribe tu nombre.';
    return '';
  }

  function render() {
    steps.forEach((s, i) => (s.hidden = i !== step));
    back.style.visibility = step ? 'visible' : 'hidden';
    forward.textContent = step < 3 ? 'Siguiente' : CONFIG.whatsapp ? 'Enviar por WhatsApp' : 'Enviar pedido';
    form.querySelector('.progress span').style.transform = `scaleX(${(step + 1) / 4})`;
    error.textContent = '';
    if (step === 3) form.querySelector('#preview').textContent = orderMessage(read());
  }

  back.addEventListener('click', () => { step = Math.max(0, step - 1); render(); });
  form.addEventListener('input', () => {
    error.textContent = '';
    if (step === 3) form.querySelector('#preview').textContent = orderMessage(read());
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = read();
    const msg = problem(o);
    if (msg) { error.textContent = msg; return; }
    if (step < 3) {
      step++;
      render();
      steps[step].querySelector('input, select')?.focus({ preventScroll: true });
      return;
    }
    toast(SENT[await sendToShop(orderMessage(o))]);
  });

  render();
  return {
    apply({ product, flavors, note } = {}) {
      if (product) form.querySelector(`[name=product][value="${product}"]`).checked = true;
      if (flavors?.length) form.querySelectorAll('[name=flavors]').forEach((c) => (c.checked = flavors.includes(c.value)));
      if (note) form.elements.note.value = note;
      step = 0;
      render();
    },
    quote,
  };
}
