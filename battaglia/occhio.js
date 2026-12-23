// Fotocamera e riconoscimento della persona inquadrata. Tutto resta sul telefono: nessuna immagine viene inviata.
const Occhio = (() => {
  const video = document.getElementById('video'), q = document.createElement('canvas'); q.width = q.height = 256;
  const x = q.getContext('2d', { willReadFrequently: false });
  let umano, flusso, attivo = false, scala = 1, aggancio = { zona: null, t: 0 }, ultimoErrore = null;
  const script = (u) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => ko(new Error('Non scarico ' + u)); document.head.appendChild(s); });
  async function apri() {
    if (flusso && flusso.getVideoTracks()[0].readyState === 'live') return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('no'), { name: 'NonSupportata' });
    flusso = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
    video.srcObject = flusso; await video.play().catch(() => {}); document.body.classList.add('camera');
  }
  function chiudi() { attivo = false; if (flusso) flusso.getTracks().forEach(t => t.stop()); flusso = null; video.srcObject = null; document.body.classList.remove('camera'); }
  async function prepara(avanza) {
    if (umano) return avanza(1);
    avanza(0.1); if (!window.Human) await script('libs/human.js'); avanza(0.45);
    const spento = { enabled: false }, C = Human.Human || Human.default || Human;
    const u = new C({ backend: 'webgl', modelBasePath: 'modelli/', cacheSensitivity: 0, warmup: 'none', debug: false, filter: spento, face: spento, hand: spento, object: spento, gesture: spento, segmentation: spento, body: { enabled: true, modelPath: 'movenet-lightning.json', minConfidence: 0.1, maxDetected: 1 } });
    await u.load(); avanza(0.7); await new Promise(r => setTimeout(r, 60));
    x.fillRect(0, 0, 256, 256); const p = await u.detect(q); if (p.error) throw new Error(p.error); // prima passata: compila tutto
    umano = u; avanza(1);
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function alSegmento(a, b) { const c = [128, 128], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l)); return dist(c, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  // null: nessuno; 'fuori': persona vista ma non nel mirino; 'corpo'; 'testa'
  function giudica(corpo) {
    if (!corpo) return null; const p = {}; let n = 0; for (const k of corpo.keypoints) if (k.score >= 0.3) { p[k.part] = k.position; n++; }
    const viso = ['nose', 'leftEye', 'rightEye', 'leftEar', 'rightEar'].filter(k => p[k]).map(k => p[k]), sp = p.leftShoulder && p.rightShoulder;
    if (n < 4 || !(sp || viso.length >= 3)) return null;
    let u = 0; if (sp) u = dist(p.leftShoulder, p.rightShoulder); // larghezza spalle
    if (sp && (p.leftHip || p.rightHip)) u = Math.max(u, 0.62 * dist(p.leftShoulder, p.leftHip || p.rightHip));
    if (viso.length > 1) u = Math.max(u, 1.7 * Math.max(...viso.map(a => dist(a, viso[0]))));
    u = Math.max(u, 10);
    if (viso.length) { const c = [0, 1].map(i => viso.reduce((s, v) => s + v[i], 0) / viso.length); if (dist(c, [128, 128]) < u * 0.42) return 'testa'; }
    let d = 1e9; for (const [a, b] of [['leftShoulder', 'rightShoulder'], ['leftShoulder', 'leftHip'], ['rightShoulder', 'rightHip'], ['leftShoulder', 'rightHip'], ['rightShoulder', 'leftHip'], ['leftHip', 'rightHip'], ['leftHip', 'leftKnee'], ['rightHip', 'rightKnee'], ['leftKnee', 'leftAnkle'], ['rightKnee', 'rightAnkle'], ['leftShoulder', 'leftElbow'], ['rightShoulder', 'rightElbow']]) if (p[a] && p[b]) d = Math.min(d, alSegmento(p[a], p[b]));
    if (sp && !p.leftHip && !p.rightHip) { const m = [(p.leftShoulder[0] + p.rightShoulder[0]) / 2, (p.leftShoulder[1] + p.rightShoulder[1]) / 2]; d = Math.min(d, alSegmento(m, [m[0], m[1] + u * 1.2])); }
    return d < Math.max(u * 0.3, 7) ? 'corpo' : 'fuori';
  }
  async function guarda() {
    const w = video.videoWidth, h = video.videoHeight; if (!w || !umano) return;
    const s = Math.min(w, h) * scala; x.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 256, 256);
    const r = await umano.detect(q); if (r.error) { ultimoErrore = r.error; return; }
    const z = giudica(r.body && r.body[0]);
    // alterna vista intera e ingrandita, così prende anche chi è lontano; se ha trovato qualcuno resta su quella vista
    if (z === null) scala = scala === 1 ? 0.45 : 1;
    if (z === 'corpo' || z === 'testa') aggancio = { zona: z, t: performance.now() };
  }
  async function ciclo() { while (attivo) { try { await guarda(); } catch (e) { ultimoErrore = String(e); } await new Promise(r => setTimeout(r, 70)); } }
  return { apri, chiudi, prepara, giudica, parti() { if (!attivo) { attivo = true; ciclo(); } }, ferma() { attivo = false; }, zona: () => performance.now() - aggancio.t < 420 ? aggancio.zona : null, get errore() { return ultimoErrore; } };
})();
