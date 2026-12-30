import { localReply } from './brain.js';
import { sendToShop } from './order.js';
import { toast, SENT } from './funnel.js';

export function initChat({ openOrder, scrollTo }) {
  const panel = document.querySelector('#chat');
  const fab = document.querySelector('#chat-open');
  const log = panel.querySelector('#chat-log');
  const input = panel.querySelector('#chat-input');
  const quick = panel.querySelector('#chat-quick');
  const history = [];
  let ai = true, busy = false;

  quick.innerHTML = ['Sabores', 'Promos y precios', 'Sucursales', 'Evento'].map((q) => `<button type="button">${q}</button>`).join('');

  function open(state) {
    panel.hidden = !state;
    fab.hidden = state;
    fab.setAttribute('aria-expanded', state);
    if (!state) return fab.focus();
    if (!log.children.length) add('bot', '¡Hola! Soy Tella. Puedo contarte sabores, promos y sucursales, o armar tu pedido.');
    if (matchMedia('(pointer: fine)').matches) input.focus();
  }

  function add(who, text, action) {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    el.textContent = text;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-solid';
      b.textContent = action.label;
      b.addEventListener('click', async () => {
        if (action.send) return toast(SENT[await sendToShop(action.send)]);
        open(false);
        if (action.href) scrollTo(document.querySelector(action.href));
        else openOrder(action.order);
      });
      el.append(b);
    }
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  async function askAI() {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-8) }),
      signal: AbortSignal.timeout(12000),
    });
    if (res.status === 404 || res.status === 405) ai = false; // static hosting, no worker
    if (!res.ok) throw new Error(res.status);
    const { reply } = await res.json();
    if (!reply) throw new Error('empty');
    return reply;
  }

  async function ask(text) {
    if (busy || !text.trim()) return;
    busy = true;
    add('me', text);
    history.push({ role: 'user', content: text });
    const typing = add('bot typing', 'Escribiendo');
    const local = localReply(text);
    let reply = local.text;
    if (ai) reply = await askAI().catch(() => local.text);
    typing.remove();
    add('bot', reply, local.action);
    history.push({ role: 'assistant', content: reply });
    busy = false;
  }

  fab.addEventListener('click', () => open(true));
  panel.querySelector('#chat-close').addEventListener('click', () => open(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && !panel.hidden && open(false));
  quick.addEventListener('click', (e) => e.target.matches('button') && ask(e.target.textContent));
  panel.querySelector('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = '';
  });
}
