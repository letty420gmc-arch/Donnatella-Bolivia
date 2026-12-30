// Offline receptionist: answers from data.js when the AI endpoint is not available.
import { FLAVORS, PRODUCTS, BRANCHES, CONFIG, DAY_NAMES } from './data.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const boxes = () => PRODUCTS.filter((p) => p.price != null)
  .map((p) => `• ${p.name}: ${p.price} Bs los ${DAY_NAMES[p.day]}`).join('\n');

export function localReply(input) {
  const t = norm(input);
  const has = (re) => re.test(t);
  const flavor = FLAVORS.find((f) => t.includes(norm(f.name)) || t.includes(f.id));

  if (has(/evento|cumple|boda|oficina|empresa|fiesta|mesa dulce|cotiz/))
    return { text: 'Hacemos pedidos para eventos. Contame la fecha, cuántas personas son y la sucursal que te queda cerca, y armamos tu pedido.', action: { label: 'Pedir para mi evento', order: { product: 'evento' } } };
  if (has(/alerg|gluten|lactosa|vegan|huevo|mani|nuez|diabet|sin azucar/))
    return { text: 'Ese dato tiene que confirmártelo el equipo antes de que pidas. No quiero adivinar con ingredientes o alergias.', action: { label: 'Preguntar a la tienda', send: `Hola, tengo una consulta sobre ingredientes: ${input}` } };
  if (has(/precio|cuanto|cuesta|vale|promo|oferta|martes|jueves/))
    return { text: `Estas son nuestras promos:\n${boxes()}\nOtros días confirmamos el precio por mensaje.`, action: { label: 'Armar mi pedido', order: {} } };
  if (has(/donde|sucursal|direccion|ubica|cerca|local/))
    return { text: `Nos encuentras en:\n${BRANCHES.map((b) => `• ${b.name}`).join('\n')}`, action: { label: 'Ver sucursales', href: '#sucursales' } };
  if (has(/hora|abren|abierto|cierran|atienden/))
    return { text: 'El horario cambia según la sucursal (varias están dentro de supermercados y centros comerciales). Escríbenos y te confirmamos el de la tuya.', action: { label: 'Preguntar horario', send: 'Hola, ¿cuál es el horario de su sucursal?' } };
  if (has(/delivery|envio|domicilio|mandan|llevan/))
    return { text: 'Para envíos a domicilio confirma disponibilidad y costo directamente con la tienda.', action: { label: 'Consultar envío', send: 'Hola, ¿hacen envíos a domicilio?' } };
  if (flavor)
    return { text: `${flavor.name}: ${flavor.text}`, action: { label: `Pedir ${flavor.name}`, order: { flavors: [flavor.name] } } };
  if (has(/sabor|menu|carta|tienen|recomien|rica/))
    return { text: `Hoy te cuento estos:\n${FLAVORS.map((f) => `• ${f.name}`).join('\n')}\nSi es tu primera vez, prueba la de Oreo.`, action: { label: 'Armar mi caja', order: {} } };
  if (has(/pedir|pedido|quiero|reserv|caja|comprar|encarg/))
    return { text: 'Vamos. Elige la caja, los sabores, la sucursal y el día. Son menos de dos minutos.', action: { label: 'Armar mi pedido', order: {} } };
  if (has(/hola|buenas|buen dia|que tal/))
    return { text: '¡Hola! Puedo contarte sabores, promos y sucursales, o armar tu pedido. ¿Qué se te antoja?' };
  if (has(/gracias/)) return { text: '¡A ti! Que tengas un día bien dulce.' };
  return { text: 'Eso mejor te lo responde una persona del equipo.', action: CONFIG.whatsapp ? { label: 'Escribir por WhatsApp', send: input } : { label: 'Escribir a la tienda', send: input } };
}
