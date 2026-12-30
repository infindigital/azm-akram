/* The building on the home page: a cutaway model drawn in code.
   Scroll moves the camera from the whole tower to the roof, floors, risers and plant room. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Vector3, Color,
  DoubleSide, BoxGeometry, CylinderGeometry, SphereGeometry, TubeGeometry, CircleGeometry, PlaneGeometry, CatmullRomCurve3, CurvePath, LineCurve3, QuadraticBezierCurve3,
  MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace,
  HemisphereLight, DirectionalLight, PCFSoftShadowMap, ACESFilmicToneMapping
} from 'three';

const root = document.querySelector('.tower');
const canvas = root.querySelector('canvas');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);

const W = 6, D = 4.6, H = .98, FLOORS = 10, TOP = FLOORS * H, PIT = -2.5;

const std = (color, rough = .7, metal = 0, extra) => new MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const M = {
  slab: std('#f6f8fa', .8), wall: std('#e3eaf0', .85), core: std('#ccd8e2', .85), steel: std('#aebfcd', .45, .35), dark: std('#24425f', .6),
  navy: std('#0d3c69', .5), plant: std('#c9d5df', .5, .25), white: std('#ffffff', .55), desk: std('#d6c2a6', .75), green: std('#6d9a7b', .9),
  mullion: std('#7f98ad', .4, .4), power: std('#f0ad1a', .55), ground: std('#dfe5e6', .95), earth: std('#c9bda9', 1), blade: std('#33506b', .5),
  glass: new MeshStandardMaterial({ color: '#74a9cf', roughness: .12, metalness: .35, transparent: true, opacity: .78 })
};
/* moving bands show which way the water runs */
const flows = [];
const flow = (base, band, len) => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 4;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 4);
  const l = g.createLinearGradient(10, 0, 40, 0); l.addColorStop(0, base); l.addColorStop(.75, band); l.addColorStop(1, base); g.fillStyle = l; g.fillRect(10, 0, 30, 4);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.repeat.x = Math.max(1, Math.round(len / .9));
  flows.push(t);
  return new MeshStandardMaterial({ map: t, roughness: .4 });
};
const COLD = ['#0071bc', '#9ddcff'], WARM = ['#e5561f', '#ffc79a'], WATER = ['#4f9fb0', '#c8f0f4'];

const scene = new Scene();
const model = new Group(); scene.add(model);
const box = (w, h, d, mat, x, y, z, to = model) => {
  const m = new Mesh(new BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m;
};
const cyl = (r, h, mat, x, y, z, axis = 'y', to = model, r2 = r) => {
  const m = new Mesh(new CylinderGeometry(r2, r, h, 28), mat); m.position.set(x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = m.receiveShadow = true; to.add(m); return m;
};
/* a pipe through a list of points, with rounded bends */
const pipe = (pts, r, colours) => {
  const v = pts.map(p => new Vector3(...p)), path = new CurvePath(), bend = r * 2.4; let from = v[0];
  for (let i = 1; i < v.length; i++) {
    if (i === v.length - 1) { path.add(new LineCurve3(from, v[i])); break; }
    const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(bend)), b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(bend));
    path.add(new LineCurve3(from, a)); path.add(new QuadraticBezierCurve3(a, v[i], b)); from = b;
  }
  const len = path.getLength(), m = new Mesh(new TubeGeometry(path, Math.max(12, Math.round(len * 14)), r, 10), Array.isArray(colours) ? flow(...colours, len) : colours);
  m.castShadow = true; model.add(m); return m;
};
const many = (geo, mat, list, to = model) => {
  const m = new InstancedMesh(geo, mat, list.length), o = new Object3D();
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); return m;
};

/* ---------- ground and basement: open to the front and right ---------- */
const GX = 6.4, GZ = 5.2;
box(GX * 2, .16, GZ - D / 2, M.ground, 0, -.08, -(GZ + D / 2) / 2);
box(GX - W / 2, .16, D, M.ground, -(GX + W / 2) / 2, -.08, 0);
box(GX * 2, -PIT, .3, M.earth, 0, PIT / 2 - .16, -GZ + .15);
box(GX - W / 2 - .5, -PIT - .16, GZ * 2 - 3, M.earth, -(GX + W / 2 + .5) / 2, PIT / 2 - .08, -1.5);
box(W + 3.4, -PIT - .16, .2, M.wall, 1.4, PIT / 2 - .08, -D / 2 - .1);
box(.2, -PIT - .16, D + 1.2, M.wall, -W / 2 - .1, PIT / 2 - .08, .6);
box(GX * 2, .18, GZ * 2, M.slab, 0, PIT - .09, 0);
for (const [x, z, s] of [[-5.1, -3.9, 1], [-3.2, -4.3, .8], [4.4, -4, 1.1], [5.6, -3.1, .75], [-5.4, -1.2, .85]]) {
  cyl(.05, .8 * s, M.desk, x, .4 * s, z);
  const t = new Mesh(new SphereGeometry(.42 * s, 14, 10), M.green); t.position.set(x, 1.05 * s, z); t.castShadow = true; model.add(t);
}

