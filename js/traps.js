// Track traps. Everything moves as a pure function of time, so rivals can work out where a trap will be
// when they reach it. Each trap has: pos(t) sample index, lat(t) sideways position, on(t) whether it bites,
// w and d half sizes (metres sideways, samples along), step(t) to animate it.
const TRAPS = {
  // an open hole that is always there
  pothole(track, root, { i, lat }) {
    const g = spot(track, root, i, lat), k = new Kit(); k.add(G.cyl, '#6b6458', [0,.1,0], [2,.16,2]).add(G.cyl, '#0a0a0b', [0,.14,0], [1.65,.14,1.65]);
    for (let j = 0; j < 7; j++) k.add(G.box, '#4a4a4c', [Math.cos(j * .9) * 1.95,.2,Math.sin(j * .9) * 1.95], [.6,.25,.45], [0,j,0]); g.add(k.mesh());
    return { i, lat: () => lat, w: 1.9, d: 1.2 };
  },
  // a manhole that blows every four seconds, puffing first as a warning
  steam(track, root, { i, lat, ph }) {
    const g = spot(track, root, i, lat), k = new Kit(); k.add(G.cyl, '#d9a92f', [0,.1,0], [2.2,.14,2.2]).add(G.cyl, '#2b2d30', [0,.13,0], [1.8,.14,1.8]); for (const x of [-.8,0,.8]) k.add(G.box, '#0a0a0b', [x,.21,0], [.25,.04,2.2]); g.add(k.mesh());
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2, .9, 9, 12, 1, true).translate(0, 4.5, 0), new THREE.MeshBasicMaterial({ color: '#e6ecee', transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide })); g.add(m);
    const c = t => (t + ph) % 4;
    return { i, lat: () => lat, w: 2.2, d: 1.5, on: t => c(t) < 1.5, step: t => { const q = c(t), s = q < 1.5 ? 1 : q > 3 ? .16 : 0; m.visible = s > 0; m.scale.set(s ? .6 + s * .4 + Math.sin(t * 30) * .06 : 1, Math.max(.01, s + Math.sin(t * 23) * .04), s ? .6 + s * .4 : 1); m.rotation.y = t * 4; } };
  },
  // a goods wagon shunted to and fro across the road
  wagon(track, root, { i, ph }) {
    const rail = spot(track, root, i, 0), r = new Kit(); for (const z of [-1.2, 1.2]) r.add(G.box, '#a9a49a', [0,.24,z], [2 * EDGE,.14,.2]); for (let x = -13; x <= 13; x += 2) r.add(G.box, '#4a3524', [x,.17,0], [.7,.08,3.6]); rail.add(r.mesh());
    const g = spot(track, root, i, 0), k = new Kit(); k.add(G.box, '#8a3a2a', [0,2.3,0], [7.4,2.6,3]).add(G.box, '#2a2b2d', [0,.95,0], [7.8,.3,2.8]).add(G.box, '#ffb52e', [0,1.4,1.52], [7.4,.4,.05]).add(G.box, '#ffb52e', [0,1.4,-1.52], [7.4,.4,.05]);
    for (const x of [-2.4,2.4]) for (const z of [-1.2,1.2]) k.add(G.cyl, '#17181a', [x,.62,z], [.5,.25,.5], [Math.PI / 2,0,0]); for (let x = -3; x <= 3; x += 1.5) for (const z of [-1.52,1.52]) k.add(G.box, '#6d2c20', [x,2.5,z], [.18,2.1,.06]); for (let j = 0; j < 6; j++) k.add(G.ball, '#1b1d20', [-2.7 + j * 1.1,3.6,(j % 2 - .5)], [1,.6,1]); g.add(k.mesh());
    const lat = t => 8.6 * Math.sin(t * .95 + ph); return { i, lat, w: 4.5, d: 1.5, tall: true, step: t => track.at(i, lat(t), g.position) };
  },
  // drums rolling down the road towards the racers
  barrel(track, root, { i, ph, lat }) {
    const g = new THREE.Group(), k = new Kit(); k.add(G.cyl, '#2f6f9a', [0,0,0], [1.15,2.6,1.15], [0,0,Math.PI / 2]); for (const x of [-.8,.8]) k.add(G.cyl, '#d8d4c4', [x,0,0], [1.2,.2,1.2], [0,0,Math.PI / 2]); k.add(G.box, '#ffb52e', [0,1.1,0], [1,.15,.8]); const m = k.mesh(); g.add(m); root.add(g);
    const v = 17 / track.step, span = 100, pos = t => i + span / 2 - (t * v + ph * span) % span, L = t => lat + 1.6 * Math.sin(t * .8 + ph * 9);
    return { i, pos, v: 17, lat: L, w: 1.9, d: 1.4, step: t => { track.at(pos(t), L(t), g.position); g.position.y += 1.2; g.rotation.y = track.heading(pos(t)); m.rotation.x = -t * 14; } };
  },
  // a pool that drags anyone who drives through it
  slime(track, root, { i, lat }) {
    decal(track, root, i, 6, lat, 3.4, 'slime'); const g = new THREE.Group(), k = new Kit(); for (const [z, x, s] of [[-3,1,.5],[1,-1.4,.7],[4,.6,.45]]) k.add(G.dome, '#a8d63a', [x,.15,z], s); g.add(k.mesh()); track.at(i, lat, g.position); g.rotation.y = track.heading(i); root.add(g);
    return { i, lat: () => lat, w: 3.2, d: 5.5, step: t => { g.scale.y = 1 + Math.sin(t * 5 + i) * .5; } };
  },
  // three pipes that blast everyone sideways
  jet(track, root, { i, side, ph }) {
    const water = [], mat = new THREE.MeshBasicMaterial({ color: '#7fd0b8', transparent: true, opacity: .5, depthWrite: false });
    for (const o of [-3, 0, 3]) { const g = spot(track, root, i + o, 0), k = new Kit(); k.add(G.cyl, '#7a5a3a', [-side * 16.5,2.2,0], [1.25,5,1.25], [0,0,Math.PI / 2]).add(G.ring, '#a07a4c', [-side * 14.1,2.2,0], [1.3,1.3,1.6], [0,Math.PI / 2,0]).add(G.cyl, '#0b0d0c', [-side * 13.96,2.2,0], [1.05,.1,1.05], [0,0,Math.PI / 2]); g.add(k.mesh()); const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 27, 10).rotateZ(side * Math.PI / 2), mat); w.position.y = 1.9; g.add(w); water.push(w); }
    const on = t => (t + ph) % 3.6 < 2.2; return { i, side, lat: () => 0, w: 99, d: 4.5, on, step: t => water.forEach((w, j) => { w.visible = on(t); w.scale.y = w.scale.z = 1 + Math.sin(t * 26 + j * 2) * .14; }) };
  },
  // no grip: the trolley keeps sliding the way it was going
  ice(track, root, { i, lat }) { decal(track, root, i, 11, lat, 7, 'ice'); return { i, lat: () => lat, w: 6.6, d: 10 }; },
  // a container swinging from a gantry crane
  crane(track, root, { i, ph }) {
    const f = spot(track, root, i, 0), k = new Kit(); for (const x of [-17.5, 17.5]) for (const z of [-2.5, 2.5]) k.add(G.box, '#d9a02a', [x,8,z], [1,20,1]); k.add(G.box, '#d9a02a', [0,18,-2.5], [38,1.3,1]).add(G.box, '#d9a02a', [0,18,2.5], [38,1.3,1]).add(G.box, '#3a3d40', [0,17.6,0], [4,1.4,5]); f.add(k.mesh());
    const arm = new THREE.Group(), c = new Kit(); arm.position.y = 17; for (const x of [-1.8, 1.8]) c.add(G.cyl, '#1d1f21', [x,-6.2,0], [.09,12.4,.09]); c.add(G.box, '#c2452f', [0,-14,0], [5,3.2,3]); for (let x = -2; x <= 2; x++) for (const z of [-1.52,1.52]) c.add(G.box, '#96321f', [x,-14,z], [.3,2.8,.06]); arm.add(c.mesh()); f.add(arm);
    const a = t => .58 * Math.sin(t * 1.25 + ph); return { i, lat: t => 14 * Math.sin(a(t)), w: 3.4, d: 1.5, tall: true, on: t => Math.abs(a(t)) < .5, step: t => { arm.rotation.z = -a(t); } }; // the road's right is local -x
  },
};
function spot(track, root, i, lat) { const g = new THREE.Group(); track.at(i, lat, g.position); g.rotation.y = track.heading(i); root.add(g); return g; }
function decal(track, root, i, d, lat, w, kind) {
  const R = seeded(i + 5), map = cv(256, 256, c => { c.clearRect(0, 0, 256, 256); const ice = kind === 'ice'; c.fillStyle = ice ? '#bfe6f5' : '#6f9a1f';
    c.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * 6.2832, r = 112 + Math.sin(a * 5) * 8 + Math.sin(a * 3 + 1) * 7; c[j ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); c.globalCompositeOperation = 'source-atop';
    for (let j = 0; j < 22; j++) { c.strokeStyle = c.fillStyle = ice ? ['#ffffff', '#8fc7de'][j % 2] : ['#a8d63a', '#4c7314'][j % 2]; c.lineWidth = 3; const x = R() * 256, y = R() * 256; c.beginPath(); if (ice) { c.moveTo(x, y); c.lineTo(x + R() * 80 - 40, y + R() * 80 - 40); c.stroke(); } else { c.arc(x, y, 4 + R() * 14, 0, 7); c.fill(); } } });
  const m = new THREE.Mesh(strip(track, lat + w, lat - w, .2, (v, j, l) => [(l - lat + w) / (2 * w), (j - i + d) / (2 * d)], i - d, i + d), new THREE.MeshPhongMaterial({ map, transparent: true, opacity: .92, depthWrite: false, shininess: 90, specular: '#9ab' })); root.add(m);
}
function buildTraps(track, root) {
  const stripe = cv(256, 32, c => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#ffb52e'; for (let x = -32; x < 256; x += 32) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 16, 32); c.lineTo(x + 48, 0); c.lineTo(x + 32, 0); c.fill(); } }), mat = new THREE.MeshLambertMaterial({ map: stripe }), marked = new Set();
  return track.def.traps.map(([kind, f, o = {}], n) => {
    const i = track.i(f * track.n), t = { kind, id: n, pos: () => i, on: () => true, step() {}, ...TRAPS[kind](track, root, { lat: 0, ph: n * 1.7, side: 1, ...o, i }) };
    // a painted warning line well before it
    if (kind !== 'barrel' && !marked.has(i)) { marked.add(i); root.add(new THREE.Mesh(strip(track, ROAD - .6, -ROAD + .6, .18, (v, j, l) => [l / 17 + .5, j - i + 36], i - 36, i - 35), mat)); }
    return t;
  });
}
