{
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'], LAPS = 3, VMAX = 54, TURN = 2.15; // m/s, and radians/s at full lock
const svg = x => `<svg viewBox="0 0 40 40">${x}</svg>`;
const BOTTLE = (x, r = 0) => `<g transform="translate(${x} 0) rotate(${r} 20 20)"><rect x="17" y="2" width="6" height="12" fill="#3f8f5a"/><path d="M12 18q0-6 5-6h6q5 0 5 6v19H12z" fill="#2f7a4a"/><rect x="12" y="22" width="16" height="9" fill="#efe6cc"/></g>`;
const ITEMS = {
  energy: svg('<rect x="11" y="4" width="18" height="33" rx="4" fill="#1d1f21"/><path d="M22 8l-8 14h6l-3 11 9-15h-6z" fill="#ffb52e"/>'),
  grease: svg('<ellipse cx="20" cy="28" rx="18" ry="9" fill="#1d1f21"/><ellipse cx="14" cy="26" rx="5" ry="2" fill="#7d8c8f"/><path d="M26 3q8 10 0 13-8-3 0-13z" fill="#1d1f21"/>'),
  bottle: svg(BOTTLE(0)), triple: svg(BOTTLE(-11, -8) + BOTTLE(11, 8) + BOTTLE(0)),
  lid: svg('<circle cx="20" cy="20" r="17" fill="#8d9798"/><circle cx="20" cy="20" r="11" fill="none" stroke="#5f686a" stroke-width="2"/><rect x="13" y="17" width="14" height="6" rx="3" fill="#454c4e"/>'),
  rats: svg('<ellipse cx="22" cy="24" rx="14" ry="9" fill="#6b625a"/><circle cx="9" cy="21" r="6" fill="#6b625a"/><circle cx="11" cy="14" r="4" fill="#a8857c"/><circle cx="7" cy="20" r="1.6" fill="#d8402f"/><path d="M35 25q6-9-2-14" stroke="#a8857c" stroke-width="3" fill="none"/>'),
  stink: svg('<circle cx="14" cy="24" r="11" fill="#8a9a3a"/><circle cx="26" cy="20" r="11" fill="#a3b447"/><circle cx="21" cy="12" r="8" fill="#bccb63"/>'),
  pill: svg('<g transform="rotate(-40 20 20)"><rect x="3" y="12" width="34" height="16" rx="8" fill="#efe6cc"/><path d="M20 12h9a8 8 0 0 1 0 16h-9z" fill="#e0457b"/></g>'),
  bread: svg('<path d="M5 17q0-9 15-9t15 9q0 4-3 5v11H8V22q-3-1-3-5z" fill="#8a5a2c"/><path d="M9 17q0-6 11-6t11 6q0 3-3 3v10H12V20q-3 0-3-3z" fill="#e8c98c"/>'),
  curry: svg('<path d="M4 20h32q0 15-16 15T4 20z" fill="#d8402f"/><ellipse cx="20" cy="20" rx="16" ry="4" fill="#ffb52e"/><path d="M13 14q-4-5 0-10M21 14q-4-5 0-10M29 14q-4-5 0-10" stroke="#ff7a1a" stroke-width="3" fill="none"/>'),
};
const NAMES = { energy: 'Energy', grease: 'Grease', bottle: 'Bottle', triple: 'Bottles', lid: 'Bin lid', rats: 'Rats', stink: 'Stink', pill: 'Pill', bread: 'Bread', curry: 'Curry' };
const ROLL = Object.keys(ITEMS).filter(n => MOVES || n !== 'bread' && n !== 'curry');
const MUCK = {
  pants: '<svg viewBox="0 0 200 170"><path d="M8 12h184l-6 62q-52 6-62 82H76Q66 80 14 74z" fill="#efe6cc" stroke="#1c1a17" stroke-width="5"/><path d="M8 12h184l-2 20H10z" fill="#d8402f"/><g fill="#e0457b"><circle cx="50" cy="54" r="7"/><circle cx="100" cy="66" r="7"/><circle cx="150" cy="54" r="7"/><circle cx="100" cy="112" r="7"/></g><path d="M84 132q16 14 32 0" stroke="#a8854a" stroke-width="6" fill="none"/></svg>',
  poop: '<svg viewBox="0 0 200 170"><g fill="#f1efe4" stroke="#b9b7a4" stroke-width="2"><path d="M40 30q24-16 34 6 14 20-6 30l-2 34q-6 12-10 0l-2-30q-30-6-14-40z"/><path d="M130 50q30-18 40 10 6 26-14 30l-2 44q-6 12-11 0l-3-40q-30-14-10-44z"/><circle cx="104" cy="30" r="9"/><circle cx="96" cy="120" r="12"/></g></svg>',
};
const LEVELS = [['Easy', .84, .7], ['Medium', .93, .82], ['Hard', 1.0, .94]]; // rival speed, and how often they duck or jump in time

// ---------- setup, remembered on this computer
const POINTS = [10, 7, 5, 3, 2, 1];
let cfg = { n: 2, ctrl: ['cam', 'cam', 'cam', 'cam'], trk: 0, lvl: 1, sens: 1, cup: false };
let cup = null, party = null; // cup: { race, pts, last: finishing places of the latest race, scored }
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem('gutter-gp') || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem('gutter-gp', JSON.stringify(cfg)); } catch (e) {} };

// Size of the page as the players see it, which is swapped when the page itself is turned sideways.
let sideways = false;
const turned = () => sideways && innerWidth < innerHeight, SW = () => turned() ? innerHeight : innerWidth, SH = () => turned() ? innerWidth : innerHeight, small = () => SW() <= 760 || SH() <= 500;
function fitPage() {
  const t = turned(), b = document.body; Input.turned = t; b.classList.toggle('turned', t); b.classList.toggle('small', small());
  b.style.width = t ? SW() + 'px' : ''; b.style.height = t ? SH() + 'px' : ''; b.style.setProperty('--tx', innerWidth + 'px');
}
// Android can lock the screen to landscape in full screen. iPhones cannot, so there the page is turned by hand.
async function goSideways(on) {
  const o = screen.orientation;
  if (on) { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await o.lock('landscape'); } catch (e) { console.info('no orientation lock, turning the page', e.name); } }
  else { try { o.unlock(); } catch (e) {} if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); }
  sideways = on; $('turn').textContent = on ? 'Play upright' : 'Play sideways'; $('turn').setAttribute('aria-pressed', on); dispatchEvent(new Event('resize'));
}

let gl, scene, cams = [], world, track, karts = [], sparks, shots = [], jams = [], state = 'lobby', time = 0, clock = 0, views = [], endAt = 0, loadedTrack = -1;
const tmp = V(), tmp2 = V(), white = col('#fff'), fire = [col('#ff7a1a'), col('#ffd23f')], jamGeo = new THREE.SphereGeometry(1.7, 14, 8, 0, 6.3, 0, 1.57), jamMat = new THREE.MeshPhongMaterial({ color: col('#0b0c0e'), specular: '#9ab', shininess: 90 }), glass = col('#5fd08a'), green = col('#a3b447'), red = col('#ff2a20'), blue = col('#2a6cff');
const mkBottle = () => new Kit().add(G.cyl, '#3f9a5e', [0,0,0], [.45,1.3,.45]).add(G.cyl, '#3f9a5e', [0,1,0], [.17,.8,.17]).add(G.cyl, '#efe6cc', [0,0,0], [.47,.6,.47]).mesh();
const mkRats = () => { const k = new Kit(); for (const [x, z] of [[0,1.6],[-1,.3],[1,.4],[-.4,-1.2],[.7,-1.4]]) k.add(G.ball, '#5d544d', [x,.45,z], [.42,.42,.8]).add(G.ball, '#6b625a', [x,.6,z + .8], [.3,.3,.4]).add(G.box, '#b08a80', [x,.4,z - 1.1], [.07,.07,.9]); return k.mesh(); };
let cop = null, copAt = 0, shake = 0;

