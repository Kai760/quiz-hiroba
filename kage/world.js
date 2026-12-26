// はこにわ（3D）。おひさまの ばしょから ほんものの かげを けいさんする
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { ITEMS, POSES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out = (t) => 1 - (1 - t) ** 3;
export const R = 3.8, C = V(0, .7, 0), WALL = -2, DARK = .66;
// az: 0=おく 90=みぎ 180=てまえ -90=ひだり / el: たかさ（90=まうえ）
export const sunDir = ([az, el]) => V(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
export const angle = (a, b) => sunDir(a).angleTo(sunDir(b)) / D;
const toSun = (d) => [Math.atan2(d.x, -d.z) / D, Math.asin(clamp(d.y, -1, 1)) / D];
const norm = (a) => ((a + 540) % 360) - 180;

/* ───────── ざいりょう ───────── */
const texLoader = new THREE.TextureLoader(), texs = {};
function tex(n, rep = 1, srgb = true) {
  const k = n + rep; if (texs[k]) return texs[k];
  const t = texLoader.load(`tex/${n}.webp`, () => { dirty = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (texs[k] = t);
}
let dirty = true;
const paints = {};
const paint = (c, rough = .5) => paints[c + rough] || (paints[c + rough] = new THREE.MeshStandardMaterial({ color: c, map: tex('wood'), roughness: rough, shadowSide: THREE.DoubleSide }));
const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p && p.add(o); return o; };
const lathe = (pts, n = 28) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(22), n);

/* ───────── きの にんぎょう（どんな ぽーずも できる） ───────── */
const SKIN = '#f3cda2';
function faceTex(girl) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = SKIN; x.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 284; x.fillStyle = 'rgba(240,110,100,.45)';
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 66, cy + 34, 21, 15, 0, 0, 7); x.fill(); }
  x.fillStyle = '#33221a'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 38, cy - 4, 10, 15, 0, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 38 + 4, cy - 10, 4, 0, 7); x.fill(); }
  x.strokeStyle = '#33221a'; x.lineCap = 'round'; x.lineWidth = 5; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 40, cy - 14, 24, -Math.PI * .5 - .5, -Math.PI * .5 + .5); x.stroke(); }
  if (girl) { x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 46, cy - 12); x.lineTo(cx + s * 57, cy - 19); x.stroke(); } }
  x.lineWidth = 6; x.strokeStyle = '#b5382c'; x.beginPath(); x.arc(cx, cy + 22, 23, .35, Math.PI - .35); x.stroke();
  x.fillStyle = '#dfa877'; x.beginPath(); x.ellipse(cx, cy + 18, 8, 6, 0, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const UA = .35, FA = .33, UL = .4, LL = .38, DOWN = V(0, -1, 0);
const dollGeo = {};
class Doll {
  constructor(girl) {
    const g = dollGeo, s = this; if (!g.head) {
      g.head = new THREE.SphereGeometry(.29, 40, 30); g.joint = new THREE.SphereGeometry(1, 20, 14);
      g.torso = lathe([[.001, 0], [.15, .01], [.178, .1], [.17, .26], [.185, .42], [.14, .52], [.07, .56], [.001, .565]]); g.hip = lathe([[.001, -.12], [.11, -.11], [.175, -.02], [.172, .08], [.001, .1]]);
      g.ua = lathe([[.001, .06], [.06, .045], [.07, -.03], [.06, -.2], [.05, -UA], [.001, -UA - .02]], 18); g.fa = lathe([[.001, .03], [.05, 0], [.053, -.08], [.04, -FA], [.001, -FA - .01]], 18);
      g.ul = lathe([[.001, .05], [.09, .02], [.095, -.1], [.075, -UL], [.001, -UL - .03]], 20); g.ll = lathe([[.001, .03], [.07, 0], [.075, -.1], [.052, -LL], [.001, -LL - .02]], 20);
      g.foot = new THREE.SphereGeometry(1, 22, 16); g.cap = new THREE.SphereGeometry(.315, 36, 18, 0, Math.PI * 2, 0, Math.PI * .46); g.hair = new THREE.SphereGeometry(.315, 36, 22, 0, Math.PI * 2, 0, Math.PI * .56);
      g.skirt = lathe([[.12, .1], [.17, .04], [.25, -.1], [.33, -.24], [.32, -.25], [.22, -.12], [.15, .02]], 32); g.tail = lathe([[.001, .02], [.05, 0], [.1, -.12], [.085, -.25], [.02, -.38], [.001, -.39]], 18);
    }
    const shirt = paint(girl ? '#ffc21c' : '#e8352b'), pants = paint(girl ? '#e84a86' : '#2467c9'), skin = paint(SKIN), shoe = paint(girl ? '#d9302b' : '#f4f1e8'), dark = paint('#4a2c1a');
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.girl = girl;
    mesh(g.hip, pants, this.body); if (girl) mesh(g.skirt, pants, this.body);
    this.chest = new THREE.Group(); this.chest.position.y = .06; this.body.add(this.chest); mesh(g.torso, shirt, this.chest);
    for (let i = 0; i < 2; i++) { const b = mesh(g.joint, skin, this.chest, 0, .2 + i * .13, .17 + i * .006); b.scale.setScalar(.018); }
    this.head = new THREE.Group(); this.head.position.y = .56; this.chest.add(this.head); const nk = mesh(g.joint, skin, this.head, 0, .01, 0); nk.scale.setScalar(.07);
    const fm = new THREE.MeshStandardMaterial({ map: girl ? (texs.fg ||= faceTex(true)) : (texs.fb ||= faceTex(false)), roughness: .45, shadowSide: THREE.DoubleSide }); mesh(g.head, fm, this.head, 0, .3, 0);
    for (const k of [-1, 1]) { const e = mesh(g.joint, skin, this.head, k * .285, .29, 0); e.scale.set(.045, .06, .045); }
    if (girl) { const h = mesh(g.hair, dark, this.head, 0, .31, -.02); h.rotation.x = -.42; for (const k of [-1, 1]) { const t = mesh(g.tail, dark, this.head, k * .31, .42, -.05); t.rotation.z = k * .55; const r = mesh(g.joint, pants, this.head, k * .3, .42, -.05); r.scale.setScalar(.055); } }
    else { const h = mesh(g.cap, paint('#1f9d4c'), this.head, 0, .33, -.01); h.rotation.x = -.3; const br = mesh(g.joint, paint('#1f9d4c'), this.head, 0, .455, .27); br.scale.set(.19, .02, .13); br.rotation.x = -.12; const bt = mesh(g.joint, paint('#f4f1e8'), this.head, 0, .63, -.1); bt.scale.setScalar(.035); const hb = mesh(g.hair, dark, this.head, 0, .3, -.012); hb.scale.setScalar(.965); hb.rotation.x = -.5; }
    this.limbs = {}; this.keys = [[this.chest, .0, .1, 0, .19], [this.body, 0, 0, 0, .17], [this.head, 0, .3, 0, .33]]; if (!girl) this.keys.push([this.head, 0, .46, .39, .02]);
    for (const [k, x] of [['L', 1], ['R', -1]]) {
      const limb = (p, px, py, ug, um, ul, lg, lm, ll, jr) => { const u = new THREE.Group(); u.position.set(px, py, 0); p.add(u); mesh(ug, um, u); const l = new THREE.Group(); l.position.y = -ul; u.add(l); const j = mesh(g.joint, skin, l); j.scale.setScalar(jr); mesh(lg, lm, l); return { u, l, x }; };
      const a = (this.limbs['a' + k] = limb(this.chest, x * .215, .43, g.ua, shirt, UA, g.fa, skin, FA, .052)), h = mesh(g.joint, skin, a.l, 0, -FA - .05, 0); h.scale.set(.058, .078, .05); const th = mesh(g.joint, skin, a.l, 0, -FA - .03, .055); th.scale.set(.02, .035, .025);
      const l = (this.limbs['l' + k] = limb(this.body, x * .1, -.03, g.ul, girl ? skin : pants, UL, g.ll, girl ? skin : pants, LL, .074)), f = mesh(g.foot, shoe, l.l, 0, -LL - .045, .05); f.scale.set(.082, .068, .145);
      this.keys.push([a.l, 0, -FA - .05, 0, .07], [a.l, 0, 0, 0, .055], [l.l, 0, 0, 0, .08], [l.l, 0, -LL - .045, .13, .062], [l.l, 0, -LL - .045, -.03, .066], [l.l, 0, -LL - .045, .05, .068]);
    }
    this.now = null; this.set('tatsu');
  }
  // ぽーず = うで・あしの むき（x は そとがわ）
  static full(p) {
    if (Array.isArray(p)) return p; const m = typeof p === 'string' && p.endsWith('~'), q = typeof p === 'string' ? POSES[m ? p.slice(0, -1) : p] : p, f = [], dn = [[.22, -1, .05], [.12, -1, .12]], lg = [[.06, -1, 0], [.02, -1, 0]];
    const P = { aL: dn, aR: dn, lL: lg, lR: lg, t: [0, 0, 0], b: [0, 0, 0], h: [0, 0, 0], ...q };
    const Q = m ? { aL: P.aR, aR: P.aL, lL: P.lR, lR: P.lL, t: [P.t[0], -P.t[1], -P.t[2]], b: [P.b[0], -P.b[1], -P.b[2]], h: [P.h[0], -P.h[1], -P.h[2]] } : P;
    for (const k of ['aL', 'aR', 'lL', 'lR']) f.push(...Q[k][0], ...Q[k][1]); f.push(...Q.t, ...Q.b, ...Q.h); return f;
  }
  set(p) {
    const f = Doll.full(p); this.now = f; let i = 0; const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = V(0, 0, 0);
    for (const k of ['aL', 'aR', 'lL', 'lR']) { const b = this.limbs[k]; q.setFromUnitVectors(DOWN, v.set(f[i] * b.x, f[i + 1], f[i + 2] + 1e-4).normalize()); b.u.quaternion.copy(q); q2.setFromUnitVectors(DOWN, v.set(f[i + 3] * b.x, f[i + 4], f[i + 5] + 1e-4).normalize()); b.l.quaternion.copy(q.invert().multiply(q2)); i += 6; }
    const e = (o) => { o.rotation.set(f[i] * D, f[i + 1] * D, f[i + 2] * D); i += 3; }; e(this.chest); e(this.body); e(this.head);
    this.body.position.set(0, 0, 0); this.root.updateWorldMatrix(true, true); const inv = this.root.matrixWorld.clone().invert();
    let lo = 9, x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const [o, x, y, z, r] of this.keys) { v.set(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(inv); lo = Math.min(lo, v.y - r); x0 = Math.min(x0, v.x - r); x1 = Math.max(x1, v.x + r); z0 = Math.min(z0, v.z - r); z1 = Math.max(z1, v.z + r); }
    const lie = clamp(Math.abs(f[27]) / 90 + Math.abs(f[29]) / 90, 0, 1); this.body.position.set(-(x0 + x1) / 2 * lie, -lo, -(z0 + z1) / 2 * lie);
    this.root.updateMatrixWorld(true);
  }
}

/* ───────── つみき ───────── */
const BLOCKS = {
  maru: () => [new THREE.SphereGeometry(.85, 48, 32), '#e8352b', .85], shikaku: () => [new THREE.BoxGeometry(1.5, 1.5, 1.5, 8, 8, 8), '#2f86e0', .75], enchu: () => [new THREE.CylinderGeometry(.62, .62, 1.9, 48, 10), '#ffb515', .95],
  ensui: () => [new THREE.ConeGeometry(.85, 1.9, 48, 12), '#26a352', .95], wa: () => [new THREE.TorusGeometry(.68, .24, 24, 56), '#a44ad8', .92], sankaku: () => { const g = new THREE.CylinderGeometry(1.08, 1.08, .7, 3, 4); g.rotateX(-Math.PI / 2); return [g, '#f0688f', .54]; },
  hoshi: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .36, bevelSize: .04, bevelThickness: .04 }); g.translate(0, 0, -.18); return [g, '#ffc61c', .85]; },
  haato: () => { const s = new THREE.Shape(); s.moveTo(0, -.95); s.bezierCurveTo(-1.25, -.1, -1.05, .95, -.45, .85); s.bezierCurveTo(-.15, .8, 0, .55, 0, .42); s.bezierCurveTo(0, .55, .15, .8, .45, .85); s.bezierCurveTo(1.05, .95, 1.25, -.1, 0, -.95); const g = new THREE.ExtrudeGeometry(s, { depth: .36, bevelSize: .04, bevelThickness: .04, curveSegments: 20 }); g.translate(0, 0, -.18); return [g, '#ee4266', .98]; },
};

