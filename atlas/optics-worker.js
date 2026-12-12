/* Web Worker host for the optics engine. */
importScripts('optics-core.js', 'optics-run.js');
let timer, engine = null, current = null;
function transfer(msg) {
  const list = [];
  for (const k of ['frame', 'long', 'fringes', 'acf', 'recon', 'reconWide']) if (msg[k]) list.push(msg[k].buffer);
  self.postMessage(msg, list);
}
function pump() {
  if (!current) return;
  const running = current.step(24);
  if (running) timer=setTimeout(pump, current.pace || 0);
  else current = null;
}
self.onmessage = e => {
  const m = e.data;
  if (m.type === 'init') {
    engine = new self.Optics.Engine(m.cfg);
    self.postMessage({ type: 'ready', key: m.key, pix: engine.pix, lambdaOverD: engine.lambdaOverD, r0: engine.r0, seeingEff: engine.seeingEff, N: engine.N });
  } else if (m.type === 'observe') {
    clearTimeout(timer);if (current) current.stop();
    current = self.OpticsRun.Observation(engine, m.req, transfer);
    pump();
  } else if (m.type === 'stop') {
    clearTimeout(timer);if (current) current.stop();
    current = null;
  }
};