function loadTrack(i) {
  if (loadedTrack === i) return; loadedTrack = i;
  if (scene) { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const t of [m.map, m.emissiveMap]) if (t) t.dispose(); m.dispose(); } }); world.sun.dispose(); party = null; }
  track = new Track(TRACKS[i]); scene = new THREE.Scene(); scene.fog = new THREE.Fog(col(TRACKS[i].fog), TRACKS[i].far ? 40 : 90, TRACKS[i].far || 620);
  world = buildWorld(track); scene.add(world.root); sparks = new Sparks(scene); gl.shadowMap.needsUpdate = true; karts = []; shots = []; jams = []; cop = null;
}
function grid(humans) {
  if (party) { party.end(); party = null; }
  for (const o of [...shots, ...jams]) scene.remove(o.o); for (const k of karts) scene.remove(k.g);
  shots = []; jams = []; karts = []; if (cop) scene.remove(cop.g); cop = null; copAt = 30;
  for (const b of [...world.boxes, ...world.cans]) { b.off = 0; b.o.visible = true; }
  const order = [0, 1, 2, 3, 4, 5]; // rivals line up in front, players at the back
  const bots = 6 - humans;
  for (const id of order) {
    const human = id < humans, row = human ? bots + id : id - humans, back = 6 + row * 5, idx = track.i(-back);
    const k = { id, human, ...buildKart(id), pos: track.at(idx, row % 2 ? 4 : -4), h: track.heading(idx), v: 0, steer: 0, idx, frac: 0, lat: 0, gy: 0, lap: 0, item: null, roll: 0, itemAt: 0, boost: 0, spin: 0, safe: 0, shield: 0, charge: 0, dir: 0, done: 0, place: 6, want: (id * 2.7 % 7) - 3.5, cans: 0, ammo: 0, slow: 0, trip: 0, air: false, hopAt: 0, hits: 0, vy: 0, lean: 0, camH: 0, padAt: 0, mv: 0, iceT: 0, trapAt: {}, aimKey: '', aimOk: false, duck: false, duckT: -9, squat: 0, curse: null, muck: null, cueKey: '', cueOk: false };
    k.camH = k.mv = k.h; track.locate(k, k.pos.x, k.pos.z); k.pos.y = k.gy; scene.add(k.g); karts.push(k); pose(k, 0);
  }
}