/* ---------- floors ---------- */
const lv = [...Array(FLOORS).keys()], unit = new BoxGeometry(1, 1, 1);
const core = { x: -1.9, z: -1.35, w: 1.7, d: 1.7 };
many(unit, M.slab, [...lv, FLOORS].map(i => [0, i * H, 0, W, .1, D]));
many(unit, M.wall, lv.map(i => [0, i * H + H / 2, -D / 2 + .04, W, H - .1, .06]));
many(unit, M.wall, lv.map(i => [-W / 2 + .04, i * H + H / 2, 0, .06, H - .1, D]));
box(core.w, TOP - PIT, core.d, M.core, core.x, (TOP + PIT) / 2, core.z);
const cols = []; for (let i = -1; i < FLOORS; i++) for (const x of [-2.75, 0, 2.75]) for (const z of [-2.05, 2.05]) cols.push([x, i < 0 ? PIT / 2 : i * H + H / 2, z, .12, i < 0 ? -PIT : H, .12]);
many(unit, M.wall, cols);
const desks = [], tops = [], screens = [], beds = [];
lv.forEach(i => { if (!i) return; const y = i * H + .05;
  if (i > 5) { for (const x of [.35, 1.35, 2.3]) for (const z of [.1, 1.35]) { desks.push([x, y + .13, z, .06, .26, .3]); tops.push([x, y + .27, z, .7, .03, .4]); screens.push([x, y + .38, z - .1, .28, .16, .02]); } }
  else { beds.push([2.1, y + .1, -1.3, .7, .2, 1.1], [1.1, y + .12, 1.4, 1.2, .2, .45], [1.1, y + .26, 1.62, 1.2, .22, .1]); tops.push([1.1, y + .16, .75, .6, .03, .35]); desks.push([2.75, y + .25, .9, .12, .5, .6]); }
});
many(unit, M.wall, lv.filter(i => i && i <= 5).flatMap(i => [[.45, i * H + H / 2, -1.45, .05, H - .1, 1.6], [2.15, i * H + H / 2, -.62, 1.6, H - .1, .05]]));
many(unit, M.steel, desks); many(unit, M.desk, tops); many(unit, M.navy, screens); many(unit, M.white, beds);
box(1.5, .4, .4, M.navy, 1.2, .25, .6);

/* air conditioning on every floor: duct, unit and outlets */
many(unit, M.steel, lv.map(i => [.95, i * H + H - .2, .55, 3.7, .13, .24]));
many(unit, M.white, lv.map(i => [-1.1, i * H + H - .23, .55, .62, .22, .46]));
many(unit, M.dark, lv.flatMap(i => [.1, 1.2, 2.3].map(x => [x, i * H + H - .285, .55, .34, .04, .3])));

const breeze = new InstancedMesh(new CylinderGeometry(.1, .3, H - .42, 18, 1, true), new MeshBasicMaterial({ color: '#4db2ee', transparent: true, opacity: .3, depthWrite: false, side: DoubleSide }), FLOORS * 3);
{ const q = new Object3D(); lv.forEach(i => [.1, 1.2, 2.3].forEach((x, n) => { q.position.set(x, i * H + (H - .42) / 2 + .08, .55); q.updateMatrix(); breeze.setMatrixAt(i * 3 + n, q.matrix); })); breeze.frustumCulled = false; model.add(breeze); }

