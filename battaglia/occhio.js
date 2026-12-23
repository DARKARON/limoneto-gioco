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
  // --- colore della maglia: 3 colori dominanti in spazio Lab, [L, a, b, peso] ---
  const mt = document.createElement('canvas'); mt.width = mt.height = 16; const xt = mt.getContext('2d', { willReadFrequently: true });
  const lin = (v) => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }, fl = (v) => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  function lab(R, G, B) { R = lin(R); G = lin(G); B = lin(B); const X = fl((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), Y = fl(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = fl((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883); const L = 116 * Y - 16, k = 65 / (Math.max(0, L) + 14); return [L, 500 * (X - Y) * k, 200 * (Y - Z) * k]; } // tinta divisa per la luce: regge ombra e sole
  const KL = 0.25; // la luminosità conta poco: cambia con la luce e col telefono
  const dc = (p, c) => Math.hypot((p[0] - c[0]) * KL, p[1] - c[1], p[2] - c[2]);
  function firma(src, sx, sy, w, h) {
    xt.drawImage(src, sx, sy, w, h, 0, 0, 16, 16); const d = xt.getImageData(0, 0, 16, 16).data, px = []; for (let i = 0; i < d.length; i += 4) px.push(lab(d[i], d[i + 1], d[i + 2]));
    const ord = [...px].sort((a, b) => a[0] - b[0]); let c = [0.15, 0.5, 0.85].map(k => ord[Math.floor(k * px.length)].slice()), n = [];
    for (let g = 0; g < 7; g++) { const s = c.map(() => [0, 0, 0, 0]); for (const p of px) { let m = 0, md = 1e9; c.forEach((q, i) => { const e = dc(p, q); if (e < md) { md = e; m = i; } }); s[m][0] += p[0]; s[m][1] += p[1]; s[m][2] += p[2]; s[m][3]++; } c = s.map((q, i) => q[3] ? [q[0] / q[3], q[1] / q[3], q[2] / q[3]] : c[i]); n = s.map(q => q[3]); }
    return c.map((q, i) => [...q.map(v => Math.round(v)), Math.round(n[i] / px.length * 100) / 100]).filter(q => q[3] > 0.06);
  }
  function differenza(vista, reg) { // le tinte vive contano più dei grigi, che stanno ovunque (ombre, zaini, pareti)
    const v = (p, q) => { let s = 0, w = 0; for (const c of p) { const k = c[3] * (0.25 + Math.min(1.5, Math.hypot(c[1], c[2]) / 25)); s += k * Math.min(...q.map(e => dc(c, e))); w += k; } return s / w; }; return 0.5 * v(reg, vista) + 0.5 * v(vista, reg); }
  function busto(corpo) {
    const p = {}; for (const k of corpo.keypoints) if (k.score >= 0.25) p[k.part] = k.position; const a = p.leftShoulder, b = p.rightShoulder; if (!a || !b) return null;
    const an = [p.leftHip, p.rightHip].filter(Boolean), sx = (a[0] + b[0]) / 2, sy = (a[1] + b[1]) / 2, lg = dist(a, b), h = an.length ? Math.max(lg * 0.8, an.reduce((s, v) => s + v[1], 0) / an.length - sy) : lg * 1.2, w = Math.max(lg * 0.55, h * 0.24);
    const x0 = Math.max(0, sx - w / 2), y0 = Math.max(0, sy + h * 0.18), x1 = Math.min(256, sx + w / 2), y1 = Math.min(256, sy + h * 0.72); return x1 - x0 > 3 && y1 - y0 > 3 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }
  function maglia() { const w = video.videoWidth, h = video.videoHeight; if (!w) return null; const s = Math.min(w, h) * 0.42; return firma(video, (w - s) / 2, (h - s) / 2, s, s); }
  let conMaglia = false;
  async function guarda() {
    const w = video.videoWidth, h = video.videoHeight; if (!w || !umano) return;
    const s = Math.min(w, h) * scala; x.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 256, 256);
    const r = await umano.detect(q); if (r.error) { ultimoErrore = r.error; return; }
    const z = giudica(r.body && r.body[0]);
    // alterna vista intera e ingrandita, così prende anche chi è lontano; se ha trovato qualcuno resta su quella vista
    if (z === null) scala = scala === 1 ? 0.45 : 1;
    if (z === 'corpo' || z === 'testa') { const b = conMaglia && busto(r.body[0]); aggancio = { zona: z, t: performance.now(), firma: b ? firma(q, ...b) : null }; }
  }
  let durata = 420; // quanto vale un aggancio: di più sui telefoni lenti
  async function ciclo() { let p = performance.now(); while (attivo) { try { await guarda(); } catch (e) { ultimoErrore = String(e); } await new Promise(r => setTimeout(r, 70)); const o = performance.now(); durata = Math.max(420, Math.min(1500, (o - p) * 1.7)); p = o; } }
  return { maglia, firma, differenza, busto, set conMaglia(v) { conMaglia = v; }, bersaglio: () => performance.now() - aggancio.t < durata ? aggancio : null, apri, chiudi, prepara, giudica, parti() { if (!attivo) { attivo = true; ciclo(); } }, ferma() { attivo = false; }, zona: () => performance.now() - aggancio.t < durata ? aggancio.zona : null, get errore() { return ultimoErrore; } };
})();