// ---------- driving
const prog = k => k.lap * track.n + k.idx + k.frac;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Where a rival should aim to miss the next trap, or null. Traps are predictable, so work out where it will be on arrival.
function avoid(k) {
  let best = null, bd = 1e9; const v = Math.max(k.v, 12), here = k.idx + k.frac;
  for (const t of world.traps) {
    if (t.kind === 'jet' || t.kind === 'ice') continue; const d = gap(t.pos(clock), here), eta = d * track.step / (v + (t.v || 0)); if (d < -.5 || eta > 1.5) continue;
    const L = t.lat(clock + eta), w = t.w + 2; if (!t.on(clock + eta) && !t.on(clock + eta + .3)) continue;
    const key = t.id + '/' + k.lap; if (k.trapAt['k' + t.id] !== key) { k.trapAt['k' + t.id] = key; k.trapAt['o' + t.id] = Math.random() < LEVELS[cfg.lvl][2]; }
    if (!k.trapAt['o' + t.id] || d >= bd) continue; const want = best === null ? k.want * .8 : best; if (Math.abs(want - L) >= w) continue;
    const lim = ROAD + 2, l = L - w - .4, r = L + w + .4; best = l < -lim ? r : r > lim ? l : Math.abs(k.lat - l) < Math.abs(k.lat - r) ? l : r; bd = d;
  }
  return best;
}
function trapped(k, dt) {
  if (k.done || k.trip > 0 || k.spin > 0) return; const here = k.idx + k.frac;
  for (const t of world.traps) {
    if (!t.on(clock) || Math.abs(gap(t.pos(clock), here)) > t.d || Math.abs(k.lat - t.lat(clock)) > t.w) continue;
    if (t.kind === 'slime') { if (k.slow <= 0 && k.human) { say(k, 'Eww, slime', 1); Snd.splot(); } k.slow = Math.max(k.slow, .25); }
    else if (t.kind === 'ice') { if (k.iceT <= 0 && k.human) { say(k, 'Slippery!', .9); Snd.whoosh(); } k.iceT = .25; }
    else if (t.kind === 'jet') { const s = -t.side * 32 * dt, q = track.t[k.idx]; k.pos.x -= q.z * s; k.pos.z += q.x * s; if (k.human && !(clock < k.trapAt[t.id])) { k.trapAt[t.id] = clock + 2; say(k, 'Burst pipe', 1); Snd.hiss(.7, 900, .5, 0, 3000); } }
    else if (clock < k.trapAt[t.id] || k.pos.y - k.gy > .9 && !t.tall) continue;
    else { k.trapAt[t.id] = clock + 1.5;
      if (t.kind === 'pothole') { if (k.safe > 0) continue; k.v *= .5; k.boost = 0; k.cans = Math.max(0, k.cans - 1); k.vy = 6; k.pos.y += .05; if (k.human) { say(k, 'Pothole!', 1.1); Snd.rustle(); Snd.cough(); yell(k, 'trap', k, true); } }
      else if (splat(k, white, null, { steam: 'Steamed!', wagon: 'Hit by a wagon!', barrel: 'Barrelled!', crane: 'Contained!' }[t.kind]) && t.kind === 'steam' && k.spin > 0) k.vy = 15; }
  }
}
function bot(k, dt, gentle) {
  const look = 9 + k.v * .24, a = track.at(k.idx + look, avoid(k) ?? k.want * .8, tmp), err = wrap(k.h - Math.atan2(a.x - k.pos.x, a.z - k.pos.z));
  if (Math.random() < dt * .35) k.want = (Math.random() - .5) * 11;
  if (!gentle && k.item && k.roll <= 0 && clock > k.itemAt) use(k);
  return clamp(err * 2.6, -1, 1);
}
// What this racer should be doing right now: { need: 'duck' | 'jump', t: seconds left, key }
function cueFor(k) {
  if (!MOVES || k.trip > 0 || k.done) return null; const v = Math.max(k.v, 8) / track.step; let best = null;
  const offer = (need, t, key) => { if (t < 1.3 && (!best || t < best.t)) best = { need, t, key }; };
  if (k.safe <= 0) {
    for (const h of world.hurdles) { const d = gap(h.i, k.idx + k.frac); if (d > 0) offer(h.need, d / v, 'h' + h.i + k.lap); }
    for (const s of shots) if (s.foe === k) { const d = gap(k.idx + k.frac, s.k), rel = s.v - k.v; if (d > 0 && rel > 5) offer(s.rats ? 'jump' : 'duck', d * track.step / rel, 's' + s.t); }
  }
  if (k.curse && k.curse.type === 'birds') offer('duck', k.curse.at - clock, 'b' + k.curse.at);
  if (!best && k.curse && k.curse.type === 'fire') offer('jump', .2, 'f' + k.curse.left + k.curse.end);
  if (!best && k.muck && k.muck.type === 'pants') offer('jump', .2, 'p' + k.muck.until);
  return best;
}
function hop(k) {
  if (k.done || k.spin > 0 || clock <= k.hopAt || k.pos.y > k.gy + .3) return;
  const climb = (track.p[track.i(k.idx + 2)].y - track.p[track.i(k.idx - 1)].y) / (3 * track.step) * k.v; // so a hop uphill is as long as one on the flat
  k.vy = 13.5 + Math.max(0, climb); k.pos.y += .05; k.air = true; k.hopAt = clock + 1; if (k.human) Snd.hop();
  if (k.muck && k.muck.type === 'pants') { k.muck = null; if (k.human) say(k, 'Pants gone', 1); }
  const c = k.curse; if (c && c.type === 'fire') { if (--c.left > 0) { if (k.human) say(k, c.left + ' more', .8); } else { k.curse = null; if (k.human) { say(k, 'Bum extinguished', 1.3); Snd.sizzle(); yell(k, 'out'); } } }
}
function hurdle(k, h) {
  if (k.done || k.safe > 0 || k.trip > 0 || k.spin > 0) return;
  const line = h.need === 'duck', clear = line ? clock - k.duckT < .25 : k.pos.y - k.gy > .7;
  if (clear) { if (line) k.boost = Math.max(k.boost, .45); if (k.human) { say(k, line ? 'Limbo!' : 'Cleared it!', .9); Snd.whoosh(); if (Math.random() < .5) yell(k, line ? 'duck' : 'hop'); } return; }
  k.boost = 0; k.charge = 0;
  if (line) { k.v *= .65; k.muck = { type: 'pants', until: clock + 5 }; if (k.human) { say(k, 'Pants on face, jump!', 1.6); Snd.splot(); yell(k, 'pants', k, true); } }
  else { k.v *= .4; k.cans = Math.max(0, k.cans - 2); sparks.burst(tmp2.copy(k.pos).setY(k.pos.y + 1), white, 22, .4); if (k.human) { say(k, 'Straight through the bins', 1.4); Snd.rustle(); Snd.oww(); yell(k, 'bags', k, true); } }
}
// Pigeons and burning trousers. Both land on the racer ahead, or on whoever is right behind the leader.
function curse(by, type) {
  const rest = karts.filter(q => q !== by && !q.done), up = rest.filter(q => prog(q) > prog(by)).sort((a, b) => prog(a) - prog(b)), k = up[0] || rest.sort((a, b) => prog(b) - prog(a))[0];
  if (!k) return; if (by.human) { say(by, (type === 'birds' ? 'Pigeons for ' : 'Hot sauce for ') + RACERS[k.id].name, 1.4); Snd.toss(); }
  if (k.trip > 0 || k.safe > 0) return; if (k.shield > 0) { k.shield = 0; if (k.human) say(k, 'Lid took it', 1.2); return; }
  by.hits++; k.curse = { type, left: 3, at: clock + 1.9, end: clock + 9 };
  if (k.human) { say(k, type === 'birds' ? 'Pigeons! Duck each swoop' : 'Pants on fire! Jump 3 times', 1.8); type === 'birds' ? Snd.coo() : Snd.sizzle(); yell(k, type, k, true); }
}
function suffer(k) {
  if (k.muck && clock > k.muck.until) k.muck = null; const c = k.curse; if (!c) return; if (k.done || k.trip > 0) { k.curse = null; return; }
  if (c.type === 'fire') { if (clock > c.end) k.curse = null; return; }
  if (clock < c.at) return;
  if (clock - k.duckT < .3) { if (k.human) { say(k, 'Missed!', .8); Snd.whoosh(); if (Math.random() < .5) yell(k, 'duck'); } }
  else { k.v *= .6; k.cans = Math.max(0, k.cans - 1); k.muck = { type: 'poop', until: clock + 2.2 }; if (k.human) { say(k, 'Direct hit', 1); Snd.splot(); yell(k, 'poop', k, true); } }
  if (--c.left <= 0) k.curse = null; else { c.at = clock + 1.8; if (k.human) Snd.coo(); }
}
function drive(k, dt) {
  const slot = k.human ? Input.players[k.id] : null, lost = slot && Input.lost(slot), auto = !slot || k.done || lost;
  const steer = auto ? bot(k, dt, !!slot) : slot.steer; k.steer = steer;
  if (slot) { const f = Input.take(slot), j = Input.jump(slot); if (f && !k.done) use(k, f < 0);
    if (j) hop(k); }
  // rivals, and players who stepped away, react to the same cues but sometimes fluff it
  k.cue = cueFor(k);
  if (auto) { const c = k.cue; if (c && c.key !== k.cueKey) { k.cueKey = c.key; k.cueOk = Math.random() < LEVELS[cfg.lvl][2]; } const act = c && k.cueOk && c.t < .3; k.duck = !!act && c.need === 'duck'; if (act && c.need === 'jump') hop(k); }
  else k.duck = slot.duck && k.spin <= 0;
  if (k.duck) k.duckT = clock; suffer(k);
  const abs = Math.abs(k.lat), off = abs > ROAD + .8;
  let top = VMAX;
  if (!slot) { const lead = Math.max(...karts.filter(q => q.human).map(prog)); top *= LEVELS[cfg.lvl][1] * (1 + clamp((lead - prog(k)) / 900, -.07, .07)); }
  else if (lost) top *= .7;
  top *= 1 + k.cans * .008;
  if (k.slow > 0) { k.slow -= dt; top *= .6; }
  if (k.done) top *= .75;
  if (k.duck) top *= .9; if (k.muck && k.muck.type === 'pants') top *= .85; if (k.curse && k.curse.type === 'fire') { top *= .78; if (!auto) k.h += Math.sin(clock * 11) * .5 * dt; }
  top *= 1 - .1 * Math.abs(steer); if (off) top *= .62;
  if (k.boost > 0) { k.boost -= dt; top = VMAX * 1.42; }
  if (k.trip > 0) { k.trip -= dt; top = Math.max(top, VMAX * 1.3); if (slot) k.h += Math.sin(clock * 3.1) * .22 * dt; }
  if (k.spin > 0) { k.spin -= dt; top = 5; }
  k.v += (top - k.v) * (1 - Math.exp(-(k.boost > 0 ? 5 : k.v > top ? 2.6 : 1.15) * dt));
  if (k.iceT > 0) k.iceT -= dt; const icy = k.iceT > 0 && k.trip <= 0;
  if (k.spin <= 0) k.h -= steer * TURN * (icy ? .6 : 1) * dt * Math.min(1, k.v / 18);
  // steering help: the kart straightens itself along the road when the wheel is near centre
  const err = wrap(track.heading(k.idx + 5) - k.h); k.h += err * (auto ? .3 : 1.85 * (1 - .75 * Math.abs(steer))) * dt * Math.min(1, k.v / 18);
  // a long hard turn charges a boost, released on straightening
  const hard = Math.abs(steer) > .6 && k.v > 30 && !off && slot && !k.done;
  if (hard && (!k.dir || k.dir === Math.sign(steer))) { k.dir = Math.sign(steer); k.charge += dt; }
  else if (Math.abs(steer) < .4 || off) { if (k.charge > 1 && !off) { k.boost = Math.max(k.boost, k.charge > 2 ? 1.1 : .6); Snd.boost(); } k.charge = 0; k.dir = 0; }
  k.mv = icy ? k.mv + wrap(k.h - k.mv) * (1 - Math.exp(-1.7 * dt)) : k.h; // on ice the trolley keeps going where it was going
  k.pos.x += Math.sin(k.mv) * k.v * dt; k.pos.z += Math.cos(k.mv) * k.v * dt;
  // position along the track, laps
  const was = k.idx; track.locate(k, k.pos.x, k.pos.z);
  if (k.idx - was < -track.n / 2) lap(k); else if (k.idx - was > track.n / 2) k.lap--;
  for (const h of world.hurdles) if (gap(was, h.i) < 0 && gap(was, h.i) > -20 && gap(k.idx, h.i) >= 0) hurdle(k, h);
  const lim = EDGE - .6;
  if (Math.abs(k.lat) > lim) { // marshmallow barrier: slide along it
    const over = k.lat - Math.sign(k.lat) * lim, t = track.t[k.idx]; k.pos.x += t.z * over; k.pos.z -= t.x * over; k.lat -= over;
    k.h += wrap(track.heading(k.idx + 2) - k.h) * Math.min(1, 6 * dt); k.mv = k.h; k.v *= Math.exp(-1.3 * dt);
  }
  trapped(k, dt);
  // ground, with a little air over crests
  if (k.pos.y > k.gy + .02 || k.vy > 0) { k.vy -= 40 * dt; k.pos.y += k.vy * dt; }
  if (k.pos.y <= k.gy) { k.pos.y = k.gy; k.vy = 0; if (k.air) { k.air = false; k.boost = Math.max(k.boost, .35); sparks.burst(k.pos, fire[1], 8, .3); } }
  for (const t of ['safe', 'shield']) if (k[t] > 0) k[t] -= dt;
  for (const p of world.pads) if (Math.abs(k.lat - p.lat) < 3.6 && ((k.idx - p.i + track.n) % track.n) < 6 && clock > k.padAt) { k.boost = 1.1; k.padAt = clock + 2; if (k.human) Snd.boost(); }
  if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) k.itemAt = clock + 1 + Math.random() * 5; }
  if (!k.item) for (const b of world.boxes) if (!b.off && Math.abs(b.o.position.x - k.pos.x) < 2.3 && Math.abs(b.o.position.z - k.pos.z) < 2.3) {
    b.off = clock + 3.5; b.o.visible = false; sparks.burst(b.o.position, white, 10, .16); if (k.human) Snd.pick();
    const r = Math.random(), f = (k.place - 1) / 5; k.item = draw(r, f); k.ammo = k.item === 'triple' ? 3 : 1; k.roll = .9; break;
  }
  if (!k.done) for (const b of world.cans) if (!b.off && Math.abs(b.o.position.x - k.pos.x) < 1.9 && Math.abs(b.o.position.z - k.pos.z) < 1.9) { b.off = clock + 7; b.o.visible = false; k.cans = Math.min(10, k.cans + 1); if (k.human) Snd.can(); }
}
// f runs from 0 for the leader to 1 for last place: the further back, the nastier the box
function draw(r, f) {
  const w = { energy: 2 + f * 2, grease: 4 - f * 3, bottle: 3, triple: f * 2.2, lid: 3 - f * 2, rats: f > .3 ? 1.6 : 0, stink: f > .3 ? 1.4 : 0, pill: f > .5 ? 2 : .2, bread: MOVES ? 2 : 0, curry: MOVES ? 2 : 0 };
  let t = r * Object.values(w).reduce((a, b) => a + b); for (const n in w) if ((t -= w[n]) < 0) return n; return 'bottle';
}
function lap(k) {
  k.lap++; if (!k.human || k.done) { if (k.lap > LAPS && !k.done) k.done = clock; return; }
  if (k.lap > LAPS) { k.done = clock; Snd.win(); say(k, 'Finished ' + ORD[k.place - 1], 5); yell(k, k.place < 3 ? 'win' : 'lose', k, true); if (!endAt || karts.filter(q => q.human).every(q => q.done)) endAt = clock + (karts.filter(q => q.human).every(q => q.done) ? 3.5 : 45); }
  else if (k.lap === LAPS) { say(k, 'Final lap', 2); Snd.pick(); Snd.rush(); } else if (k.lap > 1) say(k, 'Lap ' + k.lap, 1.5);
}
function use(k, back) {
  if (!k.item || k.roll > 0 || k.spin > 0) return; const it = k.item; if (--k.ammo <= 0) k.item = null; else k.itemAt = clock + 1;
  if (it === 'energy') { k.boost = 2; if (k.human) { Snd.boost(); Snd.burp(); yell(k, 'boost'); } }
  if (it === 'bread') curse(k, 'birds'); if (it === 'curry') curse(k, 'fire');
  if (it === 'lid') k.shield = 8;
  if (it === 'pill') { k.trip = 5.5; k.safe = 5.5; if (k.human) Snd.win(); }
  if (it === 'grease') { const at = back === false && k.human ? 36 : -5, o = new THREE.Mesh(jamGeo, jamMat); track.at(k.idx + at, k.lat, o.position); o.scale.set(1.25, .1, 1.25); o.position.y += .12; scene.add(o); jams.push({ o, idx: track.i(k.idx + at), lat: k.lat, by: k, t: clock }); if (k.human) Snd.toss(); }
  if (it === 'stink') { Snd.fart(); for (const q of karts) if (q !== k && !q.done && prog(q) > prog(k)) { if (q.shield > 0) { q.shield = 0; continue; } if (q.trip > 0) continue; q.slow = 3; if (q.human) say(q, 'Something stinks', 1.6); } }
  if (it === 'bottle' || it === 'triple') { const o = mkBottle(), dir = back ? -1 : 1; o.rotation.x = 1.5; scene.add(o); shots.push({ o, dir, v: back ? -39 : 93, k: k.idx + k.frac + 3 * dir, lat: k.lat, by: k, t: clock, foe: back ? null : karts.filter(q => q !== k && !q.done && prog(q) > prog(k)).sort((a, b) => prog(a) - prog(b))[0] }); if (k.human) Snd.toss(); }
  if (it === 'rats') { const foe = karts.filter(q => q !== k && !q.done).sort((a, b) => prog(b) - prog(a))[0]; if (!foe) return; const o = mkRats(); scene.add(o); shots.push({ o, rats: true, v: 123, k: k.idx + k.frac + 3, lat: k.lat, by: k, t: clock, foe }); if (foe.human) say(foe, MOVES ? 'Rats incoming, jump' : 'Rats incoming', 2.5); if (k.human) Snd.toss(); }
}
function splat(k, c, by, how) {
  if (k.safe > 0 || k.done) return false; if (k.pos.y - k.gy > .75) { if (k.human) say(k, 'Dodged', .9); return false; }
  if (how === 'Bottled' && clock - k.duckT < .25) { if (k.human) { say(k, 'Ducked it', .9); Snd.whoosh(); yell(k, 'duck'); } return false; }
  sparks.burst(tmp2.copy(k.pos).setY(k.pos.y + 1.2), c, 26, .5);
  if (k.shield > 0) { k.shield = 0; k.safe = 1; if (k.human) say(k, 'Lid took it', 1.2); return true; }
  k.spin = 1.1; k.safe = 3; k.boost = 0; k.charge = 0; k.vy = 9; k.pos.y += .05; k.cans = Math.max(0, k.cans - 3); if (by && by !== k) by.hits++;
  if (k.human) { say(k, by && by !== k ? `${how} by ${RACERS[by.id].name}` : how, 1.8); shake = .5; } if (by && by.human && by !== k) say(by, 'Got ' + RACERS[k.id].name, 1.4);
  if (k.human) { Snd.oww(); if (by && by !== k && Math.random() < .4) yell(by, 'taunt', k, true); else yell(k, by ? 'ouch' : 'trap', k, true); } else if (by && by.human) yell(by, 'taunt');
  if (k.human || by && by.human) Snd.smash(); return true;
}
const gap = (a, b) => { const d = ((a - b) % track.n + track.n) % track.n; return d > track.n / 2 ? d - track.n : d; };
function things(dt) {
  jams = jams.filter(j => { let live = clock - j.t < 45; if (live) for (const k of karts) if (Math.abs(gap(k.idx + k.frac, j.idx)) < 1.6 && Math.abs(k.lat - j.lat) < 2.4 && (k !== j.by || clock - j.t > 1.5)) { if (splat(k, white, j.by, 'Greased')) { live = false; break; } } if (!live) scene.remove(j.o); return live; });
  shots = shots.filter(s => {
    s.k += s.v * dt / track.step; let live = clock - s.t < (s.rats ? 14 : s.v < 0 ? 2.5 : 5); const f = s.foe;
    if (f) { const near = gap(f.idx + f.frac, s.k); if (Math.abs(near) < 40) s.lat += clamp(f.lat - s.lat, -21 * dt, 21 * dt); if (s.rats && near < -3 && near > -30) live = false; } else s.lat *= Math.exp(-dt);
    track.at(s.k, s.lat, s.o.position); s.o.position.y += s.rats ? .1 + Math.abs(Math.sin(clock * 22)) * .25 : 2.3; if (s.rats) s.o.rotation.y = track.heading(s.k); else s.o.rotation.x += 14 * dt;
    if (!s.rats && Math.random() < .4) sparks.emit(s.o.position, V(), glass, .3, .25);
    for (const k of karts) if (k !== s.by && (!s.rats || k === f) && Math.abs(gap(k.idx + k.frac, s.k)) < 1.8 && Math.abs(k.lat - s.lat) < 2.2) { if (splat(k, s.rats ? fire[0] : glass, s.by, s.rats ? 'Mobbed' : 'Bottled') || !s.rats) { live = false; break; } }
    if (!live) scene.remove(s.o); return live;
  });
  world.hurdles.forEach((h, i) => { if (h.sw) h.sw.rotation.x = Math.sin(clock * 2.3 + i) * .16; });
  for (const b of world.boxes) b.o.rotation.y += dt * 1.6; for (const b of world.cans) b.o.rotation.y += dt * 3;
  for (const b of [...world.boxes, ...world.cans]) if (b.off && clock > b.off) { b.off = 0; b.o.visible = true; }
  police(dt);
}
// Every so often a patrol car chases whoever is leading. Jump it, dodge it, or bottle it.
function police(dt) {
  const first = karts.filter(k => !k.done).sort((a, b) => prog(b) - prog(a))[0];
  if (!cop) { if (clock > copAt && first && state === 'race') { cop = { g: buildCop(), k: first.idx - 62, lat: 0, t: clock, foe: first, say: 0 }; scene.add(cop.g); Snd.siren(); if (first.human) { say(first, 'Cops behind you', 2.2); yell(first, 'cops'); } } return; }
  const c = cop, f = c.foe, near = gap(f.idx + f.frac, c.k); let gone = clock - c.t > 15 || near < -45 || f.done;
  c.k += (near > 0 && near < 9 ? Math.max(f.v + 10, 42) : 75) * dt / track.step; c.lat += clamp((near > 0 ? f.lat : 0) - c.lat, -7.2 * dt, 7.2 * dt);
  track.at(c.k, c.lat, c.g.position); c.g.rotation.y = track.heading(c.k); const on = Math.floor(clock * 7) % 2; c.g.lights.forEach((l, i) => { l.visible = i === on; });
  if (Math.random() < .5) sparks.emit(tmp2.copy(c.g.position).setY(c.g.position.y + 3.4), V((Math.random() - .5) * 6, 5, (Math.random() - .5) * 6), on ? blue : red, .3, .3);
  if (clock > c.say) { c.say = clock + 1.6; if (f.human) Snd.siren(); }
  if (Math.abs(near) < 2.8 && Math.abs(f.lat - c.lat) < 2.5 && splat(f, red, null, 'Busted')) gone = true;
  for (const [list, cond] of [[shots, s => Math.abs(gap(s.k, c.k)) < 3], [jams, j => Math.abs(gap(j.idx, c.k)) < 2]]) for (const o of list) if (cond(o) && Math.abs(o.lat - c.lat) < 2.8) { gone = true; o.t = -99; sparks.burst(c.g.position, blue, 30, .6); Snd.smash(); if (o.by.human) say(o.by, 'Cop down', 1.6); break; }
  if (gone) { scene.remove(c.g); cop = null; copAt = clock + 26 + Math.random() * 10; }
}
function bump() {
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = karts[i], b = karts[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d < 2.6 && d > .01) { const p = (2.6 - d) / 2 / d; if (a.trip > 0 && !(b.trip > 0)) splat(b, fire[0], a, 'Flattened'); else if (b.trip > 0 && !(a.trip > 0)) splat(a, fire[0], b, 'Flattened'); a.pos.x -= dx * p; a.pos.z -= dz * p; b.pos.x += dx * p; b.pos.z += dz * p; } }
}
function pose(k, dt) {
  k.g.position.copy(k.pos); const slope = Math.atan2(track.p[track.i(k.idx + 2)].y - track.p[track.i(k.idx - 1)].y, 3 * track.step);
  k.lean += (k.steer - k.lean) * (1 - Math.exp(-10 * dt));
  k.g.rotation.set(0, k.h, 0); k.body.rotation.set(-slope - (k.boost > 0 ? .1 : 0), (k.spin > 0 ? k.spin * 11.4 : -k.lean * (k.charge > 0 ? .4 : .16)), k.lean * .1);
  k.squat += ((k.duck ? 1 : 0) - k.squat) * (1 - Math.exp(-20 * dt)); k.body.scale.set(1 + k.squat * .12, 1 - k.squat * .45, 1);
  const cu = k.curse; k.birds.visible = !!cu && cu.type === 'birds'; if (k.birds.visible) { k.birds.rotation.y += dt * 5; k.birds.position.y = 4.4 - 1.5 * Math.max(0, 1 - Math.abs(cu.at - clock) / .3); }
  if (dt && cu && cu.type === 'fire') for (let i = 0; i < 2; i++) sparks.emit(tmp2.set(k.pos.x - Math.sin(k.h) * .9 + Math.random() - .5, k.pos.y + 1.6, k.pos.z - Math.cos(k.h) * .9 + Math.random() - .5), V((Math.random() - .5) * 3, 9, (Math.random() - .5) * 3), fire[i], .6, .45);
  k.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -k.lean * .5 : 0; w.children[0].rotation.x += k.v * dt * 1.9; });
  k.bubble.visible = k.shield > 0; if (dt) k.bubble.rotation.y += dt * 4; k.shadow.position.y = .24 - (k.pos.y - k.gy);
  if (dt && k.slow > 0 && Math.random() < .4) sparks.emit(tmp2.copy(k.pos).setY(k.pos.y + 3), V((Math.random() - .5) * 3, 6, (Math.random() - .5) * 3), green, .3, .6);
  if (dt && k.trip > 0) sparks.emit(tmp2.copy(k.pos).setY(k.pos.y + 1), V((Math.random() - .5) * 8, 7, (Math.random() - .5) * 8), new THREE.Color().setHSL(Math.random(), .9, .5), .4, .5);
  if (dt) { const bx = k.pos.x - Math.sin(k.h) * 1.8, bz = k.pos.z - Math.cos(k.h) * 1.8;
    if (k.boost > 0) for (let i = 0; i < 2; i++) sparks.emit(tmp2.set(bx + Math.random() - .5, k.pos.y + .7, bz + Math.random() - .5), V(-Math.sin(k.h) * 5, 2, -Math.cos(k.h) * 5), fire[i], .55, .35);
    if (k.charge > .5) sparks.emit(tmp2.set(bx, k.pos.y + .3, bz), V((Math.random() - .5) * 9, 5, (Math.random() - .5) * 9), k.charge > 2 ? fire[0] : k.charge > 1 ? fire[1] : white, .28, .35);
    else if (Math.abs(k.lat) > ROAD + .8 && k.v > 8 && Math.random() < .5) sparks.emit(tmp2.set(bx, k.pos.y + .3, bz), V((Math.random() - .5) * 5, 4, (Math.random() - .5) * 5), white, .3, .4); }
}
function rank() { const s = [...karts].sort((a, b) => a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : prog(b) - prog(a)); s.forEach((k, i) => k.place = i + 1); return s; }