/* ───────── もの ───────── */
const gl = new GLTFLoader(), models = {};
export function loadItem(id) {
  if (id === 'boy' || id === 'girl' || BLOCKS[id]) return Promise.resolve();
  return (models[id] ||= gl.loadAsync(`model/${id}.glb`).then((g) => { const s = g.scene; s.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; if (o.material.transparent || o.material.alphaTest) { o.material.transparent = false; o.material.alphaTest = .5; } if (o.material.map) o.material.map.anisotropy = 4; } }); return (models[id].s = s); }).catch((e) => { delete models[id]; throw e; }));
}
// spec: {id,x,z,rot,pose,s}
function makeThing(spec) {
  const t = new THREE.Group(), I = ITEMS[spec.id]; t.spec = spec; let o;
  if (spec.id === 'boy' || spec.id === 'girl') { t.doll = new Doll(spec.id === 'girl'); t.doll.set(spec.pose || 'tatsu'); o = t.doll.root; }
  else if (BLOCKS[spec.id]) { const [g, c, y] = BLOCKS[spec.id](); o = mesh(g, paint(c, .42), null, 0, y, 0); }
  else o = models[spec.id].s.clone();
  const spin = new THREE.Group(); spin.rotation.y = (I.r || 0) * D; spin.add(o); t.inner = new THREE.Group(); t.inner.add(spin); t.add(t.inner); t.inner.rotation.y = (spec.rot || 0) * D; if (spec.tilt) { spin.rotation.z = spec.tilt * D; t.inner.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(t.inner, true); spin.position.y = -b.min.y; spin.position.x = -(b.min.x + b.max.x) / 2; }
  t.position.set(spec.x || 0, 0, spec.z || 0); t.scale.setScalar(spec.s || 1); t.updateMatrixWorld(true); return t;
}
const ghosts = new Map(), ghostOf = (m) => { if (!ghosts.has(m)) { const g = m.clone(); g.colorWrite = false; g.depthWrite = false; ghosts.set(m, g); } return ghosts.get(m); };
export function shadowOnly(t) { t.traverse((o) => { if (o.isMesh) { o.material = ghostOf(o.material); o.receiveShadow = false; } }); t.isGhost = true; return t; }
export function noCast(t) { t.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); return t; }
function verts(group) {
  const a = []; group.updateMatrixWorld(true); group.traverse((o) => { if (!o.isMesh || o.userData.skip) return; const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 220)), A = p.array, n = p.itemSize, ex = [0, 0, 0, 0, 0, 0]; if (st > 1 && !p.isInterleavedBufferAttribute) { for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { if (A[i * n + k] < A[ex[k] * n + k]) ex[k] = i; if (A[i * n + k] > A[ex[k + 3] * n + k]) ex[k + 3] = i; } for (const i of ex) a.push(V(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); } for (let i = 0; i < p.count; i += st) a.push(V(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); }); return a;
}
export function hit(p, d, wall) { let t = p.y / d.y; if (wall && d.z > 0) { const w = (p.z - WALL) / d.z; if (w < t && w > 0) t = w; } return p.clone().addScaledVector(d, -t); }

