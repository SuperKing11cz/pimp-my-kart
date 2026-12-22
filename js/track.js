// Track geometry. Everything is looked up by sample index along an evenly spaced loop.
// Right-hand vector of a tangent (tx,tz) is (-tz,tx), so positive "lat" means right of centre.
// Jumping and ducking are switched off for now: the webcam does not read them reliably enough. This also removes
// what needs them (washing lines, rubbish, Bread, Curry). To bring them back, set true and restore the help in index.html.
const MOVES = false;
const ROAD = 9, EDGE = 14; // half width of the road, and of the drivable strip (barrier)
const TRACKS = [
  { name: 'Skid Row', night: true, sky: ['#0d1a22', '#5b4a35'], fog: '#2a2a26', hemi: ['#a9bccb', '#5a4632', .75], sun: ['#b9cbe0', .55],
    pts: [[-60,125,0],[30,128,0],[115,115,4],[160,60,9],[140,-2,5],[85,-22,0],[66,-70,0],[108,-112,3],[70,-160,7],[-15,-145,3],[-38,-75,0],[-22,-5,3],[-65,42,7],[-118,10,4],[-120,-70,0],[-165,-110,0],[-200,-55,3],[-190,40,5],[-145,108,0]],
    pads: [.12,.47,.83], boxes: [.08,.3,.55,.76], lines: [.21,.66], bags: [.35,.88] },
  { name: 'Rail Yard', night: false, sky: ['#6d7f80', '#d9b27c'], fog: '#a08e70', hemi: ['#eef0e6', '#7d6a50', .85], sun: ['#ffd9a0', 1.15],
    pts: [[-20,150,0],[80,150,0],[165,115,5],[172,35,9],[105,5,5],[95,-55,0],[160,-95,2],[128,-160,8],[40,-150,10],[15,-75,5],[-40,-35,0],[-88,-70,0],[-100,-145,5],[-170,-150,9],[-190,-60,6],[-135,10,0],[-170,85,3],[-105,146,0]],
    pads: [.05,.4,.66], boxes: [.1,.33,.58,.8], lines: [.2,.73], bags: [.46,.87] },
];
class Track {
  constructor(def) {
    this.def = def;
    const raw = new THREE.CatmullRomCurve3(def.pts.map(p => new THREE.Vector3(p[0], p[2], p[1])), true, 'centripetal');
    raw.arcLengthDivisions = 2000;
    // round off tight corners so the inner barrier never folds over itself
    let q = raw.getSpacedPoints(240).slice(0, 240);
    for (let k = 0; k < 14; k++) q = q.map((v, i) => v.clone().multiplyScalar(2).add(q[(i + 239) % 240]).add(q[(i + 1) % 240]).multiplyScalar(.25));
    const c = new THREE.CatmullRomCurve3(q, true); c.arcLengthDivisions = 2400;
    this.len = c.getLength(); this.n = Math.round(this.len / 1.5); this.step = this.len / this.n;
    this.p = []; this.t = [];
    for (let i = 0; i < this.n; i++) {
      this.p.push(c.getPointAt(i / this.n));
      const t = c.getTangentAt(i / this.n); t.y = 0; this.t.push(t.normalize());
    }
  }
  i(k) { return ((Math.round(k) % this.n) + this.n) % this.n; }
  at(k, lat, out = new THREE.Vector3()) {
    const f = Math.floor(k), a = this.i(f), b = this.i(f + 1), u = k - f, t = this.t[a];
    out.lerpVectors(this.p[a], this.p[b], u); out.x -= t.z * lat; out.z += t.x * lat; return out;
  }
  heading(k) { const t = this.t[this.i(k)]; return Math.atan2(t.x, t.z); }
  // Nearest sample to (x,z), searching only near the last known one, so neighbouring roads never capture a kart.
  locate(o, x, z) {
    let best = 1e9, bi = o.idx;
    for (let d = -8; d <= 12; d++) {
      const j = this.i(o.idx + d), q = this.p[j], e = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (e < best) { best = e; bi = j; }
    }
    const q = this.p[bi], t = this.t[bi], dx = x - q.x, dz = z - q.z;
    o.idx = bi; o.frac = (dx * t.x + dz * t.z) / this.step; o.lat = -dx * t.z + dz * t.x;
    o.gy = q.y; const nx = this.p[this.i(bi + (o.frac > 0 ? 1 : -1))];
    o.gy += (nx.y - q.y) * Math.min(1, Math.abs(o.frac));
  }
  nearest(x, z) { // global, for scenery
    let b = 1e9, bi = 0;
    for (let i = 0; i < this.n; i += 2) { const q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < b) { b = e; bi = i; } }
    return [Math.sqrt(b), this.p[bi].y, bi];
  }
}
