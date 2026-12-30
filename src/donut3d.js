// Procedural donuts: every mesh and texture is generated here.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const range = (a, b) => a + (b - a) * rnd();

// Cheap smooth 3D noise, enough for dough bumps.
const noise = (x, y, z) =>
  Math.sin(x * 2.1 + Math.sin(z * 1.7)) * Math.sin(y * 2.3 + Math.sin(x * 1.3)) * Math.sin(z * 1.9 + Math.sin(y * 2.9));

const C = (hex) => new THREE.Color(hex);
const CRUST = C('#9c4a0e'), GOLD = C('#d9862c'), PALE = C('#ffdc97');

function crumbTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const v = Math.floor(range(60, 200));
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.beginPath();
    g.arc(rnd() * 512, rnd() * 512, range(0.6, 3.2), 0, TAU);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

// Fried crust mottling, multiplied over the vertex colours.
function crustTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#f6efe6';
  g.fillRect(0, 0, 1024, 1024);
  const blot = (n, rMin, rMax, color) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * 1024, y = rnd() * 1024, r = range(rMin, rMax);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, color);
      gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  blot(260, 30, 95, 'rgba(150,70,20,0.22)');
  blot(260, 20, 60, 'rgba(255,240,205,0.5)');
  blot(2600, 3, 9, 'rgba(120,55,15,0.28)');
  blot(2200, 2, 6, 'rgba(255,250,230,0.7)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

/* ---------- surfaces ---------- */
// Each shape exposes point(u, lift) for the glazed top, so icing and toppings share it.
const RING = { R: 1, r: 0.56, squash: 0.8 };

function ringPoint(u, v, lift = 0, out = new THREE.Vector3()) {
  const { R, r, squash } = RING;
  const bump = 1 + noise(Math.cos(u) * 2.4, Math.sin(u) * 2.4, v * 1.3) * 0.035;
  const rr = r * bump + lift;
  return out.set((R + rr * Math.cos(v)) * Math.cos(u), rr * Math.sin(v) * squash, (R + rr * Math.cos(v)) * Math.sin(u));
}

const PUFF = { R: 1.42, H: 0.78 };
// phi: -PI/2 (bottom) .. PI/2 (top). Flattened, pillowy profile like a filled berliner.
function puffPoint(u, phi, lift = 0, out = new THREE.Vector3()) {
  const { R, H } = PUFF;
  const cp = Math.max(0, Math.cos(phi)), sp = Math.sin(phi);
  const bump = 1 + noise(Math.cos(u) * cp * 2.2, sp * 2.2, Math.sin(u) * cp * 2.2) * 0.03;
  const pinch = 1 - 0.075 * Math.exp(-((sp / 0.13) ** 2));
  const rad = (R * cp ** 0.62 * pinch + lift * cp) * bump;
  const y = Math.sign(sp) * Math.abs(sp) ** 0.85 * H * bump + lift * sp;
  return out.set(rad * Math.cos(u), y, rad * Math.sin(u));
}

function grid(nu, nv, fn, colorFn) {
  const pos = [], uv = [], col = [], idx = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv;
      fn(s, t, p);
      pos.push(p.x, p.y, p.z);
      uv.push(s, t);
      if (colorFn) { const c = colorFn(s, t, p); col.push(c.r, c.g, c.b); }
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function doughColor(height, p) {
  // Pale frying line around the middle, darker crust away from it.
  const band = Math.exp(-(((height + 0.02) / 0.16) ** 2));
  const mott = noise(p.x * 3.3, p.y * 3.3, p.z * 3.3) * 0.5 + 0.5;
  return GOLD.clone().lerp(CRUST, THREE.MathUtils.clamp(Math.abs(height) * 1.2 + mott * 0.5 - 0.35, 0, 1)).lerp(PALE, band * 0.92);
}

const drip = (u, k) =>
  Math.max(0, Math.sin(u * 5 + k)) ** 4 * 0.45 + Math.max(0, Math.sin(u * 9 + k * 2.3)) ** 8 * 0.35 + Math.sin(u * 3 + k) * 0.1 + Math.sin(u * 13 + k) * 0.03;

/* ---------- materials ---------- */
let bumpTex, crustTex;
const dough = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, map: (crustTex ||= crustTexture()), bumpMap: (bumpTex ||= crumbTexture()), bumpScale: 3.2, clearcoat: 0.22, clearcoatRoughness: 0.35, sheen: 0.35, sheenColor: C('#ffc87a') });
const gloss = (color, rough = 0.22) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
const matte = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough });

