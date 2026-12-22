// Pose detection, usable from a worker or (as a fallback) from the page itself.
// The library is a CommonJS bundle, so it needs an `exports` object to write to.
self.exports = self.exports || {};
const PoseCore = {
  async init({ base, model, count }) {
    const { FilesetResolver, PoseLandmarker } = self.exports;
    const files = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
    const make = delegate => PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: new Uint8Array(model.slice(0)), delegate }, runningMode: 'VIDEO', numPoses: count,
      minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
    try { this.lm = await make('GPU'); this.kind = 'GPU'; } catch (e) { this.lm = await make('CPU'); this.kind = 'CPU'; }
    return this.kind;
  },
  count(n) { return this.lm.setOptions({ numPoses: n }); },
  detect(img, ts) {
    const r = this.lm.detectForVideo(img, ts), KEEP = [0, 11, 12, 13, 14, 15, 16, 23, 24];
    const out = r.landmarks.map(l => KEEP.map(i => [l[i].x, l[i].y, l[i].visibility]));
    if (r.close) r.close(); return out;
  },
};
