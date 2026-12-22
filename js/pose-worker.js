importScripts('pose-core.js', '../vendor/vision_bundle.js');
onmessage = async ({ data: m }) => {
  try {
    if (m.t === 'init') postMessage({ t: 'ready', kind: await PoseCore.init(m) });
    else if (m.t === 'count') await PoseCore.count(m.n);
    else { let poses = []; try { poses = PoseCore.detect(m.img, m.ts); } finally { m.img.close(); } postMessage({ t: 'poses', poses }); }
  } catch (e) { postMessage({ t: 'error', msg: String(e && e.message || e), init: m.t === 'init' }); }
};