const mesh = (g, m) => new THREE.Mesh(g, m);

/* ---------- small ingredients ---------- */
const G = {};
const geo = (name, make) => (G[name] ||= make());

export function oreoCookie(scale = 1) {
  const g = new THREE.Group();
  const dark = matte('#45291c', 0.55);
  const emboss = geo('oreoEmboss', () => new THREE.TorusGeometry(0.11, 0.02, 8, 30));
  const disc = geo('oreoDisc', () => new THREE.CylinderGeometry(0.3, 0.3, 0.065, 36));
  const rim = geo('oreoRim', () => new THREE.TorusGeometry(0.235, 0.014, 8, 36));
  const tooth = geo('oreoTooth', () => new THREE.BoxGeometry(0.028, 0.07, 0.035));
  for (const s of [1, -1]) {
    const d = mesh(disc, dark); d.position.y = s * 0.065; g.add(d);
    const r = mesh(rim, dark); r.rotation.x = Math.PI / 2; r.position.y = s * 0.1; g.add(r);
    const e = mesh(emboss, dark); e.rotation.x = Math.PI / 2; e.position.y = s * 0.1; g.add(e);
    for (let i = 0; i < 26; i++) {
      const t = mesh(tooth, dark), a = (i / 26) * TAU;
      t.position.set(Math.cos(a) * 0.3, s * 0.065, Math.sin(a) * 0.3); t.rotation.y = -a; g.add(t);
    }
  }
  g.add(mesh(geo('oreoCream', () => new THREE.CylinderGeometry(0.28, 0.28, 0.075, 36)), matte('#fbf4e6', 0.5)));
  g.scale.setScalar(scale);
  return g;
}

export function blackberry(scale = 1) {
  const g = new THREE.Group();
  const m = gloss('#2c0626', 0.18);
  const bead = geo('bead', () => new THREE.SphereGeometry(0.068, 14, 12));
  for (let i = 0; i < 34; i++) {
    const y = 1 - (i / 33) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const b = mesh(bead, m); b.position.set(Math.cos(a) * r * 0.16, y * 0.2, Math.sin(a) * r * 0.16); g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

export function chocoSquare(scale = 1) {
  const g = new THREE.Group();
  const m = gloss('#3b1a0c', 0.3);
  g.add(mesh(new THREE.BoxGeometry(0.46, 0.09, 0.46), m));
  for (const x of [-0.11, 0.11]) for (const z of [-0.11, 0.11]) {
    const s = mesh(geo('chocoStud', () => new THREE.BoxGeometry(0.17, 0.07, 0.17)), m); s.position.set(x, 0.06, z); g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

function caramelDrop(scale = 1) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push(new THREE.Vector2(Math.sin(Math.PI * t) * 0.17 * (1 - t * 0.7) + 0.001, t * 0.5 - 0.2));
  }
  const m = mesh(geo('drop', () => new THREE.LatheGeometry(pts, 28)), gloss('#a8560c', 0.08));
  m.scale.setScalar(scale);
  return m;
}

function coconutFlake(scale = 1) {
  const m = mesh(geo('flake', () => {
    const g = new THREE.PlaneGeometry(0.34, 0.07, 8, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.34) * Math.PI) * 0.12);
    g.computeVertexNormals();
    return g;
  }), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.7, side: THREE.DoubleSide, emissive: '#3a362c' }));
  m.scale.setScalar(scale);
  return m;
}

const SPRINKLE_COLORS = ['#ff3d8b', '#ffd02e', '#2ec5ff', '#ffffff', '#7ce04f', '#ff7a1a', '#9a5cff'];
function sprinkleGeo() { return geo('sprinkle', () => new THREE.CapsuleGeometry(0.02, 0.11, 3, 8)); }

export function bigSprinkle(scale = 1) {
  const m = mesh(sprinkleGeo(), gloss(SPRINKLE_COLORS[Math.floor(rnd() * 7)], 0.35));
  m.scale.setScalar(2.2 * scale);
  return m;
}