/* ---------- risers ---------- */
const rz = core.z + core.d / 2 + .16, rx = core.x + core.w / 2 + .16;
const B = PIT + .18;
pipe([[-1.35, B + 1.7, 1.2], [-1.35, B + 1.7, rz], [-1.35, TOP - .25, rz]], .085, COLD);
pipe([[-1.7, TOP - .25, rz], [-1.7, B + 1.45, rz], [-1.7, B + 1.45, 1.2]], .085, WARM);
lv.forEach(i => { const y = (i + 1) * H - .26; pipe([[-1.35, y, rz], [-1.2, y, rz], [-1.2, y, .32]], .035, COLD); pipe([[-1.02, y - .06, .32], [-1.02, y - .06, rz + .1], [-1.7, y - .06, rz + .1], [-1.7, y - .06, rz]], .035, WARM); });
pipe([[-2.25, PIT + .1, rz], [-2.25, TOP - .2, rz]], .055, WATER);
box(.26, TOP - PIT - .3, .06, M.power, -2.55, (TOP + PIT) / 2, rz - .06);
many(unit, M.navy, lv.map(i => [-2.55, i * H + .5, rz + .02, .3, .4, .12]));

/* ---------- roof ---------- */
const R = TOP + .05, fans = [];
many(unit, M.wall, [[0, R + .16, -D / 2 + .05, W, .32, .1], [-W / 2 + .05, R + .16, 0, .1, .32, D], [0, R + .06, D / 2 - .05, W, .14, .1], [W / 2 - .05, R + .06, 0, .1, .14, D]]);
const fan = (x, y, z, r) => {
  const g = new Group(); g.position.set(x, y, z);
  for (let k = 0; k < 5; k++) { const b = new Mesh(new BoxGeometry(r * .92, .015, r * .3), M.white); b.position.x = r * .48; const a = new Group(); a.rotation.y = k * Math.PI * .4; b.rotation.x = .35; a.add(b); g.add(a); }
  const hub = new Mesh(new CylinderGeometry(r * .16, r * .16, .05, 14), M.steel); g.add(hub);
  model.add(g); fans.push(g);
};
for (const x of [-2.1, -.7, .7]) {
  box(1.1, .95, 1.25, M.plant, x, R + .62, -1.3); box(1.16, .1, 1.31, M.dark, x, R + .1, -1.3);
  many(unit, M.dark, [0, 1, 2, 3, 4].map(k => [x, R + .32 + k * .1, -.665, .95, .035, .03]));
  cyl(.47, .3, M.white, x, R + 1.24, -1.3); const d = new Mesh(new CircleGeometry(.43, 28), M.blade); d.rotation.x = -Math.PI / 2; d.position.set(x, R + 1.395, -1.3); model.add(d); fan(x, R + 1.42, -1.3, .42);
}
for (const [x, z] of [[1.75, .05], [1.75, .95], [2.45, .05], [2.45, .95]]) {
  box(.6, .95, .7, M.white, x, R + .53, z); many(unit, M.dark, [...Array(6).keys()].map(k => [x + .31, R + .3 + k * .09, z, .02, .035, .55])); many(unit, M.dark, [...Array(6).keys()].map(k => [x, R + .3 + k * .09, z + .36, .46, .035, .02]));
  const d = new Mesh(new CircleGeometry(.23, 24), M.blade); d.rotation.x = -Math.PI / 2; d.position.set(x, R + 1.01, z); model.add(d); fan(x, R + 1.03, z, .22);
}
for (const x of [-1.9, -1, -.1]) { box(.68, .6, .32, M.white, x, R + .36, 1.35); const d = new Mesh(new CircleGeometry(.22, 24), M.blade); d.position.set(x - .08, R + .36, 1.515); model.add(d); const ring = cyl(.24, .02, M.steel, x - .08, R + .36, 1.512, 'z'); ring.castShadow = false; }
pipe([[-2.1, R + .3, -.6], [-2.1, R + .3, -.2], [1.05, R + .3, -.2], [1.05, R + .3, 0]], .07, WARM);
pipe([[1.2, R + .16, .5], [-1.35, R + .16, .5], [-1.35, R + .16, -.36], [-1.35, TOP - .5, -.36]], .06, COLD);

