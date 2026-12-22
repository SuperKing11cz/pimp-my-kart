// Scenery, karts and particles. All models are built from primitives merged into one
// vertex-coloured mesh each, which keeps draw calls low enough for four split screens.
const col = h => new THREE.Color(h).convertSRGBToLinear();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const G = {
  ball: new THREE.SphereGeometry(1, 16, 12), dome: new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 20), cone: new THREE.ConeGeometry(1, 1, 14),
  cup: new THREE.CylinderGeometry(1, .72, 1, 24, 1), ring: new THREE.TorusGeometry(1, .16, 8, 24), loop: new THREE.TorusGeometry(1, .2, 8, 16, Math.PI * 1.3),
  wedge: new THREE.CylinderGeometry(1, 1, 1, 8, 1, false, 0, .8),
};
class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.m = new THREE.Matrix4(); }
  add(g, c, p = [0,0,0], s = 1, r = [0,0,0]) {
    const sc = typeof s === 'number' ? [s, s, s] : s;
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...sc)).premultiply(this.m);
    const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), k = col(c);
    const a = q.attributes.position.array, n = q.attributes.normal.array;
    for (let i = 0; i < a.length; i++) { this.pos.push(a[i]); this.nor.push(n[i]); }
    for (let i = 0; i < a.length / 3; i++) this.col.push(k.r, k.g, k.b);
    return this;
  }
  at(x, y, z, ry, s, fn) {
    const old = this.m; this.m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s, s));
    fn(this); this.m = old;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
    return new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
}
const PROPS = [ // roadside junk: [footprint radius, builder]
  [2.6, k => { k.add(G.cyl, '#6b3d22', [0,1.5,0], [1.2,3,1.2]).add(G.ring, '#4a2816', [0,2.2,0], [1.2,1.2,.6], [Math.PI / 2,0,0]).add(G.ring, '#4a2816', [0,.9,0], [1.2,1.2,.6], [Math.PI / 2,0,0]).add(G.cyl, '#1c120c', [0,3.02,0], [1.05,.1,1.05]); }, 'fire'],
  [4.4, k => { k.add(G.box, '#2f5a45', [0,1.8,0], [7,3.2,3.6]).add(G.box, '#244636', [-1.8,3.6,-.2], [3.3,.25,3.8], [.12,0,0]).add(G.box, '#244636', [1.8,4.3,-1.4], [3.3,.25,3.2], [-1.1,0,0]); for (const x of [-2.6,0,2.6]) k.add(G.box, '#244636', [x,1.8,1.85], [.3,3,.2]); k.add(G.ball, '#17181a', [1.6,3.6,.2], [1.3,.9,1.1]).add(G.ball, '#d8d4c4', [2.6,3.4,.6], [.8,.7,.8]); }],
  [4, k => { const c = ['#48698a','#a4502f','#6c7a3c'][k.n = (k.n || 0) + 1, k.n % 3]; const g = new THREE.CylinderGeometry(3, 3, 6, 3, 1); k.add(g, c, [0,1.45,0], [1,1,1], [Math.PI / 2, Math.PI / 6 * 0 ,0]).add(G.box, '#14110f', [0,1.1,3.02], [1.6,2.1,.1]).add(G.box, '#8d6b45', [0,.12,4.2], [3,.2,2.4]); }],
  [2.8, k => { for (const [x,z,r,y] of [[0,0,1.4,1],[1.7,.6,1.1,.8],[-1.3,1,1.2,.8],[.4,-1.4,1,.7],[.2,.5,1,2.1]]) k.add(G.ball, '#1b1d20', [x,y,z], [r,r * .85,r]).add(G.cone, '#1b1d20', [x,y + r * .95,z], [.3,.5,.3]); }],
  [3.6, k => { k.add(G.box, '#a27a4c', [0,1.3,0], [3.6,2.6,3]).add(G.box, '#8a6540', [0,2.65,1.9], [3.6,.1,1.4], [.5,0,0]).add(G.box, '#b58a58', [2.6,.8,1], [2,1.6,2], [0,.5,0]).add(G.box, '#14100c', [0,1.1,1.53], [2,2,.05]).add(G.box, '#5c6b78', [0,.15,3], [2,.25,3]); }],
  [3.2, k => { k.add(G.box, '#7a3b32', [0,.9,0], [5.4,1,2.3]).add(G.box, '#8a4539', [0,2,-1], [5.4,1.8,.7]).add(G.box, '#6b322a', [-2.6,1.5,0], [.7,1.4,2.3]).add(G.box, '#6b322a', [2.6,1.5,0], [.7,1.4,2.3]).add(G.box, '#d8c9a0', [.8,1.6,.2], [1.6,.35,1.4], [0,.3,.1]); }],
  [5, k => { k.add(G.box, '#566066', [0,1.5,0], [8.4,1.5,3.6]).add(G.box, '#3f484d', [-.4,2.7,0], [4.4,1.3,3.2]).add(G.box, '#101416', [-.4,2.75,0], [4.5,.85,3]).add(G.box, '#a4502f', [2.6,1.7,1.8], [2.4,1,.06]); for (const x of [-2.6,2.6]) for (const z of [-1.5,1.5]) k.add(G.box, '#9a958a', [x,.4,z], [.9,.8,.9]); }],
  [2.4, k => { for (let i = 0; i < 4; i++) k.add(G.ring, '#1d1d1f', [i % 2 * .3,.4 + i * .7,0], [1.3,1.3,2], [Math.PI / 2,0,0]); }],
];
const SIGNS = [['PAWN', '#ffb52e'], ['LIQUOR', '#ff4d3d'], ['KEBAB 24H', '#7fe08a'], ['BAIL BONDS', '#ffb52e'], ['MOTEL', '#ff6fa8'], ['CASH 4 GOLD', '#ffe27a'], ['PHARMACY', '#7fe08a'], ['CASINO', '#ff4d3d']];
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
function strip(track, a, b, dy, uv, i0 = 0, i1 = track.n, dyB = dy) {
  const pos = [], uvs = [], idx = [], v = V();
  for (let i = i0; i <= i1; i++) for (const [l, d] of [[a, dy], [b, dyB]]) {
    track.at(i, l, v); pos.push(v.x, v.y + d, v.z); uvs.push(...uv(v, i, l));
  }
  for (let i = 0; i < i1 - i0; i++) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function buildWorld(track) {
  const root = new THREE.Group(), d = track.def, rnd = seeded(77), night = d.night, city = !d.theme, sewer = d.theme === 'sewer', docks = d.theme === 'docks';
  const shade = (r, g, b) => new THREE.Color(r, g, b), tint = sewer ? shade(.5, .62, .38) : docks ? shade(1.9, 2.05, 2.25) : shade(1, 1, 1), tar = sewer ? shade(1.25, 1.15, .85) : docks ? shade(1.7, 1.85, 2.05) : shade(1, 1, 1);
  const M = o => new THREE.MeshLambertMaterial(o), glowM = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
  const add = (g, m, recv = true) => { const o = new THREE.Mesh(g, m); o.receiveShadow = recv; root.add(o); return o; };
  const tile = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const grime = (c, w, n, cols) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.globalAlpha = .05 + rnd() * .12; c.beginPath(); c.ellipse(rnd() * w, rnd() * w, 4 + rnd() * 26, 3 + rnd() * 16, rnd() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; };
  // cracked paving slabs
  const slab = tile(cv(512, 512, (c, w) => { c.fillStyle = '#8b867b'; c.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#8f897d', '#7f7a70', '#96907f', '#86806f'][(i * 3 + j) % 4]; c.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } grime(c, w, 90, ['#2a241c', '#4a3f2e', '#b0a890']);
    c.strokeStyle = '#38332b'; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { let x = rnd() * w, y = rnd() * w; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) c.lineTo(x += (rnd() - .5) * 70, y += (rnd() - .5) * 70); c.stroke(); }
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#e8e0cc', '#b5483a', '#c9a24c', '#5f8aa0'][i % 4]; c.fillRect(rnd() * w, rnd() * w, 4 + rnd() * 9, 3 + rnd() * 5); } }));
  const wuv = v => [v.x / 30, v.z / 30], ground = M({ map: slab, color: tint, side: THREE.DoubleSide });
  const N = 150, S = 520, tg = new THREE.PlaneGeometry(S, S, N, N); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tu = tg.attributes.uv;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), [r, y] = track.nearest(x, z), f = 1 - THREE.MathUtils.smoothstep(r, EDGE + 2, EDGE + 26);
    tp.setY(i, y * f - (r < EDGE + 5 ? 1.2 : 0)); tu.setXY(i, x / 30, z / 30);
  }
  tg.computeVertexNormals(); add(tg, ground);
  add(strip(track, EDGE + 7, -EDGE - 7, 0, wuv).translate(0, -2.2, 0), ground);
  for (const s of [1, -1]) {
    const a = s * ROAD, b = s * (EDGE + 1), c = s * (EDGE + 7), o = s > 0;
    add(o ? strip(track, b, a, 0, wuv) : strip(track, a, b, 0, wuv), ground);
    add(o ? strip(track, c, b, -2.2, wuv, 0, track.n, 0) : strip(track, b, c, 0, wuv, 0, track.n, -2.2), ground);
  }
  // patched asphalt with worn lane paint
  const road = tile(cv(512, 512, (c, w) => { c.fillStyle = '#3b3c3e'; c.fillRect(0, 0, w, w); grime(c, w, 150, ['#17181a', '#5a5b5c', '#26221c']); for (let i = 0; i < 3500; i++) { c.fillStyle = i % 2 ? '#55565822' : '#1c1d1e55'; c.fillRect(rnd() * w, rnd() * w, 3, 3); }
    c.fillStyle = '#2a2b2d'; c.fillRect(70, 90, 110, 160); c.fillRect(330, 300, 90, 130); c.strokeStyle = '#17181a'; c.lineWidth = 5; c.strokeRect(70, 90, 110, 160); c.strokeRect(330, 300, 90, 130);
    c.fillStyle = '#d6cfae'; c.globalAlpha = .8; c.fillRect(249, 60, 14, 220); c.globalAlpha = .55; c.fillStyle = '#d9a92f'; c.fillRect(18, 0, 10, w); c.fillRect(484, 0, 10, w); c.globalAlpha = 1; c.fillStyle = '#3b3c3e'; for (let i = 0; i < 60; i++) c.fillRect(rnd() < .5 ? 245 + rnd() * 18 : (rnd() < .5 ? 16 : 482) + rnd() * 10, rnd() * w, 7, 5);
    c.fillStyle = '#1f2022'; c.beginPath(); c.arc(390, 130, 34, 0, 7); c.fill(); c.strokeStyle = '#5b5c5d'; c.lineWidth = 5; c.stroke(); }));
  const rep = Math.round(track.len / 20) / track.n;
  add(strip(track, ROAD, -ROAD, .06, (v, i, l) => [l / (2 * ROAD) + .5, i * rep]), M({ map: road, color: tar }));
  const kerb = M({ color: col('#a9a496') }); for (const s of [1, -1]) add(strip(track, s * ROAD + .5, s * ROAD - .4, .13, () => [0, 0]), kerb);
  const chk = cv(256, 64, c => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d8d2c0' : '#232425'; c.fillRect(i * 16, j * 16, 16, 16); } });
  add(strip(track, ROAD - .6, -ROAD + .6, .16, (v, i, l) => [l / 17 + .5, i / 3], 0, 3), M({ map: chk }));
  const pad = cv(128, 128, c => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#ffb52e'; c.lineWidth = 17; for (const y of [42, 84, 126]) { c.beginPath(); c.moveTo(16, y); c.lineTo(64, y - 34); c.lineTo(112, y); c.stroke(); } });
  const pads = d.pads.map((f, j) => { const i = track.i(f * track.n), lat = [-3.5, 3.5, 0][j]; add(strip(track, lat + 3, lat - 3, .17, (v, k, l) => [(l - lat + 3) / 6, (k - i) / 5], i, i + 5), new THREE.MeshBasicMaterial({ map: pad })); return { i, lat }; });
  // concrete barriers, some of them sprayed
  const nb = Math.floor(track.len / 5.2), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 2, 4.7), M({}), nb * 2), q4 = new THREE.Quaternion(), up = V(0, 1, 0), one = V(1, 1, 1), mm = new THREE.Matrix4(), v = V();
  for (let i = 0; i < nb; i++) for (let s = 0; s < 2; s++) { const k = i / nb * track.n; track.at(k, (s ? 1 : -1) * (EDGE + 1.5), v); v.y += .9; mm.compose(v, q4.setFromAxisAngle(up, track.heading(k) + (rnd() - .5) * .08), one); im.setMatrixAt(i * 2 + s, mm); im.setColorAt(i * 2 + s, col(i % 9 == 0 ? ['#b5483a', '#4f8390', '#c9952f'][(i / 9 + s) % 3 | 0] : ['#a39e92', '#8f8a7e', '#989385'][i % 3])); }
  im.castShadow = true; im.frustumCulled = false; root.add(im);
  // tenement blocks lining the road; one texture holds dark and lit windows
  const paint = lit => (c, w) => { c.fillStyle = lit ? '#000' : '#8a8078'; c.fillRect(0, 0, w, w); const R = seeded(9);
    if (!lit) for (let y = 0; y < w; y += 8) for (let x = 0; x < w; x += 18) { c.fillStyle = ['#8f857c', '#7d736b', '#968a7e', '#857a70'][R() * 4 | 0]; c.fillRect(x + (y / 8 % 2) * 9, y, 17, 7); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 34, y = j * 128 + 26, on = [1,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1][i * 4 + j]; if (lit) { if (on) { c.fillStyle = '#e8a94a'; c.fillRect(x, y, 60, 76); c.fillStyle = '#6b4215'; c.fillRect(x, y, 22, 76); c.fillStyle = '#000'; c.fillRect(x + 28, y, 4, 76); c.fillRect(x, y + 34, 60, 4); } continue; }
      c.fillStyle = '#b3aa9b'; c.fillRect(x - 6, y - 8, 72, 92); c.fillStyle = '#1f2a30'; c.fillRect(x, y, 60, 76); c.fillStyle = '#5a5348'; c.fillRect(x + 28, y, 4, 76); c.fillRect(x, y + 34, 60, 4); if ((i * 5 + j) % 7 == 2) { c.fillStyle = '#9a7146'; c.save(); c.translate(x, y); c.rotate(.1); c.fillRect(-6, 14, 74, 15); c.fillRect(-4, 44, 74, 15); c.restore(); } } if (!lit) grime(c, w, 60, ['#1f1a15', '#3a2f24']); };
  const wall = new THREE.MeshLambertMaterial({ map: tile(cv(512, 512, paint(false))), emissiveMap: tile(cv(512, 512, paint(true))), emissive: '#ffffff', emissiveIntensity: night ? 1 : .35, vertexColors: true });
  const bp = [], bn = [], bc = [], bu = [], kit = new Kit(), used = [], signs = [], fires = [];
  const block = (x, y, z, ry, w, h, dp, tint) => { const k = col(tint), C = Math.cos(ry), Z = Math.sin(ry), P = (a, b, c) => [x + a * C + c * Z, y + b, z - a * Z + c * C], u = rnd() * 4 | 0;
    for (const [n, a, b, len] of [[[0,1], [-w/2, dp/2], [w/2, dp/2], w], [[0,-1], [w/2, -dp/2], [-w/2, -dp/2], w], [[1,0], [w/2, dp/2], [w/2, -dp/2], dp], [[-1,0], [-w/2, -dp/2], [-w/2, dp/2], dp]]) {
      const A = P(a[0], 0, a[1]), B = P(b[0], 0, b[1]), D = P(b[0], h, b[1]), E = P(a[0], h, a[1]), U = Math.max(1, Math.round(len / 5)) / 4, W = Math.round(h / 6) / 4, o = u / 4;
      for (const [q, uv] of [[A, [o, 0]], [B, [o + U, 0]], [D, [o + U, W]], [A, [o, 0]], [D, [o + U, W]], [E, [o, W]]]) { bp.push(...q); bu.push(...uv); bc.push(k.r, k.g, k.b); bn.push(n[0] * C + n[1] * Z, 0, -n[0] * Z + n[1] * C); } }
    kit.at(x, y, z, ry, 1, q => { q.add(G.box, '#2c2a28', [0, h + .3, 0], [w + 1, .9, dp + 1]); if (h > 24) q.add(G.cyl, '#6a4a32', [w * .2, h + 5, 0], [2.6, 5, 2.6]).add(G.cone, '#40302a', [w * .2, h + 8.4, 0], [3, 2, 3]).add(G.box, '#2c2a28', [w * .2, h + 1.6, 0], [3.4, 2, 3.4]); }); };
  const TINT = ['#a8685a', '#8e8a86', '#a78f6c', '#6f7f86', '#8b5b4c', '#9a9280'];
  let ns = 0;
  if (city) for (let i = 0; i < track.n; i += 15) for (const s of [1, -1]) {
    const w = 15 + rnd() * 9, dp = 14 + rnd() * 6, h = 18 + rnd() * rnd() * 46, lat = s * (EDGE + 13 + dp / 2 + rnd() * 7), p = track.at(i, lat), r = Math.hypot(w, dp) / 2;
    const [dist, , bi] = track.nearest(p.x, p.z); if (dist < EDGE + 5 + r || used.some(u => Math.hypot(u[0] - p.x, u[1] - p.z) < u[2] + r - 2.5)) continue;
    used.push([p.x, p.z, r]); const t = track.t[i], ry = Math.atan2(t.z * s, -t.x * s), hh = Math.round(h / 6) * 6; block(p.x, -3, p.z, ry, w, hh, dp, TINT[(i / 15 + (s > 0 ? 3 : 0)) % 6 | 0]);
    if (ns < 16 && used.length % 3 == 0) { const [txt, c] = SIGNS[ns++ % 8], sg = add(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: cv(512, 128, (g, W, H) => { g.fillStyle = '#17150f'; g.fillRect(0, 0, W, H); g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = c; g.font = '66px "Permanent Marker",sans-serif'; g.textAlign = 'center'; g.fillText(txt, W / 2, 88, W - 50); }) }), false); sg.position.set(p.x + Math.sin(ry) * (dp / 2 + .4), 9.5, p.z + Math.cos(ry) * (dp / 2 + .4)); sg.rotation.y = ry; signs.push(sg); }
  }
  // skyline
  if (sewer) { // a brick tunnel with ribs, moss and dripping pipes
    const br = tile(cv(256, 256, (c, w) => { c.fillStyle = '#2c2a22'; c.fillRect(0, 0, w, w); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { c.fillStyle = ['#6b5a44', '#5f5140', '#75624a', '#4f5a38'][rnd() * 4 | 0]; c.fillRect(x * 32 + y % 2 * 16 + 1, y * 16 + 1, 30, 14); } grime(c, w, 40, ['#1c2412', '#5f8a2c', '#17150f']); })), bm = M({ map: br, side: THREE.DoubleSide }), W = EDGE + 5;
    const wallAt = (a, b, y0, y1, u0, u1) => add(strip(track, a, b, y0, (() => { let j = 0; return (v, i) => [i / 5, j++ % 2 ? u1 : u0]; })(), 0, track.n, y1), bm, false);
    for (const s of [1, -1]) { wallAt(s * W, s * W, -3, 11, 0, 2); wallAt(s * W, s * 11, 11, 17, 2, 3); } wallAt(11, -11, 17, 17, 0, 3);
    for (let i = 10; i < track.n; i += 24) { const p = track.p[i]; kit.at(p.x, p.y, p.z, track.heading(i), 1, k => { for (const s of [1, -1]) k.add(G.box, '#4a4234', [s * (W - .4),4,0], [1.2,15,1.6]).add(G.box, '#4a4234', [s * 14.6,13.8,0], [10,1.2,1.6], [0,0,-s * .64]).add(G.cyl, '#7a5a3a', [s * (W - 1),9.5,18], [.45,37,.45], [Math.PI / 2,0,0]); k.add(G.box, '#4a4234', [0,16.7,0], [22,1.2,1.6]); if (i % 48 == 10) k.add(G.ball, '#5f8a2c', [W - 1,.6,6], [1,.7,2]).add(G.ball, '#d8d4c4', [-W + 1.4,.5,5], [.7,.5,.7]); }); }
  }
  if (docks) { // container stacks, cranes and ships
    const C = ['#b5483a', '#2f6f9a', '#d9a02a', '#4f8a5a', '#8a5a8a', '#c9702f'];
    for (let i = 4; i < track.n; i += 11) for (const s of [1, -1]) { const p = track.at(i, s * (EDGE + 11 + rnd() * 5)), [dist, y, bi] = track.nearest(p.x, p.z), r = 6.5; if (dist < EDGE + 9.5 || used.some(u => Math.hypot(u[0] - p.x, u[1] - p.z) < u[2] + r)) continue; used.push([p.x, p.z, r]);
      const n = 1 + (rnd() * 3.4 | 0), y0 = y * (1 - THREE.MathUtils.smoothstep(dist, EDGE + 2, EDGE + 26)) - .6; kit.at(p.x, y0, p.z, track.heading(bi), 1, k => { for (let j = 0; j < n; j++) { const c = C[rnd() * 6 | 0], z = (rnd() - .5) * 1.5; k.add(G.box, c, [0,2.4 + j * 4.7,z], [5,4.6,12]); for (let q = -5; q <= 5; q++) for (const x of [-2.52,2.52]) k.add(G.box, '#2a2b2d', [x,2.4 + j * 4.7,z + q], [.06,4,.16]); } k.add(G.box, '#f4f9fb', [0,n * 4.7 + .25,0], [5.3,.5,12.4]); }); }
    for (let j = 0; j < 7; j++) { const a = j * .9 + .3, r = 330; kit.at(Math.cos(a) * r, -3, Math.sin(a) * r, -a, 1, k => { if (j % 2) k.add(G.box, '#7a2f28', [0,7,0], [18,16,90]).add(G.box, '#e6e9ea', [0,22,-30], [14,16,14]).add(G.cyl, '#d9a02a', [0,34,-30], [3,10,3]).add(G.box, '#2f6f9a', [0,18,12], [14,8,46]); else k.add(G.box, '#c2452f', [-9,32,0], [3,70,3]).add(G.box, '#c2452f', [9,32,0], [3,70,3]).add(G.box, '#c2452f', [0,62,20], [4,4,90]).add(G.box, '#c2452f', [0,38,0], [18,3,3]); }); }
  }
  if (city) for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283, r = 370 + rnd() * 90; block(Math.cos(a) * r, -5, Math.sin(a) * r, -a - Math.PI / 2, 26 + rnd() * 16, 42 + Math.round(rnd() * 14) * 6, 26, '#5c6064'); }
  // junk on the pavement behind the barriers
  if (!sewer) for (let i = 8, k = 0; i < track.n; i += 9) { const [r, b, tag] = PROPS[(k * 5 + (rnd() * 3 | 0)) % PROPS.length], s = k % 2 ? 1 : -1, p = track.at(i, s * (EDGE + 3 + r + rnd() * 2)); k++;
    if (track.nearest(p.x, p.z)[0] < EDGE + 2.2 + r || used.some(u => Math.hypot(u[0] - p.x, u[1] - p.z) < u[2] + r - 3)) continue; const [dist, y, bi] = track.nearest(p.x, p.z), y0 = y * (1 - THREE.MathUtils.smoothstep(dist, EDGE + 2, EDGE + 26)) - .5, t = track.t[bi];
    kit.at(p.x, y0, p.z, Math.atan2(t.z * s, -t.x * s) + (rnd() - .5) * .7, 1, b); if (tag) fires.push(V(p.x, y0 + 3.2, p.z)); }
  // street lamps with a pool of light on the road
  const glow = cv(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffb24d'); g.addColorStop(.5, '#7a4a14'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const pool = glowM({ map: glow, opacity: night ? .5 : .12 }), bulbs = new Kit();
  for (let i = 12, k = 0; i < track.n - 14; i += 30, k++) { const s = k % 2 ? 1 : -1, y = track.p[i].y, p = track.at(i, s * (EDGE + 2.8)), t = track.t[i];
    kit.at(p.x, y, p.z, Math.atan2(t.z * s, -t.x * s), 1, q => q.add(G.cyl, '#3e4344', [0,6.5,0], [.22,14,.22]).add(G.box, '#3e4344', [0,13.4,2.4], [.25,.25,5]).add(G.box, '#3e4344', [0,13.3,4.8], [.9,.35,1.8]));
    bulbs.at(p.x, y, p.z, Math.atan2(t.z * s, -t.x * s), 1, q => q.add(G.box, '#ffd48a', [0,13.05,4.8], [.7,.15,1.5]));
    const lo = s > 0 ? -5 : -16, hi = s > 0 ? 16 : 5; add(strip(track, hi, lo, .2, (v, j, l) => [(l - lo) / 21, (j - i + 8) / 16], i - 8, i + 8), pool, false); }
  root.add(bulbs.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  // motorway bridge over the road
  const ui = track.i(.41 * track.n), up0 = track.p[ui];
  if (city) kit.at(up0.x, up0.y, up0.z, track.heading(ui), 1, k => { k.add(G.box, '#7d786d', [0,14,0], [90,2.4,16]).add(G.box, '#69645b', [0,16,7.6], [90,1.8,.8]).add(G.box, '#69645b', [0,16,-7.6], [90,1.8,.8]); for (const x of [-19,19]) for (const z of [-5,5]) k.add(G.cyl, '#8a8578', [x,5,z], [1.6,18,1.6]); });
  if (city) for (const f of [0, Math.PI]) { const b = add(new THREE.PlaneGeometry(26, 2.4), new THREE.MeshBasicMaterial({ transparent: true, map: cv(1024, 96, (c, w) => { c.clearRect(0, 0, w, 96); c.font = '74px "Permanent Marker",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#e2583e'; c.fillText(f ? 'THE CITY FORGOT US' : 'SPARE SOME CHANGE?', w / 2, 72, w - 20); }) }), false), h = track.heading(ui) + f; b.position.set(up0.x + Math.sin(h) * 8.1, up0.y + 14, up0.z + Math.cos(h) * 8.1); b.rotation.y = h; }
  // start: a bedsheet strung between scaffold poles
  const sp = track.p[0], sh = track.heading(0);
  kit.at(sp.x, sp.y, sp.z, sh, 1, k => { for (const X of [EDGE + 3, -EDGE - 3]) { k.add(G.cyl, '#8c8f8e', [X,8,0], [.35,18,.35]).add(G.cyl, '#8c8f8e', [X,8,2.4], [.35,18,.35]); for (const y of [4,9,14]) k.add(G.box, '#a08a58', [X,y,1.2], [2,.25,3.2]); } });
  const ban = cv(1024, 160, (c, w, h) => { c.fillStyle = '#d9d2bf'; c.fillRect(0, 0, w, h); grime(c, w, 90, ['#6b5a3c', '#3a3226', '#fff']); c.fillStyle = '#1c1a17'; c.font = '104px "Permanent Marker",sans-serif'; c.textAlign = 'center'; c.fillText('GUTTER GRAND PRIX', w / 2, 118, w - 50); });
  for (const f of [0, Math.PI]) { const b = add(new THREE.PlaneGeometry(2 * EDGE + 5, 5), new THREE.MeshBasicMaterial({ map: ban, color: night ? '#c4bba8' : '#fff' }), false); b.position.set(sp.x, sp.y + 12.8, sp.z); b.rotation.y = sh + f; }
  const pm = kit.mesh(); pm.castShadow = pm.receiveShadow = true; root.add(pm);
  const bg0 = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', bp, 3], ['normal', bn, 3], ['color', bc, 3], ['uv', bu, 2]]) bg0.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  const bm0 = new THREE.Mesh(bg0, wall); bm0.castShadow = bm0.receiveShadow = true; if (bp.length) root.add(bm0);
  const flat = add(new THREE.CircleGeometry(900, 40).rotateX(-Math.PI / 2), M({ color: col(docks ? '#4d6f80' : '#4a4740') }), false); flat.position.y = -3;
  // barrel fires, which flare with the music
  const flames = fires.map(p => { const g = new THREE.Group(); for (const [c, r, h] of [['#ff6a1a', 1, 3.4], ['#ffc23d', .6, 2.2]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: col(c) })); f.position.y = h / 2 - .3; g.add(f); } const halo = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), pool); halo.position.y = -2.4; g.add(halo); g.position.copy(p); root.add(g); return g; });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, map: cv(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h * .56); g.addColorStop(0, d.sky[0]); g.addColorStop(1, d.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }));
  root.add(sky);
  root.add(new THREE.HemisphereLight(...d.hemi));
  const sun = new THREE.DirectionalLight(...d.sun); sun.position.set(-150, 280, 110); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4;
  Object.assign(sun.shadow.camera, { left: -290, right: 290, top: 270, bottom: -270, near: 20, far: 700 }); root.add(sun);
  // item boxes: taped cardboard
  const qt = cv(128, 128, c => { c.fillStyle = '#b98a52'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d9c08a'; c.fillRect(0, 52, 128, 22); c.strokeStyle = '#7d5a30'; c.lineWidth = 8; c.strokeRect(4, 4, 120, 120); c.fillStyle = '#1c1a17'; c.font = '104px "Permanent Marker",sans-serif'; c.textAlign = 'center'; c.fillText('?', 64, 102); });
  const bm = new THREE.MeshLambertMaterial({ map: qt, emissive: '#4a3a22' }), bg = new THREE.BoxGeometry(2.1, 2.1, 2.1), boxes = [];
  for (const f of d.boxes) for (const lat of [-6, -2, 2, 6]) { const i = track.i(f * track.n), o = new THREE.Mesh(bg, bm); track.at(i, lat, o.position); o.position.y += 1.9; root.add(o); boxes.push({ o, i, lat, off: 0 }); }
  // deposit cans, in lines that weave across the road
  const cans = [], ck = new Kit(); ck.add(G.cyl, '#e8e4da', [0,0,0], [.5,1.5,.5]).add(G.cyl, '#38b26a', [0,0,0], [.53,.9,.53]).add(G.cyl, '#bfc4c4', [0,.8,0], [.4,.12,.4]);
  const cm0 = ck.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#3a3a30' }));
  [.04, .17, .24, .38, .5, .62, .7, .9].forEach((f, g) => { const from = [-5, 4, 0, 5, -4, 0, 5, -5][g], to = [4, -4, 5, 0, 5, -5, -3, 2][g]; for (let j = 0; j < 6; j++) { const o = cm0.clone(), i = track.i(f * track.n + j * 4), lat = from + (to - from) * j / 5; track.at(i, lat, o.position); o.position.y += 1.2; root.add(o); cans.push({ o, i, lat, off: 0 }); } });
  // things strung or dumped right across the road: washing lines to duck, rubbish to jump
  const word = (t, c0) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: cv(512, 384, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = c0; c.font = '190px "Permanent Marker",sans-serif'; c.textAlign = 'center'; c.fillText(t, w / 2, 215, w - 30); c.lineWidth = 26; c.strokeStyle = c0; c.beginPath(); for (const x of [100, 256, 412]) { const y = t === 'DUCK' ? 1 : -1; c.moveTo(x - 50, 310 - 35 * y); c.lineTo(x, 310 + 35 * y); c.lineTo(x + 50, 310 - 35 * y); } c.stroke(); }) });
  const words = { duck: word('DUCK', '#ffb52e'), jump: word('JUMP', '#7fe08a') }, hurdles = [];
  for (const [need, list] of MOVES ? [['duck', d.lines], ['jump', d.bags]] : []) for (const f of list) {
    const i = track.i(f * track.n), g = new THREE.Group(), fix = new Kit(), sway = new Kit(), w0 = i - 46; g.position.copy(track.p[i]); g.rotation.y = track.heading(i); root.add(g);
    add(strip(track, 8, -8, .19, (v, j, l) => [(l + 8) / 16, (j - w0) / 11], w0, w0 + 11), words[need], false);
    if (need === 'duck') {
      for (const x of [-16.6, 16.6]) fix.add(G.cyl, '#6b4a2e', [x,2.5,0], [.22,7,.22]).add(G.box, '#6b4a2e', [x,5.4,0], [1.6,.2,.2]);
      sway.add(G.box, '#e6dfcc', [0,0,0], [33.2,.07,.07]); const C = ['#d8402f', '#e6dfcc', '#e8a51c', '#2f86c9', '#d9739b', '#5f8a3c'];
      for (let j = 0; j < 11; j++) { const x = -13.5 + j * 2.7, c = C[(j * 5 + 1) % 6], y = -.1;
        if (j % 3 == 0) { sway.add(G.box, c, [x,y - .35,0], [1.9,.7,.12]); for (const s of [-1,1]) sway.add(G.box, c, [x + s * .55,y - .95,0], [.75,.7,.12], [0,0,s * .2]); } // big pants
        else if (j % 3 == 1) sway.add(G.box, c, [x,y - 1.1,0], [1.4,2.1,.12]).add(G.box, c, [x,y - .4,0], [2.5,.6,.12]); // shirt
        else for (const s of [-.45,.45]) sway.add(G.box, c, [x + s,y - .7,0], [.42,1.4,.14]).add(G.box, c, [x + s + .2,y - 1.35,0], [.8,.38,.14]); } // socks
    } else for (let j = 0; j < 14; j++) { const x = -13.4 + j * 2.06, s = .95 + rnd() * .3, z = (rnd() - .5) * .8; if (j % 5 == 3) fix.add(G.box, '#a27a4c', [x,.7,z], [1.9,1.4,1.7], [0,rnd(),0]); else fix.add(G.ball, j % 4 == 1 ? '#d8d4c4' : '#24272b', [x,.6 * s,z], [1.15 * s,.95 * s,1.1 * s]).add(G.cone, '#d8402f', [x,1.55 * s,z], [.25,.5,.25]); }
    const fm = fix.mesh(); g.add(fm); let sw = null; if (need === 'duck') { sw = sway.mesh(); sw.position.y = 5.1; g.add(sw); }
    hurdles.push({ i, need, sw });
  }
  // snow, kept in a box around whichever camera is drawing
  let snow = null;
  if (docks) { const N = 700, a = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [rnd() * 70, rnd() * 30, rnd() * 70, 3 + rnd() * 4]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: .22 })); m.frustumCulled = false; root.add(m);
    const w = (v, c, s) => c + (((v - c) % s) + s) % s - s / 2; snow = (t, p) => { seed.forEach((q, i) => { a[i * 3] = w(q[0] + Math.sin(t + i) * .8, p.x, 70); a[i * 3 + 1] = w(q[1] - t * q[3], p.y, 30); a[i * 3 + 2] = w(q[2], p.z, 70); }); g.attributes.position.needsUpdate = true; }; }
  return { root, pads, boxes, cans, flames, signs, hurdles, snow, sun, traps: buildTraps(track, root) };
}

