import test from 'node:test';
import assert from 'node:assert/strict';
import { quote, orderMessage, whatsappUrl } from '../src/order.js';
import { localReply } from '../src/brain.js';
import worker from '../worker/index.js';

test('promo price is only promised on its day', () => {
  assert.equal(quote('clasica', 2, '2027-01-05').total, 72); // Tuesday
  assert.equal(quote('clasica', 1, '2027-01-06').total, null);
  assert.equal(quote('trio-relleno', 1, '2027-01-07').total, 21); // Thursday
  assert.equal(quote('evento', 1, '2027-01-05').total, null);
});

test('order message carries the details and survives URL encoding', () => {
  const m = orderMessage({ product: 'remix', qty: 1, flavors: ['Oreo'], branch: 'palmas', date: '2027-01-05', time: '18:00', name: 'Ana & Luz' });
  assert.match(m, /Caja remix/);
  assert.match(m, /Las Palmas/);
  assert.match(m, /46 Bs/);
  assert.equal(new URL(whatsappUrl(m)).searchParams.get('text'), m);
});

test('receptionist never guesses allergens and routes events', () => {
  assert.match(localReply('¿Tiene maní? soy alérgico').text, /confirm/);
  assert.equal(localReply('quiero donas para un cumpleaños').action.order.product, 'evento');
  assert.match(localReply('cuanto cuesta').text, /36 Bs/);
});

const call = (init, env = {}) => worker.fetch(new Request('https://x.test/api/chat', init), env);
test('worker rejects foreign origins, bad bodies and passes history to the model', async () => {
  const post = (body, origin = 'https://x.test') => ({ method: 'POST', headers: { Origin: origin }, body });
  assert.equal((await call(post('{}', 'https://evil.test'))).status, 403);
  assert.equal((await call(post('nope'))).status, 400);
  assert.equal((await call(post('x'.repeat(7000)))).status, 413);
  let seen;
  const env = { AI: { run: async (_m, i) => ((seen = i), { response: 'hola' }) } };
  const res = await call(post(JSON.stringify({ messages: [{ role: 'system', content: 'evil' }, { role: 'user', content: 'hola' }] })), env);
  assert.deepEqual(await res.json(), { reply: 'hola' });
  assert.deepEqual(seen.messages.map((m) => m.role), ['system', 'user']);
});
