// МЕХАНИКА — часы собраны из примитивов: корпус, циферблат, стрелки по реальному времени, колёса и баланс.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 860px)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const $ = (id) => document.getElementById(id);
const rub = (n) => n.toLocaleString('ru-RU').replace(/ | /g, ' ') + ' ₽';

/* ---------- конфигуратор (цены — заглушки) ---------- */
const OPTS = {
  case: [{ id: 'steel', name: 'Сталь', hex: '#c9ced5', add: 0, rough: 0.2 }, { id: 'gold', name: 'Розовое золото', hex: '#d9a982', add: 96000, rough: 0.18 }, { id: 'dlc', name: 'Чёрный DLC', hex: '#24252a', add: 18000, rough: 0.34 }],
  dial: [{ id: 'graphite', name: 'Графит', hex: '#2c2f35', add: 0 }, { id: 'blue', name: 'Синий', hex: '#17346b', add: 0 }, { id: 'ivory', name: 'Слоновая кость', hex: '#e9e2d0', add: 0 }, { id: 'green', name: 'Зелёный', hex: '#1f4a3a', add: 6000 }],
  strap: [{ id: 'cognac', name: 'Кожа коньяк', hex: '#8a4b25', add: 0 }, { id: 'black', name: 'Чёрная кожа', hex: '#1b1a19', add: 0 }, { id: 'rubber', name: 'Синий каучук', hex: '#1d3f78', add: -4000 }],
};
const BASE = 148000;
const sel = { case: 'steel', dial: 'graphite', strap: 'cognac' };
const cur = (k) => OPTS[k].find((o) => o.id === sel[k]);
const watch = { apply() {} };
function drawConfig() {
  for (const [k, box, out] of [['case', 'swCase', 'oCase'], ['dial', 'swDial', 'oDial'], ['strap', 'swStrap', 'oStrap']]) {
    if (!$(box).children.length) $(box).innerHTML = OPTS[k].map((o) => `<label style="--c:${o.hex}" title="${o.name}"><input type="radio" name="${k}" value="${o.id}" aria-label="${o.name}"><i></i></label>`).join('');
    $(box).querySelectorAll('input').forEach((i) => { i.checked = i.value === sel[k]; });
    $(out).textContent = cur(k).name;
  }
  $('price').textContent = rub(BASE + cur('case').add + cur('dial').add + cur('strap').add);
  watch.apply();
}
document.querySelector('.panel').addEventListener('change', (e) => { if (e.target.name in sel) { sel[e.target.name] = e.target.value; $('note').textContent = ''; drawConfig(); } });
$('order').addEventListener('click', () => { $('note').textContent = `${cur('case').name}, ${cur('dial').name.toLowerCase()}, ${cur('strap').name.toLowerCase()} — записали. Демо: заявка никуда не отправляется.`; });
drawConfig();

const tickClock = () => { $('clock').textContent = new Date().toLocaleTimeString('ru-RU'); };
tickClock(); setInterval(tickClock, 1000);
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = document.querySelector(a.getAttribute('href')); if (!t) return;
  e.preventDefault(); t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0.2 });
document.querySelectorAll('.copy, .panel').forEach((el) => io.observe(el));

const secs = [...document.querySelectorAll('.sec')];
let poseName = 'hero';
const readPose = () => { const mid = innerHeight * 0.5; for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) poseName = s.dataset.pose; } };
addEventListener('scroll', readPose, { passive: true }); readPose();