/** Instanced scatter over the glazed top. */
function scatter(count, geometry, material, surface, colors, scaleFn, lay) {
  const inst = new THREE.InstancedMesh(geometry, material, count);
  const o = new THREE.Object3D(), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const s = rnd(), t = rnd();
    surface(s, t, p); surface(s + 0.002, t, a); surface(s, t + 0.002, b);
    n.subVectors(b, p).cross(a.sub(p)).normalize();
    if (n.lengthSq() < 0.5) n.copy(up);
    o.position.copy(p).addScaledVector(n, lay);
    o.quaternion.setFromUnitVectors(up, n);
    o.rotateY(rnd() * TAU);
    o.rotateZ(Math.PI / 2 + range(-0.35, 0.35));
    o.scale.setScalar(scaleFn());
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
    if (colors) inst.setColorAt(i, C(colors[Math.floor(rnd() * colors.length)]));
  }
  return inst;
}

function drizzle(surface, color, turns, lift) {
  const pts = [];
  const N = 220;
  const p = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    surface(k, 0.5 + 0.44 * Math.sin(k * TAU * turns), p, lift);
    pts.push(p.clone());
  }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 500, 0.026, 8), gloss(color, 0.12));
}

/* ---------- donuts ---------- */
function ringDonut(f) {
  const g = new THREE.Group();
  g.add(mesh(grid(200, 90, (s, t, p) => ringPoint(s * TAU, t * TAU, 0, p), (s, t, p) => doughColor(Math.sin(t * TAU), p)), dough()));

  // Icing: a shell over the top with a dripping lower edge on both rims.
  const iceV = (s, t) => {
    const u = s * TAU;
    const lo = 0.42 - drip(u, 1.2) * 0.75, hi = Math.PI - 0.42 + drip(u, 4.1) * 0.55;
    return lo + (hi - lo) * t;
  };
  const icing = (s, t, p, extra = 0) => {
    const edge = Math.min(1, Math.min(t, 1 - t) * 9);
    return ringPoint(s * TAU, iceV(s, t), 0.012 + Math.sqrt(Math.max(edge, 0)) * 0.07 + extra, p);
  };
  g.add(mesh(grid(260, 56, icing), gloss(f.icing)));

  const top = (s, t, p) => icing(s, 0.14 + t * 0.72, p);
  if (f.topping === 'sprinkles' || f.topping === 'party') {
    g.add(scatter(f.topping === 'party' ? 150 : 260, sprinkleGeo(), gloss('#ffffff', 0.35), top, SPRINKLE_COLORS, () => range(0.8, 1.15), 0.022));
  }
  if (f.topping === 'party') {
    g.add(drizzle((k, t, p) => icing(k, t, p, 0.03), '#ffd51f', 11, 0));
    const sq = chocoSquare(0.95); sq.position.set(0.66, 0.66, 0.74); sq.rotation.set(0.5, 0.6, -0.3); g.add(sq);
  }
  return g;
}

