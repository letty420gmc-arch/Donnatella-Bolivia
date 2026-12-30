// Single source of business facts. The page, the order funnel, the offline
// receptionist and the AI worker all read from here.

export const CONFIG = {
  // International format, digits only, e.g. '59170000000'. While empty, orders
  // are copied to the clipboard and Instagram DM opens instead.
  whatsapp: '',
  instagram: 'https://www.instagram.com/donatella.bolivia/',
  instagramDM: 'https://ig.me/m/donatella.bolivia',
};

export const FLAVORS = [
  {
    id: 'oreo', word: 'OREO', name: 'Oreo', shape: 'filled', img: 'oreo',
    line: 'Crujiente por fuera, cremosa por dentro.',
    text: 'Rellena de crema pastelera, glaseado blanco y trozos de galleta Oreo.',
    tags: ['Rellena', 'Crema pastelera', 'Oreo'],
    bg: '#5b2a86', deep: '#2e1150', ink: '#fff6ee', accent: '#ffd9f0',
    icing: '#f3dcc0', filling: '#efe4d4', topping: 'oreo',
  },
  {
    id: 'mora', word: 'MORA', name: 'Mora', shape: 'filled', img: 'mora',
    line: 'El lado ácido del antojo.',
    text: 'Rellena de mermelada de mora con glaseado suave encima.',
    tags: ['Rellena', 'Mermelada de mora'],
    bg: '#8e1650', deep: '#4a0727', ink: '#fff0f4', accent: '#ffc7da',
    icing: '#f6ded2', filling: '#4c0a2c', topping: 'mora',
  },
  {
    id: 'dulce', word: 'DULCE', name: 'Dulce de leche', shape: 'filled', img: 'dulce',
    line: 'Como en casa, pero mejor.',
    text: 'Donut de chantilly rellena de dulce de leche, con hilos de caramelo.',
    tags: ['Rellena', 'Dulce de leche', 'Chantilly'],
    bg: '#b4561c', deep: '#6b2c07', ink: '#fff5e8', accent: '#ffe0b5',
    icing: '#f4dfba', filling: '#b06a22', topping: 'caramel',
  },
  {
    id: 'helado', word: 'ROSA', name: 'Donut helado', shape: 'ring', img: 'helado',
    line: 'La favorita de las fotos.',
    text: 'Glaseado rosa, hilos amarillos, chispas de colores y un cuadrito de chocolate.',
    tags: ['Glaseada', 'Chispas', 'Chocolate'],
    bg: '#ff4fb4', deep: '#c3137e', ink: '#ffffff', accent: '#fff3c4',
    icing: '#ff5cab', filling: null, topping: 'party',
  },
  {
    id: 'coco', word: 'COCO', name: 'Coco', shape: 'filled', img: 'coco',
    line: 'Nieve en Santa Cruz.',
    text: 'Rellena de crema pastelera y cubierta de coco rallado.',
    tags: ['Rellena', 'Crema pastelera', 'Coco'],
    bg: '#12808c', deep: '#064650', ink: '#f2ffff', accent: '#c6f6f1',
    icing: '#fbf7ee', filling: '#f4d77a', topping: 'coco',
  },
  {
    id: 'choco', word: 'CHOCO', name: 'Chocolate con chispas', shape: 'ring', img: 'choco',
    line: 'La clásica que nunca sobra.',
    text: 'Baño de chocolate brillante y chispas de todos los colores.',
    tags: ['Glaseada', 'Chocolate', 'Chispas'],
    bg: '#3b1d6e', deep: '#1a0938', ink: '#fbf3ff', accent: '#e8ccff',
    icing: '#4a2010', filling: null, topping: 'sprinkles',
  },
];

// Prices are the ones published for the Tuesday and Thursday promos.
// day: 2 = Tuesday, 4 = Thursday (Date#getDay).
export const PRODUCTS = [
  { id: 'clasica', name: 'Caja clásica', units: 6, price: 36, day: 2, img: 'caja-clasica', text: 'Media docena de donas glaseadas.' },
  { id: 'rellena', name: 'Caja rellena', units: 6, price: 48, day: 2, img: 'caja-rellena', text: 'Media docena de donas rellenas.' },
  { id: 'remix', name: 'Caja remix', units: 6, price: 46, day: 2, img: 'caja-remix', text: 'Mitad glaseadas, mitad rellenas.' },
  { id: 'trio-especial', name: 'Trica especial', units: 3, price: 28, day: 4, img: 'trica-especial', text: '3 donuts especiales.' },
  { id: 'trio-relleno', name: 'Trica rellena', units: 3, price: 21, day: 4, img: 'trica-rellena', text: '3 donuts rellenos.' },
  { id: 'evento', name: 'Pedido para evento', units: 0, price: null, day: null, img: 'azul', text: 'Cumpleaños, oficina, bodas. Cotizamos a tu medida.' },
];

export const BRANCHES = [
  { id: 'fidalga', name: 'Fidalga 3er anillo', note: 'Av. Banzer' },
  { id: 'palmas', name: 'Hipermaxi Las Palmas', note: 'Las Palmas' },
  { id: 'macroparke', name: 'Macro Parke', note: 'Santa Cruz' },
  { id: 'ventura', name: 'Ventura Mall', note: 'Santa Cruz' },
  { id: 'norte', name: 'Centro Comercial Norte', note: 'Santa Cruz' },
  { id: 'cinecenter', name: 'Cine Center', note: 'Santa Cruz' },
];

export const mapsUrl = (b) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Donatella Donuts ${b.name} Santa Cruz de la Sierra`)}`;

export const DAY_NAMES = { 2: 'martes', 4: 'jueves' };