// ---------- views and HUD
function layout() {
  const W = SW(), H = SH(), n = cfg.n, tall = W < H, R = n === 1 ? [[0,0,1,1]] : n === 4 ? [[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]] : Array.from({ length: n }, (_, i) => tall ? [0, i / n, 1, 1 / n] : [i / n, 0, 1 / n, 1]);
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, n > 1 ? 1.5 : 2)); gl.setSize(W, H, false);
  views = R.map(([x, y, w, h], i) => { const old = views[i]; return { x: x * W, y: y * H, w: w * W, h: h * H, msg: old ? old.msg : '', until: old ? old.until : 0, yell: old ? old.yell : '', yellTill: old ? old.yellTill : 0 }; });
  $('views').innerHTML = views.map((v, i) => `<div class="view${(n === 1 ? ' solo' : '') + (n === 4 ? ' quad' : '') + (v.x > 0 ? ' seam' : '')}" style="left:${v.x}px;top:${v.y}px;width:${v.w}px;height:${v.h}px;--c:${PCOL[i]}"><div class="tl"><div><div class="place"></div><div class="lap"></div><div class="lap cash"></div></div><div class="slot"></div></div><div class="trip"></div><div class="muck"></div><div class="cue" hidden></div><div class="msg"></div><div class="yell" hidden></div><div class="lost" hidden>Can't see you. Driving for you until you step back in.</div><svg class="wheel" viewBox="-50 -50 100 100"><g><circle r="38" fill="none" stroke="#e6dfcc" stroke-width="13"/><path d="M-38 0H38M0 0V38" stroke="#e6dfcc" stroke-width="10"/><circle r="13" fill="${PCOL[i]}"/><circle cy="-38" r="6" fill="${PCOL[i]}"/></g></svg></div>`).join('');
  views.forEach((v, i) => { const e = $('views').children[i]; Object.assign(v, { place: e.querySelector('.place'), lapE: e.querySelector('.lap'), cash: e.querySelector('.cash'), tripE: e.querySelector('.trip'), slot: e.querySelector('.slot'), msgE: e.querySelector('.msg'), cueE: e.querySelector('.cue'), muckE: e.querySelector('.muck'), yellE: e.querySelector('.yell'), lostE: e.querySelector('.lost'), wh: e.querySelector('g'), last: {} }); cams[i] = cams[i] || new THREE.PerspectiveCamera(60, 1, .5, 1500); cams[i].aspect = v.w / v.h; });
  // small map and camera picture sit on the seams, clear of every kart
  const map = $('map').style, mini = $('mini').style, w = small() ? 144 : 208, ph = w * .5625;
  $('mini').hidden = !Input.players.some(p => p.c === 'cam');
  const mapH = small() ? 104 : 150, put = (s, x, y) => { s.left = x + 'px'; s.top = y + 'px'; };
  put(map, n === 1 ? W - 90 : n === 3 && !tall ? W * 2 / 3 : W / 2, n === 1 ? 62 : tall && n < 4 ? 8 : n === 2 ? H - ph - 176 : H - mapH - 10);
  put(mini, n === 1 ? W - w / 2 - 14 : n === 3 && !tall ? W / 3 : W / 2, n === 4 || (tall && n === 2) ? H / 2 - ph / 2 : n === 3 && tall ? H / 3 - ph / 2 : H - ph - 14);
}
function say(k, t, s) { const v = views[k.id]; if (v) { v.msg = t; v.until = clock + s; } }
// Shout a line from k, captioned in the view of `at` (a human). One mouth at a time, unless it is urgent.
let yellAt = 0, chatAt = 0;
function yell(k, kind, at = k, urgent) {
  const v = at.human && views[at.id]; if (!v || clock < yellAt && !urgent) return;
  const t = Voice.pick(LINES[kind] ? kind : 'idle'); for (const o of views) o.yellTill = 0; yellAt = clock + 2.8; v.yell = (k === at ? '' : RACERS[k.id].name + ': ') + t; v.yellTill = yellAt; Voice.speak(k.id, t);
}
function chatter() {
  if (clock < chatAt) return; const l = karts.filter(k => k.human && !k.done), first = !chatAt; chatAt = clock + 8 + Math.random() * 6; if (!l.length) return;
  const k = l[Math.floor(Math.random() * l.length)]; if (first) { Snd.yo(); yell(k, 'start'); } else if (Math.random() < .3) Snd.gut(); else yell(k, 'idle');
}
const setT = (v, key, el, val, html) => { if (v.last[key] !== val) { v.last[key] = val; if (html) el.innerHTML = val; else el.textContent = val; } };
function hud() {
  views.forEach((v, i) => { const k = karts[i], s = Input.players[i]; if (!k) return;
    setT(v, 'p', v.place, ORD[k.place - 1]); setT(v, 'l', v.lapE, `Lap ${clamp(k.lap, 1, LAPS)} of ${LAPS}`); setT(v, 'c', v.cash, `${k.cans} ${k.cans === 1 ? 'can' : 'cans'}` + (cup ? ` / Race ${cup.race + 1} of ${TRACKS.length}, ${cup.pts[k.id]} pts` : ''));
    const fx = k.trip > 0 ? 'trip on' : k.slow > 0 ? 'trip gas' : 'trip'; if (v.last.fx !== fx) { v.last.fx = fx; v.tripE.className = fx; }
    const show = k.roll > 0 ? ROLL[Math.floor(clock * 14) % ROLL.length] : k.item; setT(v, 'i', v.slot, show ? `<div>${ITEMS[show]}${NAMES[show]}${show === 'triple' && k.roll <= 0 ? ' ' + k.ammo : ''}</div>` : '', true);
    const cue = state === 'race' && k.spin <= 0 && k.cue ? k.cue.need : ''; if (v.last.cue !== cue) { v.last.cue = cue; v.cueE.hidden = !cue; v.cueE.className = 'cue ' + cue; v.cueE.textContent = cue ? cue.toUpperCase() + '!' : ''; }
    setT(v, 'mk', v.muckE, k.muck ? MUCK[k.muck.type] : '', true); const y = clock < v.yellTill && !Input.lost(s) ? v.yell : ''; if (v.last.y !== y) { v.last.y = y; v.yellE.hidden = !y; v.yellE.textContent = y; }
    setT(v, 'm', v.msgE, clock < v.until ? v.msg : ''); const lost = Input.lost(s) && !k.done; if (v.last.o !== lost) { v.last.o = lost; v.lostE.hidden = !lost; }
    v.wh.setAttribute('transform', `rotate(${(k.steer * 70).toFixed(1)})`); });
  const c = $('map').getContext('2d'); c.clearRect(0, 0, 300, 300); const q = p => [150 - p.x * .66, 150 - p.z * .66];
  for (const [w, s] of [[20, '#1c1a17'], [12, '#e6dfcc']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (let i = 0; i < track.n; i += 6) c[i ? 'lineTo' : 'moveTo'](...q(track.p[i])); c.closePath(); c.stroke(); }
  for (const k of [...karts].reverse()) { const [x, y] = q(k.pos); c.fillStyle = RACERS[k.id].c; c.beginPath(); c.arc(x, y, k.human ? 14 : 9, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = k.human ? '#1c1a17' : '#fff'; c.stroke(); }
  if (cop) { const [x, y] = q(cop.g.position); c.fillStyle = Math.floor(clock * 7) % 2 ? '#2a6cff' : '#ff2a20'; c.fillRect(x - 11, y - 11, 22, 22); }
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let beat = 0;
function shoot(dt) {
  // fires flare with the bass; smoothed so nothing strobes
  beat += ((Snd.bass() > .92 ? 1 : 0) - beat) * (1 - Math.exp(-7 * dt)); world.flames.forEach((f, i) => { const s = 1 + Math.sin(time * 9 + i * 2) * .12 + beat * .45; f.children[0].scale.y = f.children[1].scale.y = s; f.children[0].rotation.y = time * 3 + i; });
  const H = SH(); gl.setScissorTest(true); const now = state === 'race' || state === 'done' ? clock : state === 'count' ? 0 : time; world.traps.forEach(t => t.step(now));
  if (state === 'cup') { const c = cams[0], W = SW(); party.camera(c, W, H); if (world.snow) world.snow(time, c.position); gl.setViewport(0, 0, W, H); gl.setScissor(0, 0, W, H); gl.render(scene, c); return; }
  if (state === 'lobby' || state === 'check') {
    const c = cams[0] = cams[0] || new THREE.PerspectiveCamera(60, 1, .5, 1500), W = SW(); c.aspect = W / H; c.fov = 52; const k = karts[1];
    const a = k.h + .55 + Math.sin(time * .15) * .5; c.position.set(k.pos.x + Math.sin(a) * 12, k.pos.y + 4.6, k.pos.z + Math.cos(a) * 12);
    // keep the karts clear of the setup card
    c.lookAt(k.pos.x, k.pos.y + 1.5, k.pos.z); if (W > 900) c.setViewOffset(W, H, -W * .2, 0, W, H); else c.setViewOffset(W, H, 0, H * .28, W, H); c.updateProjectionMatrix(); if (world.snow) world.snow(time, c.position);
    gl.setViewport(0, 0, W, H); gl.setScissor(0, 0, W, H); gl.render(scene, c); return;
  }
  views.forEach((v, i) => { const k = karts[i], c = cams[i]; c.clearViewOffset();
    k.camH += wrap(k.h - k.camH) * (1 - Math.exp(-6 * dt)); const f = [Math.sin(k.camH), Math.cos(k.camH)], base = clamp(2 * Math.atan(.8 / c.aspect) * 57.3, 52, 76), want = base + (k.boost > 0 || k.trip > 0 ? 9 : 0) - (calm ? 0 : beat * 2.5);
    v.fov = v.fov ? v.fov + (want - v.fov) * (1 - Math.exp(-5 * dt)) : want; c.fov = v.fov; c.updateProjectionMatrix();
    c.position.set(k.pos.x - f[0] * 8.6, k.pos.y + 4.7 - k.squat * 1.7, k.pos.z - f[1] * 8.6); c.lookAt(k.pos.x + f[0] * 7, k.pos.y + 1.5, k.pos.z + f[1] * 7);
    if (k.trip > 0 && !calm) c.rotateZ(Math.sin(clock * 2.4) * .09); if (k.spin > 0 && !calm) c.position.y += Math.sin(clock * 50) * .12 * k.spin;
    for (const q of karts) q.g.visible = q === k || q.pos.distanceTo(c.position) > 8.4;
    if (world.snow) world.snow(time, c.position);
    gl.setViewport(v.x, H - v.y - v.h, v.w, v.h); gl.setScissor(v.x, H - v.y - v.h, v.w, v.h); gl.render(scene, c); });
}

// ---------- flow
function show(s) {
  state = s; for (const id of ['lobby', 'check', 'results', 'cup']) $(id).hidden = id !== (s === 'done' ? 'results' : s); const racing = ['count', 'race', 'done'].includes(s);
  $('hud').hidden = !racing; $('quit').hidden = !(s === 'count' || s === 'race'); $('sound').hidden = !$('quit').hidden; $('full').hidden = !$('quit').hidden || !document.fullscreenEnabled; $('turn').hidden = !$('quit').hidden || !phone; Input.racing = s === 'count' || s === 'race'; if (Input.racing && document.activeElement) document.activeElement.blur();
}
function fail(t) { $('err').textContent = t; $('err').hidden = !t; }
const ctrls = () => cfg.ctrl.slice(0, cfg.n);
let ready = [], busy = false, checkAt = 0;
async function begin() {
  if (busy) return; busy = true; Snd.init(); Snd.load(); fail(''); cup = cfg.cup ? { race: 0, pts: Array(6).fill(0), last: Array(6).fill(5), scored: false } : null; Input.setup(ctrls()); Input.sens = cfg.sens; const label = $('start').textContent;
  try {
    loadTrack(trackNow()); grid(cfg.n);
    if (Input.lanes) {
      $('start').textContent = 'Allow the camera'; let left = false;
      await Input.camera(t => { if (!left) { show('check'); left = true; } $('ctitle').textContent = t; });
      ready = Input.players.map(p => p.c !== 'cam'); Input.players.forEach(p => { p.fire = 0; p.hop = false; }); checkAt = time; show('check');
    } else count();
  } catch (e) {
    console.warn(e); show('lobby');
    fail(e.name === 'NotAllowedError' ? 'The camera is blocked here. Allow it for this page and try again, or open the game in Chrome or Edge on a computer. You can also set players to keys and race now.' : e.name === 'NotFoundError' ? 'No camera found. Plug one in, or set players to keys.' : e.name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again.' : 'Motion tracking could not start (' + e.message + '). Set players to keys to race without it.');
  }
  $('start').textContent = label; busy = false;
}
let countT = 0, lastN = 0;
const trackNow = () => cup ? cup.race : cfg.trk;
function count() { loadTrack(trackNow()); grid(cfg.n); views = []; clock = 0; endAt = 0; yellAt = chatAt = 0; Voice.hush(); Input.players.forEach(p => { p.fire = 0; p.hop = false; p.steer = p.raw = 0; }); show('count'); layout(); for (const k of karts) if (k.human) say(k, track.def.name + ': ' + track.def.tip, 2); countT = 4; lastN = 4; }
// After the results: the next race of the cup, the ceremony, or simply another go.
function next() {
  if (!cup) return count();
  if (state === 'cup') { cup = { race: 0, pts: Array(6).fill(0), last: Array(6).fill(5), scored: false }; return count(); }
  if (cup.race < TRACKS.length - 1) { cup.race++; cup.scored = false; return count(); }
  ceremony();
}
const standings = () => [...karts].sort((a, b) => cup.pts[b.id] - cup.pts[a.id] || cup.last[a.id] - cup.last[b.id]); // a tie goes to whoever did better in the latest race
const who1 = k => RACERS[k.id].name + (k.human ? `, player ${k.id + 1}` : '');
function ceremony() {
  const s = standings(), w = s[0]; for (const o of [...shots, ...jams]) scene.remove(o.o); shots = []; jams = []; if (cop) { scene.remove(cop.g); cop = null; }
  party = new Party(scene, track, s); show('cup'); $('cupT').textContent = `${who1(w)} wins the cup!`; $('haul').textContent = '';
  $('cupB').innerHTML = s.map((k, i) => `<li><b>${i + 1}</b><i style="background:${RACERS[k.id].c}"></i>${RACERS[k.id].name}: ${cup.pts[k.id]}</li>`).join('');
  endAt = time; Snd.music(true); Snd.win(); const t = Voice.pick('cup'); $('cupY').textContent = '"' + t + '"'; Voice.speak(w.id, t); Input.players.forEach(p => { p.fire = 0; });
}
function lobby() { cup = null; loadTrack(cfg.trk); ready = []; Input.stop(); Voice.hush(); Snd.music(false); Snd.engines([]); $('count').textContent = ''; grid(cfg.n); show('lobby'); }
function finish() {
  const s = rank(); if (cup && !cup.scored) { cup.scored = true; s.forEach((k, i) => { cup.pts[k.id] += POINTS[i]; cup.last[k.id] = i; }); } show('done'); Snd.music(false); Snd.engines([]); const w = s.find(k => k.human); $('rtitle').textContent = s[0].human ? `Player ${s[0].id + 1} wins` : `${RACERS[s[0].id].name} wins`;
  const f = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  $('board').innerHTML = s.map((k, i) => `<li class="${k.human ? 'me' : ''}"><b>${i + 1}</b><i style="background:${RACERS[k.id].c}"></i><span>${who1(k)}</span><span>${cup ? `+${POINTS[i]}` : `${k.hits} ${k.hits === 1 ? 'hit' : 'hits'}, ${k.cans} ${k.cans === 1 ? 'can' : 'cans'}`}</span><span>${cup ? cup.pts[k.id] + ' points' : k.done ? f(k.done) : 'Still out there'}</span></li>`).join('');
  const more = cup && cup.race < TRACKS.length - 1; $('again').textContent = !cup ? 'Race again' : more ? 'Next: ' + TRACKS[cup.race + 1].name : 'Crown the champion'; $('menu').textContent = cup ? 'Leave the cup' : 'Change setup';
  $('rhint').textContent = (cup ? `Race ${cup.race + 1} of ${TRACKS.length}. Cup leader: ${who1(standings()[0])}. ` : '') + (Input.lanes ? 'Raise a hand over your head to go on.' : ''); endAt = time; Input.players.forEach(p => p.fire = false);
}
let prev = 0, miniT = 0;
function tick(ms) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (ms - prev) / 1000 || 0); prev = ms; frame(dt);
}
function frame(dt) {
  time += dt; Input.step(dt);
  if (state === 'check' && Input.live) {
    Input.players.forEach((p, i) => { if (p.c === 'cam' && Input.take(p) && !Input.lost(p) && time - checkAt > .8) { if (!ready[i]) Snd.pick(); ready[i] = true; } });
    if (Input.lanes && ready.length) { $('ctitle').textContent = 'Stand in your colour, then raise a hand when ready'; Input.draw($('cam'), p => `Player ${p.i + 1}: ${p.duck ? 'ducking' : ready[p.i] ? 'ready' : Input.lost(p) ? 'step in' : 'raise a hand'}`); if (ready.every(Boolean)) { ready = []; count(); } }
    return;
  }
  if (state === 'count') { countT -= dt; const n = Math.ceil(countT) - 1; if (n !== lastN) { lastN = n; $('count').textContent = n > 0 ? n : 'Go'; Snd.beep(n <= 0); } Input.players.forEach(p => { p.fire = 0; p.hop = false; }); karts.forEach(k => { const s = Input.players[k.id]; k.steer = k.human && s ? s.steer : 0; pose(k, 0); k.lean = k.steer; });
    if (countT <= 1) { state = 'race'; Snd.music(true); } }
  if (state === 'race' || state === 'done') {
    clock += dt; const n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) { karts.forEach(k => drive(k, dt / n)); bump(); things(dt / n); }
    rank(); karts.forEach(k => { pose(k, dt); });
    if (clock > .9) $('count').textContent = '';
    if (state === 'race') { chatter(); Snd.engines(karts.filter(k => k.human).map(k => k.v / VMAX)); if (endAt && clock > endAt) finish(); }
    else if (time - endAt > 2.5 && Input.lanes) { if (Input.players.map(p => p.c === 'cam' && Input.take(p)).some(Boolean)) next(); } else Input.players.forEach(p => p.fire = false);
  }
  if (state === 'cup') { party.step(dt, sparks); const h = party.haul(); if ($('haul').textContent !== h) $('haul').textContent = h; if (Input.players.map(p => p.c === 'cam' && Input.take(p)).some(Boolean) && time - endAt > 10) next(); }
  if (state !== 'cup') overlay(dt); sparks.step(dt); shoot(dt);
}
function overlay(dt) {
  if (state !== 'lobby') { hud(); if ((miniT += dt) > .06 && !$('mini').hidden) { miniT = 0; Input.draw($('mini')); } }
}

// ---------- controls
const phone = matchMedia('(pointer:coarse)').matches;
const seg = (id, items, get, set) => { const e = $(id); const draw = () => e.innerHTML = items.map((t, i) => `<button id="${id}${i}" aria-pressed="${get() === i}">${t}</button>`).join(''); draw(); e.onclick = v => { const b = v.target.closest('button'); if (!b) return; const i = +b.id.slice(id.length); set(i); save(); draw(); $(id + i).focus(); }; };
function who() { $('who').innerHTML = ctrls().map((c, i) => `<label><span><i style="background:${PCOL[i]}"></i>${i + 1}. ${RACERS[i].name}</span><select id="ctrl${i}">${[['cam', 'Webcam'], ['arrows', 'Arrow keys'], ['wasd', 'WASD keys']].map(([v, t]) => `<option value="${v}"${v === c ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join(''); label(); }
const label = () => { $('start').textContent = ctrls().includes('cam') ? 'Turn on camera' : 'Start race'; };
const sensT = () => { $('sensT').textContent = cfg.sens < .9 ? 'Gentle' : cfg.sens > 1.2 ? 'Sharp' : 'Normal'; };
try {
  gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  gl.outputEncoding = THREE.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  const resize = () => { fitPage(); if (['lobby', 'check', 'cup'].includes(state)) { gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(SW(), SH(), false); } else layout(); };
  const mode = () => { $('trkR').hidden = cfg.cup; $('cupN').hidden = !cfg.cup; }; seg('mode', ['Single race', 'Cup, 4 races'], () => +cfg.cup, i => { cfg.cup = !!i; mode(); }); mode();
  seg('num', ['1', '2', '3', '4'], () => cfg.n - 1, i => { cfg.n = i + 1; who(); }); seg('trk', TRACKS.map(t => t.name), () => cfg.trk, i => { cfg.trk = i; loadTrack(i); grid(cfg.n); }); seg('lvl', LEVELS.map(l => l[0]), () => cfg.lvl, i => { cfg.lvl = i; });
  $('who').onchange = e => { const i = +e.target.id.slice(4), v = e.target.value; if (v !== 'cam') cfg.ctrl = cfg.ctrl.map((c, j) => j !== i && c === v ? 'cam' : c); cfg.ctrl[i] = v; save(); who(); };
  $('sens').value = cfg.sens; sensT(); $('sens').oninput = e => { cfg.sens = +e.target.value; sensT(); save(); };
  $('start').onclick = begin; $('back').onclick = lobby; $('force').onclick = () => { if (Input.live && Input.engine) { ready = []; count(); } };
  $('quit').onclick = $('menu').onclick = $('cupQ').onclick = lobby; $('again').onclick = $('cupA').onclick = next;
  $('sound').onclick = e => { const on = !Snd.on; Snd.set(on); if (!on) Voice.hush(); e.target.textContent = on ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', on); e.target.blur(); };
  if (!document.fullscreenEnabled) $('full').hidden = true; $('full').onclick = e => { e.target.blur(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('full').hidden = true; }); };
  $('turn').onclick = () => goSideways(!sideways); addEventListener('resize', resize);
  document.fonts.load('40px "Permanent Marker"').catch(() => {}).then(() => { loadTrack(cfg.trk); grid(cfg.n); who(); resize(); show('lobby'); requestAnimationFrame(tick); });
  window.KART = { gl, use, next, get cup() { return cup; }, get party() { return party; }, curse, get world() { return world; }, get views() { return views; }, get cop() { return cop; }, set copAt(v) { copAt = v; }, get karts() { return karts; }, get state() { return state; }, get clock() { return clock; }, get track() { return track; }, frame, Input };
} catch (e) { console.error(e); fail('This game needs 3D graphics (WebGL), which this browser has turned off.'); $('start').disabled = true; $('start').textContent = 'Unavailable'; }
}