const RACERS = [
  { name: 'Cardboard Carl', c: '#d8402f', k: '#b98a52', s: '#c98f6b', h: '#7d7468' }, { name: 'Twitchy Vince', c: '#e8a51c', k: '#2b2d30', s: '#e3c2a0', h: '#33261c' }, { name: 'Bag Lady Bev', c: '#2f86c9', k: '#e6dfcc', s: '#d9a582', h: '#c9c5bd' },
  { name: 'Dizzy Liz', c: '#8a4fc4', k: '#ff5f9e', s: '#e8c4a8', h: '#ff5f9e' }, { name: 'Sarge', c: '#5f8a3c', k: '#3c4a2c', s: '#8a5a3c', h: '#3a3a3a' }, { name: 'The Professor', c: '#d9739b', k: '#1f1f22', s: '#c99b7a', h: '#e4e0d6' },
];
// A driver standing in a souped-up shopping trolley.
function buildKart(n) {
  const { c, k: c2, s: skin, h: hair } = RACERS[n], k = new Kit(), steel = '#b4bcbe', dark = '#1d1f21';
  k.add(G.box, '#6f7678', [0,.62,0], [1.7,.16,3.1]);
  for (const y of [.95,1.3,1.65]) { for (const s of [-1,1]) k.add(G.box, steel, [s * (.82 + y * .08),y,0], [.07,.07,3]); k.add(G.box, steel, [0,y,1.5], [1.85,.07,.07]).add(G.box, steel, [0,y,-1.5], [1.85,.07,.07]); }
  for (let i = -3; i <= 3; i++) { for (const s of [-1,1]) k.add(G.box, steel, [s * .93,1.2,i * .48], [.06,1.05,.06]); if (Math.abs(i) < 3) for (const z of [-1.5,1.5]) k.add(G.box, steel, [i * .36,1.2,z], [.06,1.05,.06]); }
  k.add(G.box, c, [0,1.95,-1.8], [2,.2,.2]).add(G.box, steel, [.8,1.8,-1.65], [.08,.1,.4]).add(G.box, steel, [-.8,1.8,-1.65], [.08,.1,.4]);
  k.add(G.box, c, [0,1.05,1.56], [1.3,.6,.08]).add(G.box, c, [0,1.1,-1.56], [1.2,.6,.08]);
  for (const s of [-1,1]) k.add(G.cyl, '#c23327', [s * .5,.72,-1.75], [.24,1,.24], [Math.PI / 2,0,0]).add(G.cyl, dark, [s * .5,.72,-2.3], [.13,.25,.13], [Math.PI / 2,0,0]);
  k.add(G.box, '#a27a4c', [0,.95,.95], [1.2,.6,.8]); // luggage up front
  if (n == 2) for (const [x,y,z,q] of [[.5,1.5,.9,'#e6dfcc'],[-.45,1.5,.9,'#d8402f'],[0,1.9,1,'#1b1d20'],[1.15,1.2,-.6,'#1b1d20'],[-1.15,1.2,-.6,'#e6dfcc']]) k.add(G.ball, q, [x,y,z], [.5,.55,.45]);
  if (n == 0) k.add(G.box, '#b98a52', [0,1.5,-.35], [1.35,1.5,1], [0,0,.03]).add(G.box, '#8a6540', [0,1.5,-.87], [1.2,.12,.02]);
  k.add(G.ball, n == 0 ? '#5a4a3a' : c, [0,1.65,-.35], [.6,.85,.5]);
  k.add(G.ball, skin, [0,2.75,-.2], [.48,.54,.5]).add(G.ball, skin, [0,2.68,.3], [.12,.12,.16]);
  for (const s of [-1,1]) { const big = n == 1 ? 1.45 : 1; k.add(G.ball, '#f4f0e6', [s * .19,2.83,.22], [.13 * big,.14 * big,.1]).add(G.ball, n == 1 ? '#b52a20' : dark, [s * .19,2.82,.31], [.05,.06,.04]);
    k.add(G.cyl, n == 0 ? '#5a4a3a' : c, [s * .55,1.95,.15], [.16,1.1,.16], [1.15,0,s * .12]).add(G.ball, skin, [s * .6,1.75,.7], .17); }
  if (n == 0) k.add(G.ball, hair, [0,2.5,.12], [.42,.42,.36]).add(G.dome, '#d8402f', [0,2.95,-.2], [.54,.5,.55]).add(G.ball, '#e6dfcc', [0,3.48,-.2], .13);
  if (n == 1) k.add(G.ball, c, [0,2.78,-.36], [.58,.64,.5]).add(G.box, dark, [0,2.45,.27], [.3,.05,.05]);
  if (n == 2) k.add(G.ball, hair, [0,2.95,-.35], [.62,.5,.5]).add(G.ball, c, [0,3.05,-.3], [.58,.5,.52]).add(G.box, c, [0,2.35,.1], [.3,.16,.3]).add(G.ring, '#e8a51c', [0,2.2,-.3], [.5,.5,.8], [Math.PI / 2,0,0]);
  if (n == 3) for (let i = 0; i < 6; i++) k.add(G.cone, hair, [0,3.3 - Math.abs(i - 1.5) * .09,.2 - i * .17], [.13,.85,.2], [-.25 * i + .3,0,0]);
  if (n == 4) k.add(G.ball, '#6b2430', [.1,3.12,-.22], [.6,.2,.58], [0,0,-.2]).add(G.ball, hair, [0,2.48,.2], [.36,.26,.3]).add(G.box, '#e8a51c', [-.3,2,.12], [.2,.12,.05]).add(G.box, '#d8402f', [-.3,2.12,.12], [.2,.1,.05]);
  if (n == 5) k.add(G.ball, hair, [0,2.2,.2], [.4,.75,.28]).add(G.ball, hair, [0,2.7,-.38], [.55,.5,.4]).add(G.cyl, c2, [0,3.2,-.2], [.72,.08,.72]).add(G.cyl, c2, [0,3.65,-.2], [.45,.9,.45]).add(G.cyl, c, [0,3.33,-.2], [.47,.16,.47]);
  const g = new THREE.Group(), body = k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1a1714' })); g.add(body);
  const wk = new Kit(); wk.add(G.cyl, '#1b1c1e', [0,0,0], [.46,.34,.46], [0,0,Math.PI / 2]).add(G.cyl, '#d0d4d4', [0,0,0], [.24,.38,.24], [0,0,Math.PI / 2]).add(G.box, '#6f7678', [0,0,0], [.4,.4,.1]);
  const w0 = wk.mesh(), wheels = [[-.95,1.15],[.95,1.15],[-1,-1.1],[1,-1.1]].map(([x, z]) => { const h = new THREE.Group(), w = w0.clone(); h.position.set(x, .46, z); h.add(w); g.add(h); return h; });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false })); sh.scale.set(1.6, 1, 2.3); sh.position.y = .24; g.add(sh);
  const bk = new Kit(); for (let i = 0; i < 3; i++) { const a = i * 2.094; bk.add(G.cyl, '#8d9798', [Math.cos(a) * 2.3,1.6,Math.sin(a) * 2.3], [1,.18,1], [Math.PI / 2,0,0].map((r, j) => j == 1 ? 0 : r)).add(G.ring, '#d0d6d6', [Math.cos(a) * 2.3,1.6,Math.sin(a) * 2.3], [1,1,.6]); }
  const bubble = bk.mesh(); bubble.visible = false; g.add(bubble);
  const pg = new Kit(), birds = new THREE.Group(); pg.add(G.ball, '#7f8790', [0,0,0], [.3,.28,.5]).add(G.ball, '#4d6a62', [0,.25,.42], [.19,.2,.2]).add(G.cone, '#e8a51c', [0,.23,.66], [.06,.2,.06], [Math.PI / 2,0,0]).add(G.box, '#a9b0b6', [0,.1,0], [1.7,.06,.4]).add(G.box, '#5c636b', [0,.05,-.55], [.3,.05,.4]);
  const p0 = pg.mesh(); for (let i = 0; i < 4; i++) { const p = p0.clone(), a = i * 1.571; p.position.set(Math.cos(a) * 1.9, i % 2 * .5, Math.sin(a) * 1.9); p.rotation.y = -a; birds.add(p); }
  birds.visible = false; g.add(birds);
  return { g, body, wheels, bubble, birds, shadow: sh };
}
function buildCop() {
  const k = new Kit(); k.add(G.box, '#e9ebe8', [0,1.2,0], [3,1.1,6]).add(G.box, '#15181c', [0,1.2,2], [3.04,1.12,2]).add(G.box, '#15181c', [0,1.2,-2.4], [3.04,1.12,1.3]).add(G.box, '#e9ebe8', [0,2.2,-.3], [2.6,1,2.8]).add(G.box, '#1d2a33', [0,2.2,-.3], [2.66,.7,2.6]).add(G.box, '#1d2a33', [0,2.2,-.3], [2.4,.7,2.9]).add(G.box, '#fff3c4', [.95,1.3,3.02], [.6,.35,.05]).add(G.box, '#fff3c4', [-.95,1.3,3.02], [.6,.35,.05]);
  for (const x of [-1.4,1.4]) for (const z of [-1.9,1.9]) k.add(G.cyl, '#17181a', [x,.6,z], [.62,.4,.62], [0,0,Math.PI / 2]);
  const g = new THREE.Group(); g.add(k.mesh()); g.lights = ['#ff2a20', '#2a6cff'].map((c, i) => { const l = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: col(c) })); l.scale.set(1, .4, .6); l.position.set(i ? .6 : -.6, 2.95, -.3); g.add(l); return l; }); return g;
}
class Sparks {
  constructor(scene, n = 320) { this.n = n; this.i = 0; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n); this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ l: 0, p: V(), v: V(), s: .2, t: 1 })); const c = col('#fff'); for (let i = 0; i < n; i++) this.m.setColorAt(i, c); scene.add(this.m); this.x = new THREE.Matrix4(); }
  emit(p, v, c, s = .25, t = .5) { const i = this.i = (this.i + 1) % this.n, q = this.a[i]; q.p.copy(p); q.v.copy(v); q.l = q.t = t; q.s = s; this.m.setColorAt(i, c); this.m.instanceColor.needsUpdate = true; }
  burst(p, c, n = 18, s = .4) { for (let i = 0; i < n; i++) this.emit(p, V((Math.random() - .5) * 14, Math.random() * 10, (Math.random() - .5) * 14), c, s, .7); }
  step(dt) { this.a.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= 18 * dt; q.p.addScaledVector(q.v, dt); } const s = q.l > 0 ? q.s * q.l / q.t : 0; this.x.makeScale(s, s, s).setPosition(q.p); this.m.setMatrixAt(i, this.x); }); this.m.instanceMatrix.needsUpdate = true; }
}
