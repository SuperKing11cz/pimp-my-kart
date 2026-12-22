// Turns webcam poses and keys into { steer:-1..1, fire, hop, duck } for each player.
// Camera players each own a vertical lane of the mirrored picture, left to right.
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PCOL = ['#d8402f', '#c98a0a', '#2f86c9', '#8a4fc4'];
const Input = {
  players: [], sens: 1, vid: null, stream: null, live: false, kind: '', keys: {},
  setup(ctrls) {
    let lane = 0; const n = ctrls.filter(c => c === 'cam').length;
    this.players = ctrls.map((c, i) => ({ i, c, lane: c === 'cam' ? lane++ : -1, steer: 0, raw: 0, fire: 0, up: 0, hop: false, duck: false, duckAt: 0, base: 0, calm: 0, armed: true, seen: c === 'cam' ? 0 : Infinity, pose: null, mode: '' }));
    this.lanes = n;
  },
  // Ask for the camera first (must follow a click), then load the tracker.
  async camera(progress) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('no camera API'), { name: 'NotAllowedError' });
    if (!this.stream || !this.stream.active) {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
      this.vid = $('vid'); this.vid.srcObject = this.stream; await this.vid.play();
    }
    const n = Math.max(1, this.lanes);
    if (this.engine) this.engine.count(n); else await this.load(n, progress);
    if (!this.live) { this.live = true; this.pump(); }
  },
  async load(n, progress) {
    const url = p => new URL(p, document.baseURI).href;
    const res = await fetch(url('vendor/pose_lite.bin')); if (!res.ok) throw new Error('model ' + res.status);
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; progress(`Loading motion tracking, ${(got / 1e6).toFixed(1)} of 15 MB`); }
    const model = await new Blob(parts).arrayBuffer(); progress('Preparing motion tracking');
    const cfg = { t: 'init', base: url('vendor'), model, count: n };
    try { this.engine = await this.viaWorker(cfg); }
    catch (e) { console.warn('worker tracking unavailable, using the page', e); this.engine = await this.viaPage(cfg); }
  },
  viaWorker(cfg) {
    return new Promise((ok, no) => {
      const w = new Worker('js/pose-worker.js'), fail = e => { clearTimeout(to); w.terminate(); no(e); }, to = setTimeout(() => fail(new Error('timeout')), 45000);
      w.onerror = e => fail(new Error(e.message || 'worker'));
      w.onmessage = ({ data: m }) => {
        if (m.t === 'ready') { clearTimeout(to); this.kind = m.kind + ' worker'; w.onerror = () => {}; ok({ count: n => w.postMessage({ t: 'count', n }), detect: (img, ts) => new Promise(r => { this.res = r; w.postMessage({ t: 'frame', img, ts }, [img]); }) }); }
        else if (m.t === 'poses') this.res && this.res(m.poses);
        else if (m.init) fail(new Error(m.msg)); else { console.warn('tracking', m.msg); this.res && this.res([]); }
      };
      w.postMessage(cfg);
    });
  },
  async viaPage(cfg) {
    const add = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error('could not load ' + s)); document.head.append(e); });
    await add('js/pose-core.js'); await add('vendor/vision_bundle.js'); this.kind = await PoseCore.init(cfg) + ' page';
    return { count: n => PoseCore.count(n), detect: async (img, ts) => { try { return PoseCore.detect(img, ts); } finally { img.close(); } } };
  },
  // The picture people are seen in: [source, width, height]. When the page is turned on a phone whose own
  // rotation is locked, the camera still films upright, so everyone lies on their side until we turn it too.
  turned: false,
  frame() {
    const v = this.vid, w = v.videoWidth, h = v.videoHeight; if (!this.turned || w > h) return [v, w, h];
    const c = this.tc = this.tc || document.createElement('canvas'), k = Math.min(1, 960 / h), W = Math.round(h * k), H = Math.round(w * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.setTransform(0, 1, -1, 0, W, 0); g.drawImage(v, 0, 0, H, W); return [c, W, H];
  },
  async pump() {
    let last = -1;
    while (this.live) {
      const v = this.vid;
      if (v.readyState >= 2 && v.currentTime !== last) {
        last = v.currentTime;
        try { const [src, vw, vh] = this.frame(), w = 640, h = Math.round(640 * vh / vw); const img = await createImageBitmap(src, { resizeWidth: w, resizeHeight: h }); this.poses(await this.engine.detect(img, performance.now()), w / h); this.rate = (this.rate || 0) + 1; }
        catch (e) { console.warn('frame', e); await new Promise(r => setTimeout(r, 200)); }
      }
      await new Promise(r => setTimeout(r, 6));
    }
  },
  stop() { this.live = false; if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; },
  poses(list, asp) {
    const now = performance.now(), best = [];
    for (const raw of list) {
      const p = raw.map(([x, y, v]) => [(1 - x) * asp, y, v]); // mirrored, square units
      const mid = (p[1][0] + p[2][0]) / 2 / asp, lane = clamp(Math.floor(mid * this.lanes), 0, this.lanes - 1);
      const size = Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1]);
      if (size > .03 && (!best[lane] || best[lane].size < size)) best[lane] = { p, size };
    }
    for (const s of this.players) if (s.c === 'cam' && best[s.lane]) this.read(s, best[s.lane], asp, now);
  },
  // p: nose, L/R shoulder, L/R elbow, L/R wrist, L/R hip (the player's own left and right)
  read(s, { p, size }, asp, now) {
    const [nose, ls, rs, , , lw, rw] = p, sy = (ls[1] + rs[1]) / 2, wide = Math.max(size, .05);
    s.pose = { p, asp }; s.seen = now;
    // a throw is a hand well above the head and over its own shoulder, so wide arms in a hard turn don't count
    const above = (w, sh) => w[2] > .5 && w[1] < nose[1] - .55 * wide && Math.abs(w[0] - sh[0]) < 1.1 * wide;
    const L = above(lw, ls), R = above(rw, rs); s.up = L || R ? s.up + 1 : 0;
    if (s.up >= 2 && s.armed) { s.fire = L && !R ? -1 : 1; s.armed = false; } // left hand throws backwards
    if (!s.up) s.armed = true;
    if (MOVES) {
    // a jump: shoulders rise quickly above where they normally sit
    if (!s.base) s.base = sy;
    if (s.base - sy > .22 * wide && now > s.calm) { s.hop = true; s.calm = now + 900; }
    // a duck: shoulders held well below that line. The line barely moves meanwhile, so it can be held,
    // but after 4 seconds the player has probably just sat down or stepped back, so start afresh.
    const drop = sy - s.base;
    if (!s.duck && drop > .42 * wide && now > s.calm - 400) { s.duck = true; s.duckAt = now; }
    else if (s.duck && now - s.duckAt > 4000) { s.duck = false; s.base = sy; s.calm = now + 600; }
    else if (s.duck && drop < .25 * wide) { s.duck = false; s.calm = Math.max(s.calm, now + 600); } // standing up is not a jump
    s.base += (sy - s.base) * (s.duck ? .006 : Math.abs(s.base - sy) > .12 * wide ? .03 : .12);
    }
    if (s.up) return; // keep the last steering while throwing
    const dx = rw[0] - lw[0], dy = rw[1] - lw[1], low = sy + 1.5 * wide;
    let ang, full;
    if (lw[2] > .5 && rw[2] > .5 && Math.hypot(dx, dy) > .4 * wide && lw[1] < low && rw[1] < low) { ang = Math.atan2(dy, dx); full = .75; s.mode = 'wheel'; if (Math.abs(ang) > 2.4) ang = Math.sign(s.raw || 1) * full; }
    else { ang = Math.atan2(rs[1] - ls[1], Math.max(.01, rs[0] - ls[0])); full = .36; s.mode = 'lean'; } // hands down: lean your shoulders
    const dead = .07, a = Math.sign(ang) * Math.max(0, Math.abs(ang) - dead);
    s.raw = clamp(a / (full - dead) * this.sens, -1, 1);
  },
  step(dt) {
    const now = performance.now();
    for (const s of this.players) {
      if (s.c !== 'cam') { const k = this.keys, [l, r] = s.c === 'arrows' ? ['ArrowLeft', 'ArrowRight'] : ['KeyA', 'KeyD']; s.raw = (k[r] ? 1 : 0) - (k[l] ? 1 : 0); s.duck = MOVES && !!(s.c === 'arrows' ? k.Slash || k.Numpad0 : k.KeyE); }
      else if (now - s.seen > 500) { s.raw *= Math.exp(-4 * dt); if (now - s.seen > 1200) s.duck = false; }
      s.steer += (s.raw - s.steer) * (1 - Math.exp(-(s.c === 'cam' ? 18 : 9) * dt));
    }
  },
  lost(s) { return s.c === 'cam' && performance.now() - s.seen > 1200; },
  take(s) { const f = s.fire; s.fire = 0; return f; },
  jump(s) { const h = s.hop; s.hop = false; return h; },
  // Mirrored picture with a cartoon wheel in each player's hands.
  draw(cv, names) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, v = this.vid; c.clearRect(0, 0, W, H);
    if (v && v.readyState >= 2) { const [src, vw, vh] = this.frame(), k = Math.min(W / vw, H / vh), w = vw * k, h = vh * k, ox = (W - w) / 2, oy = (H - h) / 2;
      c.save(); c.translate(ox + w, oy); c.scale(-1, 1); c.drawImage(src, 0, 0, w, h); c.restore();
      const u = W / 1280;
      for (const s of this.players) if (s.c === 'cam') {
        const lx = ox + w * s.lane / this.lanes, lw = w / this.lanes, on = !this.lost(s); c.strokeStyle = PCOL[s.i]; c.lineWidth = 10 * u; c.globalAlpha = on ? 1 : .5; c.strokeRect(lx + 5 * u, oy + 5 * u, lw - 10 * u, h - 10 * u); c.globalAlpha = 1;
        if (on && s.pose) { const q = i => [ox + s.pose.p[i][0] * h, oy + s.pose.p[i][1] * h];
          c.lineCap = 'round'; c.lineWidth = 12 * u; c.strokeStyle = PCOL[s.i]; c.beginPath(); for (const ch of [[5, 3, 1, 2, 4, 6]]) ch.forEach((i, j) => c[j ? 'lineTo' : 'moveTo'](...q(i))); c.stroke();
          const [a, b] = [q(5), q(6)];
          if (s.mode === 'wheel' && !s.up) { c.save(); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); wheelArt(c, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); c.restore(); }
          else for (const m of [a, b]) { c.fillStyle = '#ffb52e'; c.beginPath(); c.arc(m[0], m[1], 16 * u, 0, 7); c.fill(); } }
        if (names) { c.fillStyle = PCOL[s.i]; const t = names(s), fs = Math.min(40, lw / 11); c.font = `${fs}px "Permanent Marker",sans-serif`; const tw = c.measureText(t).width + 36; c.fillRect(lx + lw / 2 - tw / 2, oy + h - 74, tw, 60); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(t, lx + lw / 2, oy + h - 44 + fs * .36); }
      } }
  },
};
function wheelArt(c, r) { c.lineWidth = r * .24; c.strokeStyle = '#1c1a17'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, 0); c.lineTo(0, r); c.stroke(); c.fillStyle = '#ffb52e'; c.beginPath(); c.arc(0, 0, r * .3, 0, 7); c.fill(); }
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,button') && !Input.racing) return;
  if (/^(Arrow|Space|Slash)/.test(e.code) && Input.racing) e.preventDefault();
  Input.keys[e.code] = true; if (e.repeat) return;
  for (const s of Input.players) if ((s.c === 'arrows' && (e.code === 'ArrowUp' || e.code === 'Enter')) || (s.c === 'wasd' && (e.code === 'KeyW' || e.code === 'Space'))) s.fire = 1;
  for (const s of Input.players) { if (MOVES && e.code === (s.c === 'arrows' ? 'ArrowDown' : s.c === 'wasd' ? 'KeyS' : '')) s.hop = true; if (e.code === (s.c === 'arrows' ? 'ShiftRight' : s.c === 'wasd' ? 'KeyQ' : '')) s.fire = -1; }
});
addEventListener('keyup', e => { Input.keys[e.code] = false; }); addEventListener('blur', () => { Input.keys = {}; });