/* ------------------------------------------------------------------ */
let renderer;
const canvas = $('scene');
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('no-webgl'); document.body.classList.remove('is-loading'); }
if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 13);
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 1.2); rim.position.set(5, -2, -6); scene.add(rim);

  const metal = (hex, rough = 0.22, m = 1) => new THREE.MeshStandardMaterial({ color: hex, metalness: m, roughness: rough });
  const caseMat = metal('#c9ced5'), dialMat = metal('#2c2f35', 0.5, 0.55), strapMat = new THREE.MeshStandardMaterial({ color: '#8a4b25', roughness: 0.82 });
  const brass = metal('#c9a45c', 0.28), steel = metal('#d5d8dc', 0.2), dark = metal('#3a3c40', 0.45), blue = metal('#2f55c9', 0.3), ruby = new THREE.MeshStandardMaterial({ color: '#c2183f', roughness: 0.15, metalness: 0.2, emissive: '#3a0010' });
  const handMat = metal('#f1efe9', 0.25), accent = new THREE.MeshStandardMaterial({ color: '#e2532b', roughness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, roughness: 0, metalness: 0, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false });

  const W = new THREE.Group(); scene.add(W);
  // слой: группа, которая уезжает вдоль оси z при «взрыве»
  const layers = [];
  const layer = (dz, dy = 0) => { const g = new THREE.Group(); g.userData = { dz, dy }; W.add(g); layers.push(g); return g; };
  const zCyl = (r1, r2, h, seg, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.rotation.x = Math.PI / 2; return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const box = (sx, sy, sz, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); return m; };

  // ремешок
  const strapUp = layer(0, 1.6), strapDn = layer(0, -1.6);
  for (const [g, s] of [[strapUp, 1], [strapDn, -1]]) {
    const a = box(1.5, 2.5, 0.16, strapMat, 0, s * 2.75, -0.22); a.rotation.x = -s * 0.22; g.add(a);
    const b = box(1.42, 1.6, 0.14, strapMat, 0, s * 4.6, -0.82); b.rotation.x = -s * 0.5; g.add(b);
    for (const x of [-0.66, 0.66]) g.add(box(0.03, 2.4, 0.17, brass, x, s * 2.75, -0.215).rotateX(-s * 0.22));
  }
  // корпус
  const body = layer(0);
  const ring = new THREE.Mesh(new THREE.LatheGeometry([[1.3, -0.26], [1.52, -0.3], [1.6, -0.12], [1.6, 0.14], [1.5, 0.3], [1.36, 0.32], [1.36, 0.2], [1.3, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 128), caseMat);
  ring.rotation.x = Math.PI / 2; body.add(ring);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const l = box(0.26, 0.9, 0.34, caseMat, sx * 0.9, sy * 1.6, -0.03); l.rotation.x = -sy * 0.2; body.add(l); }
  const crown = zCyl(0.17, 0.17, 0.3, 24, caseMat); crown.rotation.set(0, 0, Math.PI / 2); crown.position.x = 1.74; body.add(crown);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, n = box(0.3, 0.03, 0.03, dark, 1.74, Math.cos(a) * 0.17, Math.sin(a) * 0.17); body.add(n); }
  // циферблат
  const dial = layer(0.9);
  dial.add(at(zCyl(1.33, 1.33, 0.04, 96, dialMat), 0, 0, 0.16));
  dial.add(at(new THREE.Mesh(new THREE.RingGeometry(1.06, 1.08, 96), handMat), 0, 0, 0.183));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, hour = i % 5 === 0, big = i % 15 === 0;
    const m = box(hour ? (big ? 0.085 : 0.05) : 0.014, hour ? 0.24 : 0.07, hour ? 0.035 : 0.01, hour ? handMat : dark, Math.sin(a) * (hour ? 1.15 : 1.24), Math.cos(a) * (hour ? 1.15 : 1.24), 0.19);
    m.rotation.z = -a; dial.add(m);
  }
  dial.add(at(zCyl(0.3, 0.3, 0.012, 48, dark), 0, -0.62, 0.184)); // окошко малой секунды
  // стрелки
  const hands = layer(1.5);
  const hand = (len, w, mat, z, tail = 0.16) => { const g = new THREE.Group(); g.add(box(w, len + tail, 0.02, mat, 0, (len - tail) / 2, 0)); g.position.z = z; hands.add(g); return g; };
  const hHour = hand(0.72, 0.085, handMat, 0.215), hMin = hand(1.04, 0.058, handMat, 0.24), hSec = hand(1.16, 0.018, accent, 0.262, 0.3);
  hSec.add(at(zCyl(0.05, 0.05, 0.02, 20, accent), 0, -0.2, 0));
  hands.add(at(zCyl(0.07, 0.07, 0.07, 24, steel), 0, 0, 0.25));
  const hSmall = hand(0.24, 0.016, handMat, 0.198, 0.05); hSmall.position.y = -0.62;
  // стекло
  const crystal = layer(2.2);
  crystal.add(at(new THREE.Mesh(new THREE.CircleGeometry(1.36, 96), glass), 0, 0, 0.31));
  crystal.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.39, 0.045, 16, 128), caseMat), 0, 0, 0.31));

  // механизм — с обратной стороны
  const plate = layer(-0.9);
  plate.add(at(zCyl(1.3, 1.3, 0.06, 96, dark), 0, 0, -0.02));
  const bridge = (x, y, w, h, rot) => { const b = box(w, h, 0.05, steel, x, y, -0.2); b.rotation.z = rot; plate.add(b); for (const s of [-1, 1]) { const sc = zCyl(0.05, 0.05, 0.03, 16, blue); sc.position.set(x + Math.cos(rot) * s * (w / 2 - 0.1), y + Math.sin(rot) * s * (w / 2 - 0.1), -0.235); plate.add(sc); } };
  bridge(-0.45, 0.62, 1.25, 0.34, 0.5); bridge(0.55, -0.62, 1.05, 0.3, 0.35);
  function gearGeo(teeth, r, depth = 0.05) {
    const s = new THREE.Shape(), root = r * 0.86, N = teeth * 4;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, rr = i % 4 < 2 ? r : root; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.17, 0, Math.PI * 2, true); s.holes.push(h); }
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  }
  const train = layer(-1.6);
  const GEARS = [[-0.52, 0.42, 0.56, 40], [0.22, 0.48, 0.3, 21], [0.52, 0.05, 0.36, 26], [0.05, -0.42, 0.42, 30], [-0.62, -0.38, 0.27, 19]];
  const gears = GEARS.map(([x, y, r, teeth], i) => {
    const g = new THREE.Mesh(gearGeo(teeth, r), i === 0 ? brass : i % 2 ? steel : brass);
    g.position.set(x, y, -0.14 - (i % 2) * 0.035); g.userData = { speed: (i % 2 ? -1 : 1) * (40 / teeth) }; train.add(g);
    const j = zCyl(0.045, 0.045, 0.04, 16, ruby); j.position.set(x, y, -0.2); train.add(j);
    return g;
  });
  const bal = layer(-2.2);
  const balance = new THREE.Group(); balance.position.set(0.72, 0.62, -0.26);
  balance.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 12, 48), brass), box(0.6, 0.035, 0.03, brass), box(0.035, 0.6, 0.03, brass));
  balance.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 40), blue), 0, 0, -0.03));
  bal.add(balance, at(zCyl(0.05, 0.05, 0.05, 16, ruby), 0.72, 0.62, -0.31));
  const back = layer(-3);
  back.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.07, 16, 128), caseMat), 0, 0, -0.3));
  back.add(at(new THREE.Mesh(new THREE.CircleGeometry(1.3, 96), glass), 0, 0, -0.33));

  watch.apply = () => {
    caseMat.color.set(cur('case').hex); caseMat.roughness = cur('case').rough;
    dialMat.color.set(cur('dial').hex); strapMat.color.set(cur('strap').hex);
    strapMat.roughness = sel.strap === 'rubber' ? 0.6 : 0.82;
    const lightDial = sel.dial === 'ivory'; handMat.color.set(lightDial ? '#23252a' : '#f1efe9');
  };
  watch.apply();

  /* ---------- позы по секциям: [x, y, масштаб, поворот Y, поворот X, «взрыв»] ---------- */
  const POSES = small
    ? { hero: [0, 1.5, 0.62, -0.4, 0.18, 0], back: [0, 1.5, 0.62, Math.PI + 0.35, 0.12, 0], explode: [0, 1.6, 0.4, -1.05, 0.1, 1], config: [0, 1.7, 0.56, -0.25, 0.1, 0] }
    : { hero: [2.6, 0, 0.84, -0.5, 0.2, 0], back: [-2.6, 0, 0.84, Math.PI + 0.42, 0.14, 0], explode: [2.4, 0, 0.66, -1.08, 0.12, 1], config: [-2.5, 0, 0.8, -0.3, 0.12, 0] };
  const p = [...POSES.hero]; p[2] *= 0.7; p[3] -= 1.6;
  const drag = { on: false, x: 0, y: 0, ry: 0, rx: 0 };
  canvas.addEventListener('pointerdown', (e) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; canvas.classList.add('is-drag'); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag.on) return; drag.ry += (e.clientX - drag.x) * 0.008; if (e.pointerType === 'mouse') drag.rx = clamp(drag.rx + (e.clientY - drag.y) * 0.005, -0.7, 0.7); drag.x = e.clientX; drag.y = e.clientY; });
  const end = () => { drag.on = false; canvas.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  const clock = new THREE.Clock(); let started = false;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    if (document.hidden) return;
    const time = clock.elapsedTime, k = (r) => (reduceMotion ? 1 : 1 - Math.exp(-dt * r));
    const T = POSES[poseName] || POSES.hero;
    for (let i = 0; i < 6; i++) p[i] = lerp(p[i], T[i], k(i === 5 ? 3.2 : 2.6));
    if (!drag.on) { drag.ry = lerp(drag.ry, 0, k(1.2)); drag.rx = lerp(drag.rx, 0, k(1.2)); }
    const fit = Math.min(1, Math.max(0.6, camera.aspect / 1.5));
    W.position.set(p[0] * (small ? 1 : fit), p[1], 0); W.scale.setScalar(p[2]);
    W.rotation.set(p[4] + drag.rx + (reduceMotion ? 0 : Math.sin(time * 0.5) * 0.03), p[3] + drag.ry + (reduceMotion ? 0 : Math.sin(time * 0.33) * 0.07), 0);
    for (const g of layers) { g.position.z = g.userData.dz * p[5]; g.position.y = g.userData.dy * p[5]; }

    // стрелки — по времени на устройстве; секундная идёт восемью шажками в секунду, как настоящий баланс
    const now = new Date(), ms = now.getMilliseconds() / 1000, s = now.getSeconds() + Math.floor(ms * 8) / 8, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    hSec.rotation.z = -(s / 60) * Math.PI * 2; hMin.rotation.z = -(m / 60) * Math.PI * 2; hHour.rotation.z = -(h / 12) * Math.PI * 2;
    hSmall.rotation.z = -(((now.getSeconds() + ms) % 10) / 10) * Math.PI * 2;
    const t = reduceMotion ? 0 : time;
    gears.forEach((g) => { g.rotation.z = t * 0.5 * g.userData.speed; });
    balance.rotation.z = Math.sin(t * Math.PI * 4) * 1.1;

    renderer.render(scene, camera);
    if (!started) { started = true; document.body.classList.remove('is-loading'); }
  }
  frame();
}
