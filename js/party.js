// The prize ceremony: the cup winner on a podium under a rain of bottles, cigarettes and pills.
const LOOT = [ // [label, how many each one counts for, builder]
  ['bottles of booze', 1, k => k.add(G.cyl, '#3f9a5e', [0,0,0], [.42,1.2,.42]).add(G.cyl, '#3f9a5e', [0,.95,0], [.16,.75,.16]).add(G.cyl, '#efe6cc', [0,0,0], [.44,.55,.44])],
  ['bottles of booze', 1, k => k.add(G.box, '#a8641f', [0,0,0], [.8,1.1,.45]).add(G.cyl, '#1d1f21', [0,.75,0], [.17,.45,.17]).add(G.box, '#efe6cc', [0,-.05,0], [.82,.5,.47])],
  ['cans of beer', 1, k => k.add(G.cyl, '#d9a92f', [0,0,0], [.42,1.1,.42]).add(G.cyl, '#d8402f', [0,0,0], [.44,.45,.44]).add(G.cyl, '#c9cfd0', [0,.57,0], [.36,.08,.36])],
  ['cigarettes', 20, k => { k.add(G.box, '#f1ede2', [0,0,0], [.9,1.15,.42]).add(G.box, '#d8402f', [0,.36,0], [.92,.45,.44]); for (const x of [-.25,0,.25]) k.add(G.cyl, '#fbfaf5', [x,.75,0], [.09,.5,.09]).add(G.cyl, '#d98a3a', [x,.98,0], [.095,.12,.095]); }],
  ['cigarettes', 1, k => k.add(G.cyl, '#fbfaf5', [0,.2,0], [.16,1.5,.16]).add(G.cyl, '#d98a3a', [0,-.75,0], [.165,.5,.165]).add(G.ball, '#ff5a1a', [0,.98,0], .15)],
  ['mystery pills', 1, k => k.add(G.cyl, '#efe6cc', [0,.2,0], [.3,.45,.3]).add(G.dome, '#efe6cc', [0,.42,0], .3).add(G.cyl, '#e0457b', [0,-.22,0], [.3,.45,.3]).add(G.ball, '#e0457b', [0,-.44,0], .3)],
  ['bags of herbs', 1, k => k.add(G.ball, '#5f9a3c', [0,0,0], [.62,.55,.5]).add(G.ball, '#7fc24a', [.2,.15,.2], [.35,.3,.35]).add(G.cone, '#dfe9d8', [0,.62,0], [.3,.5,.3]).add(G.ring, '#d8402f', [0,.45,0], [.2,.2,.3], [Math.PI / 2,0,0])],
];
class Party {
  // order: karts from first to last in the cup
  constructor(scene, track, order) {
    this.g = new THREE.Group(); scene.add(this.g); this.scene = scene; this.t = 0; this.order = order; this.counts = {}; this.items = []; this.puff = 0; this.next = 1.6;
    const i = 24; track.at(i, 0, this.g.position); this.h = this.g.rotation.y = track.heading(i); this.at = this.g.position;
    const k = new Kit(); for (const [x, h, c] of [[0,3.2,'#d9a92f'],[7.6,1.9,'#a9b0b6'],[-7.6,1.2,'#a4602f']]) { k.add(G.box, '#8a6a42', [x,h / 2,0], [5.2,h,6]).add(G.box, c, [x,h - .15,0], [5.5,.4,6.3]); for (let y = .5; y < h - .4; y += .7) k.add(G.box, '#6b4f2e', [x,y,3.03], [5.2,.08,.05]); }
    this.g.add(k.mesh());
    this.kinds = LOOT.map(l => { const q = new Kit(); l[2](q); return q.mesh(); });
    const SPOT = [[0,3.2,0],[7.6,1.9,0],[-7.6,1.2,0],[12,0,-7],[0,0,-9],[-12,0,-7]];
    order.forEach((q, j) => { const [x, y, z] = SPOT[j]; q.g.visible = true; q.home = this.world(x, y, z); q.g.position.copy(q.home); q.g.rotation.set(0, this.h, 0); q.body.rotation.set(0, 0, 0); q.body.scale.set(1, 1, 1); q.birds.visible = q.bubble.visible = false; q.shadow.position.y = .06; });
    const c = new Kit(); LOOT[4][2](c); this.cig = c.mesh(); this.cig.scale.setScalar(.55); this.cig.position.set(.2, 2.62, .85); this.cig.rotation.x = 1.45; order[0].body.add(this.cig);
  }
  world(x, y, z) { const c = Math.cos(this.h), s = Math.sin(this.h); return V(this.at.x + x * c + z * s, this.at.y + y, this.at.z - x * s + z * c); }
  drop() {
    const n = Math.floor(Math.random() * LOOT.length), o = this.kinds[n].clone(), a = Math.random() * 6.283, r = 3 + Math.random() * Math.random() * 4.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    // the heap grows highest against the winner's podium; steps of the other podiums are respected
    const step = Math.abs(Math.abs(x) - 7.6) < 2.8 && Math.abs(z) < 3 ? x > 0 ? 1.9 : 1.2 : 0, pile = this.items.length / 170 * 2.4 * Math.max(0, 1 - (r - 3) / 4.4);
    o.scale.setScalar(1.05); o.position.set(x, 17 + Math.random() * 6, z); o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.g.add(o);
    this.items.push({ o, n, v: -4, floor: Math.max(step, pile) + .4, spin: 3 + Math.random() * 6, down: false });
  }
  step(dt, sparks) {
    this.t += dt; const [w, ...rest] = this.order;
    for (this.next -= dt; this.next <= 0 && this.items.length < 170; this.next += .055) this.drop();
    for (const q of this.items) if (!q.down) { q.v -= 26 * dt; q.o.position.y += q.v * dt; q.o.rotation.x += q.spin * dt; if (q.o.position.y <= q.floor) { q.o.position.y = q.floor; if (q.v < -6) { q.v *= -.28; if (!q.hit) { q.hit = true; const l = LOOT[q.n]; this.counts[l[0]] = (this.counts[l[0]] || 0) + l[1]; if (Math.random() < .3) Snd.clink(q.n); } } else { q.down = true; q.o.rotation.x = q.n > 5 ? 0 : 1.45; } } }
    // the winner dances, wobblier as the evening goes on; the others clap along or sulk
    const tipsy = Math.min(1, this.t / 14); w.g.position.y = w.home.y + Math.abs(Math.sin(this.t * 5)) * .9; w.body.rotation.set(0, Math.sin(this.t * 2.5) * .7, Math.sin(this.t * 3.3) * (.08 + tipsy * .28));
    rest.forEach((q, j) => { q.g.position.y = q.home.y + (j < 2 ? Math.abs(Math.sin(this.t * 4 + j)) * .3 : 0); q.body.rotation.x = j < 2 ? 0 : .12; });
    if ((this.puff -= dt) < 0) { this.puff = .12; const p = this.cig.localToWorld(V(0, 1.1, 0)); sparks.emit(p, V((Math.random() - .5) * 1.5, 7, (Math.random() - .5) * 1.5), Party.smoke, .5, .7); if (Math.random() < .5) sparks.emit(this.world((Math.random() - .5) * 18, 12, (Math.random() - .5) * 8), V((Math.random() - .5) * 4, 0, (Math.random() - .5) * 4), new THREE.Color().setHSL(Math.random(), .8, .55), .4, 1.1); }
  }
  camera(c, W, H) {
    const a = this.h + Math.sin(this.t * .3) * .45, d = (W < H ? 30 : 21) - Math.min(4, this.t * .8), y = 6.5 + Math.sin(this.t * .2);
    c.clearViewOffset(); c.fov = 52; c.aspect = W / H; c.position.set(this.at.x + Math.sin(a) * d, this.at.y + y, this.at.z + Math.cos(a) * d); c.lookAt(this.at.x, this.at.y + 4.2, this.at.z); c.updateProjectionMatrix();
  }
  haul() { return Object.entries(this.counts).map(([k, n]) => `${n} ${k}`).join(', '); }
  end() { this.scene.remove(this.g); this.order[0].body.remove(this.cig); this.kinds.forEach(m => m.geometry.dispose()); }
}
Party.smoke = col('#b9b9b4');