/* ---------- plant room ---------- */
for (const [n, z] of [-1.55, .05, 1.65].entries()) {
  const x = 1.35;
  box(2.7, .1, .95, M.wall, x, B - .02, z);
  cyl(.27, 2.3, M.navy, x, B + .4, z + .2, 'x'); cyl(.21, 2.3, M.plant, x, B + .72, z - .2, 'x');
  for (const s of [-1.16, 1.16]) { cyl(.31, .07, M.steel, x + s, B + .4, z + .2, 'x'); cyl(.25, .07, M.steel, x + s, B + .72, z - .2, 'x'); }
  cyl(.24, .55, M.white, x + .25, B + 1.05, z + .1, 'x'); cyl(.3, .2, M.steel, x - .12, B + 1.05, z + .1, 'x');
  box(.4, .5, .1, M.white, x + .82, B + .98, z + .34); box(.26, .18, .02, M.navy, x + .82, B + 1.06, z + .4);
  pipe([[.2, B + .4, z + .2], [-.35, B + .4, z + .2], [-.35, B + 1.7, z + .2], [-1.35, B + 1.7, z + .2]], .075, COLD);
  pipe([[-1.7, B + 1.45, z - .2], [-.1, B + 1.45, z - .2], [-.1, B + .72, z - .2], [.25, B + .72, z - .2]], .075, WARM);
  if (n) { cyl(.16, .5, M.power, -2.3, B + .28, z, 'x'); cyl(.2, .16, M.navy, -1.95, B + .28, z, 'x'); box(.8, .08, .4, M.wall, -2.2, B, z); }
}
pipe([[-1.35, B + 1.7, 1.9], [-1.35, B + 1.7, -.2]], .1, COLD); pipe([[-1.7, B + 1.45, 1.6], [-1.7, B + 1.45, -.2]], .1, WARM);
box(.5, 1.25, .22, M.white, 3.7, B + .6, -2); box(.34, .24, .03, M.navy, 3.7, B + .92, -1.88);

/* ---------- glass skin: rolls up floor by floor ---------- */
const panels = [], bars = [];
lv.forEach(i => { for (let k = 0; k < 8; k++) panels.push([-W / 2 + (k + .5) * W / 8, i, D / 2 + .05, W / 8 - .03, .03]); for (let k = 0; k < 6; k++) panels.push([W / 2 + .05, i, -D / 2 + (k + .5) * D / 6, .03, D / 6 - .03]); });
const skin = many(unit, M.glass, panels.map(p => [p[0], 0, p[2]])); skin.receiveShadow = false;
const frame = many(unit, M.mullion, panels.map(p => [p[0], 0, p[2]]));
const o = new Object3D(); let skinAt = -1;
const roll = t => {
  if (Math.abs(t - skinAt) < .0005) return; skinAt = t;
  panels.forEach(([x, i, z, w, d], n) => {
    const p = ease(clamp(t * 1.9 - (FLOORS - 1 - i) * .085 - (n % 14) * .012)), h = Math.max(.0001, (H - .1) * (1 - p)), top = (i + 1) * H - .05;
    o.position.set(x, top - h / 2, z); o.scale.set(w, h, d); o.updateMatrix(); skin.setMatrixAt(n, o.matrix);
    o.position.y = top - h; if (p > .985) o.scale.setScalar(.0001); else o.scale.set(w + .03, .045, d + .02); o.updateMatrix(); frame.setMatrixAt(n, o.matrix);
  });
  skin.instanceMatrix.needsUpdate = frame.instanceMatrix.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
};

/* ---------- warm air leaving the roof ---------- */
const N = 54, puffs = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshBasicMaterial({ color: '#ef7a3e', transparent: true, opacity: .55 }), N);
puffs.frustumCulled = false; model.add(puffs);
const seeds = [...Array(N).keys()].map(i => { const a = i * 2.399, r = .32 * Math.sqrt((i % 18) / 18); return [[-2.1, -.7, .7][i % 3] + Math.cos(a) * r, -1.3 + Math.sin(a) * r, (i * .618) % 1]; });

/* ---------- light, shadow, camera ---------- */
const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: .13, color: '#0b2c4a' })); floor.rotation.x = -Math.PI / 2; floor.position.y = PIT - .19; floor.receiveShadow = true; scene.add(floor);
scene.add(new HemisphereLight('#ffffff', '#b9cbd9', 2.1));
const sun = new DirectionalLight('#fff1dc', 3.1); sun.position.set(9, 19, 13); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -12, near: 1, far: 50 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(sun);
const fill = new DirectionalLight('#cfe6fa', .9); fill.position.set(12, 6, -4); scene.add(fill);

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
const cam = new PerspectiveCamera(26, 1, .1, 120);

