// All sound is synthesised.
const Snd = {
  on: true, ctx: null, eng: [],
  init() { if (this.ctx) { this.ctx.resume(); return; } try { const A = window.AudioContext || window.webkitAudioContext; this.ctx = new A(); this.out = this.ctx.createGain(); this.out.gain.value = this.on ? .5 : 0; this.out.connect(this.ctx.destination); this.ctx.resume(); } catch (e) { this.ctx = null; } },
  set(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? .5 : 0, this.ctx.currentTime, .03); },
  note(f, d = .15, type = 'square', v = .15, to = 0, when = 0) { const c = this.ctx; if (!c) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02); },
  beep(go) { this.note(go ? 880 : 440, go ? .6 : .25, 'square', .2); },
  boost() { this.note(180, .5, 'sawtooth', .16, 900); }, pick() { [660, 830, 990].forEach((f, i) => this.note(f, .12, 'triangle', .25, 0, i * .07)); },
  hit() { this.note(400, .6, 'sawtooth', .2, 60); }, toss() { this.note(700, .2, 'triangle', .25, 300); }, win() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, .3, 'square', .14, 0, i * .13)); },
  engines(sp) { const c = this.ctx; if (!c) return; sp.forEach((v, i) => { let e = this.eng[i]; if (!e) { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f).connect(g).connect(this.out); o.start(); e = this.eng[i] = { o, g }; } e.o.frequency.setTargetAtTime(48 + i * 7 + v * 90, c.currentTime, .06); e.g.gain.setTargetAtTime(.07, c.currentTime, .1); }); for (let i = sp.length; i < this.eng.length; i++) this.eng[i].g.gain.setTargetAtTime(0, c.currentTime, .1); },
  // Race music. The last 2 seconds of the file are silent, so the loop ends before them.
  async load() { if (this.song || !this.ctx) return; this.song = 'loading'; try { const r = await fetch('audio/race.mp3'); if (!r.ok) throw new Error(r.status); this.song = await this.ctx.decodeAudioData(await r.arrayBuffer()); if (this.want) this.music(true); } catch (e) { console.warn('music', e); this.song = null; } },
  music(play) {
    this.want = play; if (this.src) { this.src.stop(); this.src = null; }
    if (!play || !this.ctx || !this.song || this.song === 'loading') return;
    const c = this.ctx, s = this.src = c.createBufferSource(), g = c.createGain(); s.buffer = this.song; s.loop = true; s.loopEnd = 138.1; g.gain.value = .42; // the file is mastered very loud
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.bins = new Uint8Array(256); s.connect(g).connect(this.out); s.connect(this.an); s.start();
  },
  rush() { if (this.src) this.src.playbackRate.setTargetAtTime(1.1, this.ctx.currentTime, .4); },
  bass() { if (!this.src || !this.on) return 0; this.an.getByteFrequencyData(this.bins); return (this.bins[0] + this.bins[1]) / 510; },
  siren() { for (let i = 0; i < 6; i++) this.note(i % 2 ? 620 : 860, .24, 'square', .07, 0, i * .25); },
  can() { this.note(1500, .07, 'triangle', .2, 2100); }, hop() { this.note(240, .18, 'triangle', .22, 520); },
  smash() { this.note(2400, .18, 'sawtooth', .1, 500); this.hit(); },
};