/* ───────── おひさまの え ───────── */
function sunTex(mood) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let g = x.createRadialGradient(220, 190, 20, 256, 256, 250); g.addColorStop(0, '#fffbd0'); g.addColorStop(.4, '#ffdf3f'); g.addColorStop(.8, '#ffae12'); g.addColorStop(1, '#f58a08'); x.fillStyle = g; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
  x.fillStyle = 'rgba(240,80,40,.42)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(256 + s * 136, 304, 38, 27, 0, 0, 7); x.fill(); }
  x.strokeStyle = x.fillStyle = '#5a2608'; x.lineCap = 'round'; x.lineWidth = 17;
  for (const s of [-1, 1]) { x.beginPath(); if (mood === 'happy') { x.arc(256 + s * 80, 236, 33, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } else { x.ellipse(256 + s * 80, 222, 19, 29, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(256 + s * 80 + 7, 211, 8, 0, 7); x.fill(); x.fillStyle = '#5a2608'; } }
  x.beginPath(); if (mood === 'happy') { x.moveTo(190, 296); x.quadraticCurveTo(256, 400, 322, 296); x.closePath(); x.fillStyle = '#b3261a'; x.fill(); x.lineWidth = 12; x.lineJoin = 'round'; x.stroke(); } else { x.arc(256, 270, 64, .35, Math.PI - .35); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rayTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.translate(256, 256); for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); const l = i % 2 ? 214 : 246, g = x.createLinearGradient(150, 0, l, 0); g.addColorStop(0, 'rgba(255,196,30,1)'); g.addColorStop(1, 'rgba(255,170,20,.75)'); x.fillStyle = g; x.beginPath(); x.moveTo(158, -27); x.quadraticCurveTo(206, -8, l, 0); x.quadraticCurveTo(206, 8, 158, 27); x.closePath(); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// かべの れんが（そらいろ。すなの いろと まざらない）
function brickTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), cols = ['#7fbef7', '#8fc8fa', '#74b5f0', '#88c4f8'];
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 2; k++) { const o = r % 2 ? 128 : 0; x.fillStyle = cols[(r * 3 + k + 4) % 4]; x.beginPath(); x.roundRect ? x.roundRect(k * 256 + o + 9, r * 128 + 9, 238, 110, 14) : x.rect(k * 256 + o + 9, r * 128 + 9, 238, 110); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 3); t.anisotropy = 8; return t;
}
// おひさまの ぼう（てんせん）
function dashTex() { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 36); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(.45, 'rgba(255,215,110,.42)'); g.addColorStop(1, 'rgba(255,205,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ───────── せかい ───────── */
export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0, 0);
    const s = (this.scene = new THREE.Scene()); this.cam = new THREE.PerspectiveCamera(28, 1, .5, 400); this.canvas = canvas; this.tweens = new Set(); this.onFrame = null;
    this.key = new THREE.DirectionalLight('#fff', 3); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .03; this.key.shadow.radius = 1.6; s.add(this.key, this.key.target);
    this.hemi = new THREE.HemisphereLight('#dcefff', '#c9a878', 1.15); s.add(this.hemi);
    const es = new THREE.Scene(), em = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.62,.5,.36),mix(vec3(.95,.97,1.),vec3(.45,.7,1.),smoothstep(0.,.9,h)),smoothstep(-.12,.12,h));c+=vec3(2.6)*smoothstep(.93,.97,normalize(p+vec3(3.,0.,3.)).y);gl_FragColor=vec4(c,1.);}' })); es.add(em); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(es, .02).texture; s.environmentIntensity = .55; pm.dispose();
    this.buildStage(); this.buildSun(); this.main = new THREE.Group(); s.add(this.main); this.group = this.main;
    this.sun = [60, 40]; this.shade = 0; this.wall = false; this.view = { yaw: 0, pitch: 24, fov: 20, size: 3, x: 0, y: .8, z: 0 }; this.setWall(false); this.setSun(this.sun);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { this.touch(); }); this.t0 = 0; this.run = this.run.bind(this); requestAnimationFrame(this.run);
  }
  buildStage() {
    const s = this.scene, G = (this.stage = new THREE.Group()); s.add(G);
    const flat = (r0, r1, m, y) => { const g = r0 ? new THREE.RingGeometry(r0, r1, 96, 1) : new THREE.CircleGeometry(r1, 96), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 10, p.getY(i) / 10); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y; G.add(o); return o; };
    flat(0, 5.5, new THREE.MeshStandardMaterial({ map: tex('sand', 5), normalMap: tex('sand_n', 5, false), normalScale: new THREE.Vector2(.25, .25), roughness: 1 }), 0);
    flat(5.5, 6.7, new THREE.MeshStandardMaterial({ map: tex('grass', 4), roughness: 1 }), 0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.5, .7, 96, 1, true), new THREE.MeshStandardMaterial({ map: tex('floor', 3), roughness: .6 })); rim.position.y = -.351; G.add(rim);
    // かげは この すなの うえの とうめいな まくに おちる
    const sm = (this.shadowMat = new THREE.ShadowMaterial({ color: '#140f2b', opacity: DARK })); const sh = flat(0, 6.7, sm, .012); sh.receiveShadow = true;
    this.wallG = new THREE.Group(); this.wallG.position.set(0, 0, WALL); s.add(this.wallG); const wm = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.6, .25), [0, 0, 0, 0, new THREE.MeshStandardMaterial({ map: brickTex(), roughness: .85 }), 0].map((m) => m || new THREE.MeshStandardMaterial({ map: tex('floor', 1), roughness: .7 }))); wm.position.set(0, 1.8, -.125); this.wallG.add(wm); const ws = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.588), sm); ws.position.set(0, 1.806, .012); ws.receiveShadow = true; this.wallG.add(ws);
    // かべの ふち（うえと よこの き、したの はば木）。すなと まざらないように
    const fm = new THREE.MeshStandardMaterial({ color: '#9a5b2c', map: tex('wood', 1), roughness: .7 }), bar = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fm); o.position.set(x, y, z); o.castShadow = true; this.wallG.add(o); };
    bar(8.8, .26, .5, 0, 3.6 + .13, -.1); bar(.26, 3.86, .5, -4.33, 1.93, -.1); bar(.26, 3.86, .5, 4.33, 1.93, -.1); bar(8.4, .14, .06, 0, .07, .03);
    // ひがし・にしの かんばん
    this.signs = new THREE.Group(); s.add(this.signs); const sign = (t, x) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d'), draw = () => { k.fillStyle = '#fff6df'; k.fillRect(0, 0, 256, 128); k.strokeStyle = '#8a5a2b'; k.lineWidth = 14; k.strokeRect(7, 7, 242, 114); k.fillStyle = '#4a2c12'; k.font = '900 66px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 128, 66); }; draw(); const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; document.fonts?.ready.then(() => { draw(); ct.needsUpdate = true; }); const g = new THREE.Group(); g.position.set(x, 0, .9); const p = mesh(new THREE.CylinderGeometry(.05, .05, .7), paint('#a06a35'), g, 0, .35, -.04), b = mesh(new THREE.BoxGeometry(1.25, .64, .06), [0, 0, 0, 0, new THREE.MeshStandardMaterial({ map: ct, roughness: .8 }), 0].map((m) => m || paint('#a06a35')), g, 0, .85, 0); p.castShadow = b.castShadow = false; this.signs.add(g); }; sign('ひがし', -3.6); sign('にし', 3.6); this.signs.visible = false;
    // ひかりの せん
    this.rays = new THREE.Group(); s.add(this.rays); this.rayMat = new THREE.MeshBasicMaterial({ color: '#ffd92e', transparent: true, opacity: .9, depthWrite: false, toneMapped: false }); this.rayGeo = new THREE.CylinderGeometry(.032, .032, 1, 8, 1, true); this.rayGeo.translate(0, -.5, 0);
    this.dotGeo = new THREE.SphereGeometry(.085, 16, 12);
  }
  buildSun() {
    const s = this.scene; this.faces = { calm: sunTex('calm'), happy: sunTex('happy') }; const gt = glowTex(), rt = rayTex();
    this.sunG = new THREE.Group(); s.add(this.sunG); const sp = (map, size, o, ro) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.scale.setScalar(size); m.renderOrder = ro; this.sunG.add(m); return m; };
    this.glow = sp(gt, 3, .85, 3); this.corona = sp(rt, 1.75, 1, 4); this.face = sp(this.faces.calm, 1.02, 1, 5);
    class Arc extends THREE.Curve { getPoint(t, o = V(0, 0, 0)) { const a = (-10.6 + t * 201.2) * D; return o.set(Math.cos(a) * R, Math.sin(a) * R, 0); } } this.arcGeo = (r) => new THREE.TubeGeometry(new Arc(), 100, r, 8); this.arcTo = (g, el) => g.setDrawRange(0, Math.round((el + 10.6) / 201.2 * 100) * 48); this.railMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .3, metalness: .1, transparent: true, opacity: .92, depthWrite: false });
    this.rail = new THREE.Group(); s.add(this.rail); this.railGeo = this.arcGeo(.04); this.rail.add(new THREE.Mesh(this.railGeo, this.railMat)); this.rail.position.copy(C);
    const rr = Math.sqrt(R * R - C.y * C.y); const ring = (this.ring = new THREE.Mesh(new THREE.RingGeometry(rr - .07, rr + .07, 96), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5, transparent: true, opacity: .75 }))); ring.rotation.x = -Math.PI / 2; ring.position.y = .009; s.add(ring);
    // おひさまの まっしたへ おりる てんせんの ぼうと、じめんの しるし。1まいの えで おくか てまえか わかるように
    this.pole = new THREE.Group(); s.add(this.pole); this.dash = dashTex(); const pg = new THREE.CylinderGeometry(.05, .05, 1, 10, 1, true); pg.translate(0, -.5, 0);
    this.poleM = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: '#ff9d00', alphaMap: this.dash, transparent: true, alphaTest: .5, toneMapped: false })); this.pole.add(this.poleM);
    const fg = new THREE.Group(); fg.rotation.x = -Math.PI / 2; fg.position.y = .02; this.pole.add(fg); this.foot = fg;
    fg.add(new THREE.Mesh(new THREE.CircleGeometry(.3, 40), new THREE.MeshBasicMaterial({ color: '#ffc21a', transparent: true, opacity: .9, depthWrite: false, toneMapped: false })));
    fg.add(new THREE.Mesh(new THREE.RingGeometry(.3, .42, 40), new THREE.MeshBasicMaterial({ color: '#ff8a00', transparent: true, opacity: .95, depthWrite: false, toneMapped: false })));
    fg.children.forEach((m) => { m.renderOrder = 1; });
    this.cands = new THREE.Group(); s.add(this.cands); this.candMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .3, transparent: true, opacity: .85, depthWrite: false });
  }
  /* おひさま */
  sunPos(sun = this.sun) { return sunDir(sun).multiplyScalar(R).add(C); }
  setSun(s, keepRail) { this.sun = [norm(s[0]), clamp(s[1], 3, 90)]; this.sunG.position.copy(this.sunPos()); this.placePole(); if (!keepRail) { if (s[1] < 88) this.rail.rotation.y = (90 - this.sun[0]) * D; } this.arcTo(this.railGeo, keepRail || Math.abs(Math.cos(this.sun[0] * D)) < .6 || this.sun[1] > 80 ? 190.6 : this.sun[1]); this.mood(this.sun[1]); this.light(); }
  placePole() { const p = this.sunPos(), h = Math.max(.01, p.y - .02); this.pole.position.set(p.x, 0, p.z); this.poleM.position.y = p.y; this.poleM.scale.y = h; this.dash.repeat.set(1, h / .26); this.pole.visible = this.sunG.visible && this.sun[1] < 80 && this.poleOn !== false; dirty = true; }
  mood(el) { // ひくいと ゆうやけいろ
    const t = clamp((el - 8) / 34, 0, 1); this.warm = 1 - t; this.key.color.set('#ffb066').lerp(new THREE.Color('#fff6e6'), t); this.key.intensity = mix(2.5, 3.1, t); this.hemi.color.set('#ffd9c0').lerp(new THREE.Color('#dcefff'), t); this.onMood && this.onMood(this.warm);
  }
  light(group = this.group, sun = this.sun) {
    const d = sunDir(sun); let c = group.bound; if (!c) { const b = new THREE.Box3(); for (const t of group.children) b.expandByObject(t, true); const sp = b.isEmpty() ? new THREE.Sphere(V(0, .8, 0), 1.5) : b.getBoundingSphere(new THREE.Sphere()); c = group.bound = sp; }
    const L = this.key, k = L.shadow.camera, r = c.radius + (group.hop || 0) + .12; L.position.copy(c.center).addScaledVector(d, 24); L.target.position.copy(c.center); L.updateMatrixWorld(); L.target.updateMatrixWorld(); k.left = k.bottom = -r; k.right = k.top = r; k.near = 24 - r; k.far = 24 + r + 22; k.updateProjectionMatrix(); this.r.shadowMap.needsUpdate = true; dirty = true;
  }
  touch() { this.group.bound = null; this.light(); }
  setShade(v) { this.shade = v; this.key.shadow.intensity = v; dirty = true; }
  setWall(v) { this.wall = v; this.wallG.visible = v; }
  showSun(v, rail = v) { this.sunG.visible = v; this.rail.visible = rail; this.ring.visible = rail || v; this.placePole(); }
  happy(v) { this.face.material.map = v ? this.faces.happy : this.faces.calm; dirty = true; }
  /* もの */
  build(specs) { const g = new THREE.Group(); specs.forEach((s) => g.add(makeThing(s))); g.updateMatrixWorld(true); return g; }
  setMain(g) { this.scene.remove(this.main); this.main = this.group = g; this.scene.add(g); this.clearRays(); this.clearTarget(); this.clearCands(); this.light(); }
  // sun a で てらしたとき、sun b の かげに みえるように ゆがめる（まちがいの かげ）
  skew(t, b, a = this.sun) { const A = sunDir(a), B = sunDir(b), m = new THREE.Matrix4().set(1, A.x / A.y - B.x / B.y, 0, 0, 0, 1, 0, 0, 0, A.z / A.y - B.z / B.y, 1, 0, 0, 0, 0, 1), w = new THREE.Group(), p = t.position.clone(); t.position.set(0, 0, 0); w.add(t); w.matrixAutoUpdate = false; w.matrix.copy(new THREE.Matrix4().makeTranslation(p.x, 0, p.z).multiply(m)); w.updateMatrixWorld(true); return w; }
  target(specs, sun) { this.clearTarget(); const d = sunDir(sun), g = this.build(specs), m = new THREE.MeshBasicMaterial({ color: '#ffd60a', side: THREE.DoubleSide, toneMapped: false }); g.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } }); g.matrixAutoUpdate = false; g.matrix.set(1, -d.x / d.y, 0, 0, 0, 0, 0, .006, 0, -d.z / d.y, 1, 0, 0, 0, 0, 1); g.updateMatrixWorld(true); this.tg = g; this.scene.add(g); dirty = true; }
  clearTarget() { if (this.tg) { this.scene.remove(this.tg); this.tg = null; } }
  candidates(list) { this.clearCands(); for (const [az, el] of list) { const ag = this.arcGeo(.035), g = new THREE.Group(); this.arcTo(ag, el); g.add(new THREE.Mesh(ag, this.candMat)); g.rotation.y = (90 - az) * D; g.position.copy(C); this.cands.add(g); } dirty = true; }
  clearCands() { this.cands.clear(); }
  /* ひかりの せん: おひさま → からだの はし → じめん */
  async showRays(group = this.group, sun = this.sun) {
    this.clearRays(); const d = sunDir(sun), vs = verts(group), side = V(-d.z, 0, d.x).normalize(), pick = [], far = V(-d.x, 0, -d.z).normalize(); const best = (f) => { let b = null, m = -1e9; for (const p of vs) { const q = hit(p, d, this.wall), k = f(q, p); if (k > m) { m = k; b = [p, q]; } } pick.push(b); };
    if (sun[1] > 80) { best((q) => q.x); best((q) => -q.x); } else { best((q) => far.dot(q) + q.y * .9); best((q, p) => side.dot(q) + p.y * .25); best((q, p) => -side.dot(q) + p.y * .25); }
    for (const [p, q] of pick) { const s = p.clone().addScaledVector(d, Math.max(.4, R - .3 - p.clone().sub(C).dot(d))), L = s.distanceTo(q), m = new THREE.Mesh(this.rayGeo, this.rayMat); m.position.copy(s); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); m.scale.y = .001; m.renderOrder = 2; this.rays.add(m); const dot = new THREE.Mesh(this.dotGeo, this.rayMat); dot.position.copy(q); dot.visible = false; this.rays.add(dot); this.tween(.9, (t) => { m.scale.y = Math.max(.001, L * t); if (t === 1) dot.visible = true; }, out); }
    await new Promise((r) => setTimeout(r, 950));
  }
  clearRays() { this.rays.clear(); dirty = true; }
  /* かめら */
  points(group, sun, o = {}) { const p = verts(group); if (sun) { const d = sunDir(sun); p.push(...p.map((v) => { const q = hit(v, d, this.wall); const l = Math.hypot(q.x, q.z), k = o.cap || 6.4; return l > k ? q.multiplyScalar(k / l) : q; })); } if (o.sun) { const c = this.sunPos(o.sun); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) p.push(V(c.x + x * .8, Math.max(0, c.y + y * .8), c.z + z * .8)); } return p; }
  dome(sun) { const p = []; for (let a = 0; a < 360; a += 20) for (const e of [0, 30, 60, 90]) p.push(sunDir([a, e]).multiplyScalar(R + .65).add(V(0, e ? C.y : .2, 0))); return p; }
  fit(pts, yaw, pitch, aspect, fov = 20, pad = .06, low = 0) {
    const f = V(-Math.sin(yaw * D) * Math.cos(pitch * D), -Math.sin(pitch * D), -Math.cos(yaw * D) * Math.cos(pitch * D)), rt = V(Math.cos(yaw * D), 0, -Math.sin(yaw * D)), up = rt.clone().cross(f), t = Math.tan(fov * D / 2), o = V(0, .8, 0); let dist = 14;
    for (let i = 0; i < 14; i++) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const e = o.clone().addScaledVector(f, -dist); for (const p of pts) { const q = p.clone().sub(e), z = Math.max(.5, q.dot(f)), x = q.dot(rt) / z / t / aspect, y = q.dot(up) / z / t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } o.addScaledVector(rt, (x0 + x1) / 2 * t * aspect * dist).addScaledVector(up, (y0 + y1) / 2 * t * dist); dist *= mix(1, Math.max(x1 - x0, y1 - y0) / 2 / (1 - pad), .9); dist = clamp(dist, 2, 300); }
    if (low) { o.addScaledVector(up, -low * t * dist); dist *= 1 + low; }
    return { yaw, pitch, fov, size: dist * t, x: o.x, y: o.y, z: o.z };
  }
  place(cam, v, aspect) { const d = v.size / Math.tan(v.fov * D / 2), p = v.pitch * D, y = v.yaw * D; cam.fov = v.fov; cam.aspect = aspect; cam.near = Math.max(.3, d - 13); cam.far = d + 30; cam.position.set(v.x + Math.sin(y) * Math.cos(p) * d, v.y + Math.sin(p) * d, v.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(v.x, v.y, v.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  look(v, sec = 0) { const a = { ...this.view }, b = { ...v }; while (b.yaw - a.yaw > 180) b.yaw -= 360; while (b.yaw - a.yaw < -180) b.yaw += 360; this.camT && this.tweens.delete(this.camT); if (!sec) { this.view = b; dirty = true; return Promise.resolve(); } return new Promise((r) => { this.camT = this.tween(sec, (t) => { for (const k in b) this.view[k] = mix(a[k], b[k], t); if (t === 1) r(); }); }); }
  get aspect() { return this.w / this.h; }
  resize(w, h) { if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.r.setSize(w, h, false); dirty = true; }
  /* えらぶ えを つくる */
  snap(cv, w, h, { group, sun, shade = 1, view, wall = this.wall, bare, signs }) {
    const pr = this.r.getPixelRatio(), keep = [this.sunG, this.pole, this.rail, this.ring, this.rays, this.cands, this.signs, this.main], vis = keep.map((o) => o.visible), sh = this.shade, wl = this.wall; w = Math.min(w, this.w); h = Math.min(h, this.h);
    keep.forEach((o) => { o.visible = false; }); if (this.tg) this.tg.visible = false; this.setWall(wall); if (group !== this.main) this.scene.add(group); group.visible = true; this.light(group, sun); this.key.shadow.intensity = shade; if (bare) this.stage.visible = this.wallG.visible = false; if (signs) this.signs.visible = true;
    cv.width = Math.round(w * pr); cv.height = Math.round(h * pr); this.place(this.cam, view, w / h); this.r.setScissorTest(true); this.r.setViewport(0, 0, w, h); this.r.setScissor(0, 0, w, h); this.r.clear(); this.r.render(this.scene, this.cam);
    const src = this.r.domElement; cv.getContext('2d').drawImage(src, 0, src.height - cv.height, cv.width, cv.height, 0, 0, cv.width, cv.height);
    this.r.setScissorTest(false); this.r.setViewport(0, 0, this.w, this.h); if (group !== this.main) this.scene.remove(group); keep.forEach((o, i) => { o.visible = vis[i]; }); this.stage.visible = true; if (this.tg) this.tg.visible = true; this.setWall(wl); this.key.shadow.intensity = sh; this.light(); this.draw();
  }
  /* うごき */
  tween(sec, f, e = ease) { const t = { t: 0, sec, f, e }; this.tweens.add(t); return t; }
  hop(t, n = 2, h = .75) { if (t.hopping) return; t.hopping = true; const g = this.group; g.hop = h; g.bound = null; this.tween(.5 * n, (k) => { const a = (k * n) % 1, y = k === 1 ? 0 : 4 * h * a * (1 - a) * (1 - Math.floor(k * n) * .3); t.position.y = y; const q = 1 + (k === 1 ? 0 : Math.sin(k * n * Math.PI * 2 + 1.2) * .05); t.inner.scale.set(2 - q, q, 2 - q); if (k === 1) { t.hopping = false; t.inner.scale.set(1, 1, 1); } this.light(); }, (x) => x); }
  pose(t, p, sec = .45) { if (!t.doll) return; const a = t.doll.now, b = Doll.full(p); t.poseT && this.tweens.delete(t.poseT); t.poseT = this.tween(sec, (k) => { t.doll.set(a.map((v, i) => mix(v, b[i], k))); this.touch(); }); }
  moveSun(to, sec, rail = true) { const a = sunDir(this.sun), b = sunDir(to), w = a.angleTo(b); this.sunT && this.tweens.delete(this.sunT); return new Promise((r) => { this.sunT = this.tween(sec, (t) => { if (t === 1) { this.setSun(to, !rail); return r(); } const s = w < .01 ? b.clone() : a.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(b, Math.sin(t * w) / Math.sin(w)); this.setSun(toSun(s), !rail); }); }); }
  fade(to, sec = .8) { const a = this.shade; return new Promise((r) => { this.tween(sec, (t) => { this.setShade(mix(a, to, t)); if (t === 1) r(); }); }); }
  stop() { this.tweens.clear(); }
  run(t) {
    requestAnimationFrame(this.run); const dt = Math.min(.05, (t - this.t0) / 1000); this.t0 = t; if (!this.w || document.hidden || this.off) return;
    for (const w of [...this.tweens]) { w.t = Math.min(1, w.t + dt / w.sec); if (w.t === 1) this.tweens.delete(w); w.f(w.t === 1 ? 1 : w.e(w.t)); dirty = true; }
    this.tick && this.tick(dt); if (this.sunG.visible) { this.corona.material.rotation = t / 3000; const b = 1 + Math.sin(t / 500) * .035; this.corona.scale.setScalar(1.75 * b * (this.big || 1)); this.face.scale.setScalar(1.02 * (this.big || 1)); this.even = !this.even; if (this.even) dirty = true; }
    if (dirty) this.draw();
  }
  draw() { dirty = false; this.place(this.cam, this.view, this.w / this.h); const f = V(0, 0, 0).subVectors(this.cam.position, this.sunG.position).setLength(.12); this.face.position.copy(f); this.corona.position.copy(f).multiplyScalar(.6); this.r.render(this.scene, this.cam); this.onFrame && this.onFrame(); }
  project(p) { const v = p.clone().project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  /* ゆび → おひさま */
  ray(x, y) { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); return rc; }
  domePick(x, y, min = 10, goal = null) {
    const { origin: o, direction: d } = this.ray(x, y).ray, oc = o.clone().sub(C), b = oc.dot(d), q = b * b - oc.lengthSq() + R * R, c = []; if (q > 0) for (const s of [-1, 1]) c.push(toSun(o.clone().addScaledVector(d, -b + s * Math.sqrt(q)).sub(C).normalize())); else c.push(toSun(oc.clone().addScaledVector(d, -b).normalize()));
    const ok = c.filter((s) => s[1] >= min); if (goal) { const n = ok.find((s) => angle(s, goal) < 8); if (n) return n; } // おくと てまえが かさなる ときは こたえの ほうを えらぶ
    if (ok.length) return ok.sort((a, e) => angle(a, this.sun) - angle(e, this.sun))[0];
    const g = o.clone().addScaledVector(d, -(o.y - C.y) / d.y); return [Math.abs(d.y) < .01 || d.y > 0 ? toSun(g)[0] : Math.atan2(g.x, -g.z) / D, min];
  }
  railPick(x, y, az, min = 10) { let b = null, m = 1e9; for (let a = min; a <= 180 - min; a += 1) { const s = a <= 90 ? [az, a] : [az + 180, 180 - a], p = this.project(this.sunPos(s)), k = Math.hypot(p[0] - x, p[1] - y); if (k < m) { m = k; b = s; } } return b; }
  pick(x, y) { const h = this.ray(x, y).intersectObjects(this.main.children.filter((t) => !t.isGhost), true)[0]; if (!h) return null; let o = h.object; while (o.parent !== this.main) o = o.parent; return o; }
}