/* where the camera stands at each stop: what it looks at, compass angle, height angle, distance, how far the skin is rolled up */
const stops = [
  { at: [.3, 4.75, 0], turn: .62, tilt: .2, far: 37, open: 0 },
  { at: [0, TOP + .7, 0], turn: .5, tilt: .44, far: 18, open: .12 },
  { at: [1, 6.55, 0], turn: .5, tilt: .1, far: 13, open: 1 },
  { at: [-1.3, 3.5, 0], turn: .16, tilt: .06, far: 11.5, open: 1 },
  { at: [-.5, PIT + 1.05, 0], turn: .66, tilt: .19, far: 15, open: 1 },
  { at: [.3, 4.75, 0], turn: .95, tilt: .22, far: 37, open: 1 }
];
const steps = [...root.querySelectorAll('.step')], keys = [...root.querySelectorAll('.lift a')], tags = [...root.querySelectorAll('.tag')].map(el => ({ el, stop: +el.dataset.stop, p: new Vector3(...el.dataset.at.split(',').map(Number)) }));
let w = 0, h = 0, phone = false, goal = 0, now = -1, raf = 0, last = 0, shown = true, active = -1;
const size = () => {
  const s = root.querySelector('.stage'); w = s.clientWidth; h = s.clientHeight; phone = w < 900;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h;
  if (phone) cam.setViewOffset(w, h, 0, h * .2, w, h); else cam.setViewOffset(w, h, -w * .2, 0, w, h);
  read(); now = goal; wake();
};
const read = () => {
  const y = scrollY + innerHeight * .5; let g = 0;
  steps.forEach((s, i) => { const mid = s.offsetTop + root.offsetTop + s.offsetHeight / 2, next = steps[i + 1]; if (y >= mid) g = next ? i + clamp((y - mid) / (next.offsetTop + root.offsetTop + next.offsetHeight / 2 - mid)) : i; });
  goal = g;
};
const lerp = (a, b, t) => a + (b - a) * t, look = new Vector3(), v = new Vector3();
const place = g => {
  const i = Math.min(stops.length - 2, Math.floor(g)), t = ease(clamp((g - i - .12) / .76)), a = stops[i], b = stops[i + 1];
  const k = w / h, narrow = phone ? Math.max(1, .82 / k) * 1.12 : Math.max(1, 1.5 / k);
  const far = lerp(a.far, b.far, t) * narrow, turn = lerp(a.turn, b.turn, t), tilt = lerp(a.tilt, b.tilt, t);
  look.set(...a.at.map((x, n) => lerp(x, b.at[n], t)));
  cam.position.set(look.x + Math.sin(turn) * Math.cos(tilt) * far, look.y + Math.sin(tilt) * far, look.z + Math.cos(turn) * Math.cos(tilt) * far);
  cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  roll(lerp(a.open, b.open, t));
  const on = Math.round(g);
  if (on !== active) { active = on; keys.forEach((x, n) => x.toggleAttribute('data-on', n + 1 === on)); tags.forEach(x => x.el.classList.toggle('on', x.stop === on)); }
  tags.forEach(x => { if (x.stop !== on) return; v.copy(x.p).project(cam); x.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; });
};
const frameAt = t => {
  raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  const d = goal - now; now = calm || Math.abs(d) < .0004 ? goal : now + d * (1 - Math.exp(-dt * 7));
  place(calm ? Math.round(now) : now);
  if (!calm) {
    flows.forEach(f => { f.offset.x = (f.offset.x - dt * .55) % 1; }); fans.forEach((f, n) => { f.rotation.y += dt * (4 + n % 3); });
    const s = t / 1000; seeds.forEach(([x, z, p], n) => { const q = (s * .16 + p) % 1; o.position.set(x + Math.sin(q * 5 + n) * .12 * q, R + 1.4 + q * 1.4, z); o.scale.setScalar(.055 * Math.sin(q * Math.PI)); o.updateMatrix(); puffs.setMatrixAt(n, o.matrix); }); puffs.instanceMatrix.needsUpdate = true;
  } else puffs.visible = false;
  renderer.render(scene, cam); root.classList.add('ready');
  if (shown && !document.hidden && !calm) raf = requestAnimationFrame(frameAt);
};
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frameAt); } };
new IntersectionObserver(e => { shown = e[0].isIntersecting; if (shown) wake(); }).observe(root.querySelector('.stage'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown) wake(); });
addEventListener('scroll', () => { read(); if (shown) wake(); }, { passive: true });
canvas.addEventListener('webglcontextlost', () => root.classList.remove('ready'));
new ResizeObserver(size).observe(root.querySelector('.stage'));