function filledDonut(f) {
  const g = new THREE.Group();
  const toPhi = (t) => -Math.PI / 2 + t * Math.PI;
  g.add(mesh(grid(200, 120, (s, t, p) => puffPoint(-s * TAU, toPhi(1 - t), 0, p), (s, t, p) => doughColor(p.y / PUFF.H, p)), dough()));

  // Filling squeezing out of the middle split.
  g.add(mesh(grid(220, 14, (s, t, p) => {
    const u = s * TAU, a = (t - 0.5) * Math.PI;
    const swell = 1 + Math.sin(u * 5) * 0.012 + Math.max(0, Math.sin(u * 2 + 1)) ** 4 * 0.035;
    const rad = (1.3 + Math.cos(a) * 0.08) * swell;
    p.set(rad * Math.cos(u), Math.sin(a) * 0.085 * swell, rad * Math.sin(u));
  }), gloss(f.filling, f.id === 'mora' ? 0.1 : 0.32)));

  const icing = (s, t, p, extra = 0) => {
    const u = s * TAU;
    const lo = f.topping === 'coco' ? 0.34 - drip(u, 2.7) * 0.2 : 0.56 - drip(u, 2.7) * 0.34;
    const phi = Math.PI / 2 - t * (Math.PI / 2 - lo);
    const edge = Math.min(1, (1 - t) * 8);
    return puffPoint(u, phi, 0.012 + Math.sqrt(Math.max(edge, 0)) * 0.06 + extra, p);
  };
  const coco = f.topping === 'coco';
  g.add(mesh(grid(240, 50, icing), coco ? new THREE.MeshStandardMaterial({ color: f.icing, roughness: 0.9, emissive: '#0c0b09', side: THREE.DoubleSide }) : gloss(f.icing)));
  const top = (s, t, p) => icing(s, Math.sqrt(t) * 0.94, p);
  const topY = PUFF.H + 0.05;

  if (coco) {
    const flake = coconutFlake();
    g.add(scatter(5200, flake.geometry, flake.material, (s, t, p) => icing(s, Math.sqrt(t), p), ['#ffffff', '#ffffff', '#d9d2c2', '#f4ead2'], () => range(0.14, 0.34), 0.012));
  }
  if (f.topping === 'oreo') {
    g.add(scatter(120, new THREE.DodecahedronGeometry(0.045), matte('#24140f'), top, null, () => range(0.4, 1.2), 0.02));
    [[0, topY + 0.1, 0.05, 1.0, 0.75, 0.25], [0.4, topY + 0.02, -0.12, 0.72, -0.3, 0.9], [-0.36, topY, -0.1, 0.66, 1.1, -0.5]].forEach(([x, y, z, k, rx, rz]) => {
      const o = oreoCookie(k); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o);
    });
  }
  if (f.topping === 'mora') {
    const jam = mesh(new THREE.SphereGeometry(0.42, 48, 24), gloss('#4c0a2c', 0.05));
    jam.scale.y = 0.34; jam.position.y = topY - 0.02; g.add(jam);
    const b = blackberry(1.25); b.position.set(0.04, topY + 0.24, 0); b.rotation.set(0.5, 0, 0.6); g.add(b);
    g.add(scatter(26, new THREE.SphereGeometry(0.035, 10, 8), gloss('#4c0a2c', 0.08), top, null, () => range(0.5, 1.3), 0.005));
  }
  if (f.topping === 'caramel') {
    const line = (k, t, p) => {
      const x = -1.05 + k * 2.1, half = Math.sqrt(Math.max(0, 1.2 - x * x));
      const z = half * Math.sin(k * TAU * 6.5);
      const rad = Math.min(1.25, Math.hypot(x, z));
      let lo = 0.3, hi = Math.PI / 2;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        puffPoint(Math.atan2(z, x), mid, 0.088, p);
        if (Math.hypot(p.x, p.z) > rad) lo = mid; else hi = mid;
      }
      return p;
    };
    g.add(drizzle((k, _t, p) => line(k, 0, p), '#b4600f', 1, 0));
  }
  return g;
}

export function makeDonut(f) {
  seed = 11 + f.id.length * 97;
  return f.shape === 'ring' ? ringDonut(f) : filledDonut(f);
}

/* ---------- ingredients that float around the hero ---------- */
function floater(f, i) {
  switch (f.topping) {
    case 'oreo': return oreoCookie(range(0.4, 0.8));
    case 'mora': return blackberry(range(0.7, 1.25));
    case 'caramel': return caramelDrop(range(0.6, 1.1));
    case 'coco': return coconutFlake(range(0.45, 0.95));
    case 'party': return i % 3 ? bigSprinkle(range(0.8, 1.2)) : chocoSquare(range(0.5, 0.8));
    default: return i % 4 ? bigSprinkle(range(0.8, 1.3)) : chocoSquare(range(0.4, 0.7));
  }
}

function dispose(obj) {
  const shared = new Set(Object.values(G));
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (!shared.has(o.geometry)) o.geometry.dispose();
    o.material.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}

export function createScene(canvas, first) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0, 11);

  const key = new THREE.DirectionalLight('#ffe3bd', 2.6); key.position.set(-4, 6, 5);
  const rim = new THREE.DirectionalLight('#ffd0ee', 3); rim.position.set(5, 2, -3);
  scene.add(key, rim);

  const stage = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(), cloud = new THREE.Group();
  const blob = document.createElement('canvas');
  blob.width = blob.height = 256;
  const bg = blob.getContext('2d'), grad = bg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(20,0,25,0.6)'); grad.addColorStop(0.55, 'rgba(20,0,25,0.28)'); grad.addColorStop(1, 'rgba(20,0,25,0)');
  bg.fillStyle = grad; bg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.position.set(0.15, -1.75, -0.6);
  tilt.add(spin); stage.add(tilt, shadow); scene.add(stage, cloud);

  const state = { swap: 1, scroll: 0, dragX: 0, dragY: 0, px: 0, py: 0, velocity: 0 };
  let donut, floats = [], visible = true, raf = 0, baseY = 0, baseScale = 1, reach = 2.6;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Slots around the donut, in units of the half viewport, so they frame it on any screen.
  const SLOTS = [[-0.78, 0.55, -1], [0.8, 0.6, -0.5], [-0.62, -0.42, 1.2], [0.72, -0.36, 0.8], [-0.3, 0.78, -3], [0.34, 0.82, -2.5], [-0.92, 0.04, -2], [0.94, 0.12, -3], [0.46, -0.66, -1.5], [-0.46, -0.72, -2.8]];

  function placeFloats() {
    const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 11;
    const halfW = halfH * camera.aspect;
    const spread = Math.min(halfW * 0.95, 4.2);
    floats.forEach((m, i) => {
      const [x, y, z] = SLOTS[i % SLOTS.length];
      const k = (11 - z) / 11;
      m.userData.home = new THREE.Vector3(x * spread * k, baseY + y * reach * k, z);
    });
  }

  function set(f) {
    if (donut) { spin.remove(donut); dispose(donut); }
    floats.forEach((m) => { cloud.remove(m); dispose(m); });
    donut = makeDonut(f);
    spin.add(donut);
    rim.color.set(f.accent);
    floats = SLOTS.map((_, i) => {
      const m = floater(f, i);
      m.userData = { rx: range(-0.6, 0.6), ry: range(-0.6, 0.6), phase: range(0, TAU), size: m.scale.x };
      m.rotation.set(range(0, TAU), range(0, TAU), range(0, TAU));
      cloud.add(m);
      return m;
    });
    placeFloats();
    requestFrame();
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Donut slot is measured from the layout so the 3D object never covers copy.
    const slot = canvas.parentElement.querySelector('.stage-slot')?.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    if (slot) {
      const unit = (2 * Math.tan(THREE.MathUtils.degToRad(15)) * 11) / h;
      baseY = (box.top + h / 2 - (slot.top + slot.height / 2)) * unit;
      reach = Math.min(slot.height * unit * 0.66, 2.6);
      baseScale = THREE.MathUtils.clamp((Math.min(slot.width, slot.height * 1.25) * unit) / 3.5, 0.45, 1.3);
    }
    placeFloats();
    requestFrame();
  }

  const clock = new THREE.Clock();
  let elapsed = 0;
  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduced) elapsed += dt;
    const s = state.swap;
    stage.position.set(0, baseY - state.scroll * 1.1, 0);
    stage.scale.setScalar(baseScale * (0.35 + 0.65 * s));
    tilt.rotation.set(0.62 + state.py * 0.12 + state.dragY - state.scroll * 0.5, 0, -0.14 - state.px * 0.08);
    spin.rotation.y = elapsed * 0.28 + state.dragX + (1 - s) * 4.2 + state.scroll * 2.4;
    tilt.position.y = Math.sin(elapsed * 1.1) * 0.06;
    floats.forEach((m) => {
      const { home, rx, ry, phase, size } = m.userData;
      const out = 1 + (1 - s) * 0.9 + state.scroll * 0.5;
      m.position.set(home.x * out + state.px * home.z * 0.08, baseY + (home.y - baseY) * out + Math.sin(elapsed * 0.9 + phase) * 0.12 + state.scroll * (1 + home.z * 0.2), home.z);
      m.scale.setScalar(size * Math.max(0.001, s) * Math.max(0.75, baseScale));
      m.rotation.x += rx * dt * (reduced ? 0 : 1);
      m.rotation.y += ry * dt * (reduced ? 0 : 1);
    });
    state.dragX += state.velocity; state.velocity *= 0.94;
    renderer.render(scene, camera);
    if (visible && !reduced && !document.hidden) requestFrame();
  }
  function requestFrame() { if (!raf) raf = requestAnimationFrame(frame); }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestFrame(); }).observe(canvas);
  document.addEventListener('visibilitychange', requestFrame);
  set(first);
  resize();
  return { set, state, resize, render: requestFrame };
}
