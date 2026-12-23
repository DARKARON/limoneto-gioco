// Scena 3D trasparente sopra la fotocamera: frutti, lanciatore, schizzi, orientamento del telefono.
const Mondo = (() => {
  const T = THREE, tela = document.getElementById('scena');
  const COL = { limone: 0xffd61f, arancia: 0xff7d12 }, CSS = { limone: '#ffdc2e', arancia: '#ff8a1f' };
  const POLPA = { limone: '#fff3a0', arancia: '#ffbe5c' };
  const r = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
  r.outputEncoding = T.sRGBEncoding; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.05, 60);
  scena.add(cam, new T.HemisphereLight(0xffffff, 0x9aa888, 1.05));
  const sole = new T.DirectionalLight(0xfff3d6, 1.1); sole.position.set(2, 5, 3); scena.add(sole);
  function misura() { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', misura); misura();

  // --- frutti ---
  const buccia = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#888'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? 'rgba(40,40,40,.5)' : 'rgba(210,210,210,.4)'; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.6, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); return t;
  })();
  const pLim = []; for (let i = 0; i <= 30; i++) { const a = i / 30, y = -1.28 + 2.56 * a, n = Math.pow(Math.max(0, 1 - (y / 1.08) ** 2), 0.55) * 0.9, u = Math.abs(y) > 0.8 ? 0.24 * Math.sqrt(Math.max(0, 1 - (Math.abs(y) / 1.28) ** 6)) : 0; pLim.push(new T.Vector2(Math.max(n, u, i === 0 || i === 30 ? 0 : 0.02), y)); }
  const G = { limone: new T.LatheGeometry(pLim, 28), arancia: new T.SphereGeometry(1, 28, 20) };
  G.arancia.scale(1, 0.95, 1);
  const M = {}; for (const k in COL) M[k] = new T.MeshStandardMaterial({ color: new T.Color(COL[k]).convertSRGBToLinear(), roughness: 0.42, bumpMap: buccia, bumpScale: 0.008 });
  const mat = (c, o = 0.6) => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: o });
  const mBianco = mat(0xffffff, 0.3), mNero = mat(0x1c1410, 0.3), mFoglia = mat(0x3f9a35), mLegno = mat(0xb9824a, 0.8), mVerde = mat(0x0b6b2f, 0.4), mGiallo = mat(0xffdc2e, 0.4), mPicciolo = mat(0x6d5a2c);
  mFoglia.side = T.DoubleSide;
  const maglia = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const gFoglia = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.45, 0.35, 1, 0); s.quadraticCurveTo(0.45, -0.35, 0, 0); return new T.ShapeGeometry(s, 8); })();
  function frutto(tipo, raggio) { const o = new T.Mesh(G[tipo], M[tipo]); o.scale.setScalar(raggio); return o; }
  const gSf = new T.SphereGeometry(1, 16, 12);
  function sfera(m, s, x, y, z, sy = 1) { const o = maglia(gSf, m, x, y, z); o.scale.set(s, s * sy, s); return o; }
  function personaggio(tipo, raggio) {
    const g = new T.Group(), c = new T.Mesh(G[tipo], M[tipo]); g.add(c);
    const top = tipo === 'limone' ? 1.22 : 0.92;
    const f = maglia(gFoglia, mFoglia, 0, top + 0.05, 0); f.rotation.set(-0.5, 0.2, 0.35); f.scale.setScalar(0.85);
    g.add(maglia(new T.CylinderGeometry(0.05, 0.07, 0.22, 8), mPicciolo, 0, top + 0.05, 0), f);
    for (const s of [-1, 1]) {
      g.add(sfera(mBianco, 0.23, s * 0.31, 0.2, 0.78, 1.15), sfera(mNero, 0.115, s * 0.27, 0.17, 0.96, 1.1), sfera(mBianco, 0.035, s * 0.27 + 0.04, 0.23, 1.06));
      const b = maglia(new T.BoxGeometry(0.42, 0.11, 0.1), mNero, s * 0.32, 0.49, 0.89); b.rotation.z = s * 0.42; g.add(b); g['ciglio' + s] = b;
      const br = new T.Group(); br.position.set(s * 0.88, -0.1, 0.15); br.rotation.z = s * 0.7;
      br.add(maglia(new T.CylinderGeometry(0.07, 0.07, 0.6, 8), M[tipo], 0, -0.25, 0), sfera(mBianco, 0.17, 0, -0.6, 0)); g.add(br); g['braccio' + s] = br;
    }
    const bocca = maglia(new T.TorusGeometry(0.27, 0.05, 8, 18, Math.PI), mNero, 0, -0.42, 0.88); bocca.rotation.x = 0.3; g.add(bocca); g.bocca = bocca;
    g.scale.setScalar(raggio); return g;
  }
  function spremuta() {
    const g = new T.Group(), v = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 });
    g.add(maglia(new T.CylinderGeometry(0.19, 0.15, 0.42, 20), mat(0xffa51f, 0.3), 0, -0.04, 0), maglia(new T.CylinderGeometry(0.22, 0.17, 0.54, 20), v));
    const c = maglia(new T.CylinderGeometry(0.025, 0.025, 0.6, 8), mat(0xe0281a), 0.06, 0.2, 0); c.rotation.z = -0.25; g.add(c);
    const f = frutto('limone', 0.12); f.position.set(-0.2, 0.27, 0); g.add(f); return g;
  }

  // --- lanciatore in mano ---
  const arma = new T.Group(), colpiVis = []; let rinculo = 0;
  {
    const canna = maglia(new T.CylinderGeometry(0.052, 0.06, 0.46, 20), mVerde, 0, 0, -0.1); canna.rotation.x = Math.PI / 2;
    const an = maglia(new T.TorusGeometry(0.056, 0.014, 10, 24), mGiallo, 0, 0, -0.33), buco = maglia(new T.CircleGeometry(0.046, 20), mNero, 0, 0, 0.131), an2 = maglia(new T.TorusGeometry(0.06, 0.012, 10, 24), mGiallo, 0, 0, 0.1);
    const man = maglia(new T.BoxGeometry(0.045, 0.17, 0.06), mLegno, 0, -0.12, 0.06); man.rotation.x = -0.3;
    arma.add(canna, an, an2, buco, man);
    for (const [w, h, d, x, y, z] of [[0.17, 0.05, 0.012, 0, 0.085, -0.08], [0.17, 0.05, 0.012, 0, 0.085, 0.09], [0.012, 0.05, 0.18, -0.085, 0.085, 0], [0.012, 0.05, 0.18, 0.085, 0.085, 0], [0.17, 0.012, 0.18, 0, 0.062, 0]]) arma.add(maglia(new T.BoxGeometry(w, h, d), mLegno, x, y, z));
    arma.scale.setScalar(0.72); arma.position.set(0.05, -0.31, -0.82); arma.rotation.set(0.12, 0.16, 0); arma.visible = false; cam.add(arma);
  }
  function caricaArma(tipo) {
    colpiVis.splice(0).forEach(o => arma.remove(o));
    for (let i = 0; i < 8; i++) { const f = frutto(tipo, 0.03); f.position.set(-0.052 + (i % 3) * 0.052, 0.1 + (i > 5 ? 0.035 : 0), -0.045 + (Math.floor(i / 3) % 2) * 0.085); f.rotation.set(1.4, i, 0); arma.add(f); colpiVis.push(f); }
  }
  const mostraColpi = (n) => colpiVis.forEach((o, i) => o.visible = i < n);

  // --- schizzi e proiettili ---
  function profilo(x, R, seme = Math.random) {
    const n = 22, p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = R * (i % 2 ? 0.5 + seme() * 0.2 : 0.72 + seme() * 0.45); p.push([Math.cos(a) * q, Math.sin(a) * q]); }
    x.beginPath(); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? x.quadraticCurveTo(a[0], a[1], mx, my) : x.moveTo(mx, my); } const b = p[0], c = p[1]; x.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); x.closePath();
  }
  function disegnaMacchia(x, R, tipo) {
    x.save(); x.fillStyle = CSS[tipo]; profilo(x, R); x.fill();
    for (let i = 0; i < 9; i++) { const a = Math.random() * 7, d = R * (0.95 + Math.random() * 0.5); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.03 + Math.random() * 0.07), 0, 7); x.fill(); }
    x.fillStyle = POLPA[tipo]; x.globalAlpha = 0.75; const g = Math.random() * 6;
    for (let i = 0; i < 8; i++) { x.save(); x.rotate(g + i * Math.PI / 4); x.beginPath(); x.moveTo(R * 0.06, 0); x.quadraticCurveTo(R * 0.32, -R * 0.17, R * 0.42, 0); x.quadraticCurveTo(R * 0.32, R * 0.17, R * 0.06, 0); x.fill(); x.restore(); }
    x.restore();
  }
  const texM = {}; for (const k in COL) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); disegnaMacchia(x, 82, k); texM[k] = new T.CanvasTexture(c); texM[k].encoding = T.sRGBEncoding; }
  const vivi = []; // {o, passo(dt)->bool}
  function schizzo(pos, tipo, s = 0.6) {
    const m = new T.SpriteMaterial({ map: texM[tipo], transparent: true, depthTest: false }), sp = new T.Sprite(m); sp.position.copy(pos); scena.add(sp); let t = 0;
    vivi.push({ o: sp, passo(dt) { t += dt; sp.scale.setScalar(s * Math.min(1, 0.4 + t * 8)); sp.position.y -= dt * 0.12; m.opacity = Math.min(1, (1.3 - t) * 2); if (t > 1.3) { m.dispose(); return false; } return true; } });
    for (let i = 0; i < 8; i++) { const g = sfera(M[tipo], 0.02 + Math.random() * 0.03, pos.x, pos.y, pos.z), v = new T.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(4); scena.add(g); let q = 0; vivi.push({ o: g, passo(dt) { q += dt; v.y -= 7 * dt; g.position.addScaledVector(v, dt); return q < 0.8; } }); }
  }
  // volo di un frutto da a a b; b può essere una funzione che restituisce la posizione aggiornata
  function vola(tipo, a, b, dur, arco, raggio, arrivo) {
    const o = frutto(tipo, raggio), p = a.clone(); o.position.copy(p); scena.add(o); let t = 0; const v = new T.Vector3();
    const e = { o, tipo, morto: false, passo(dt) { if (e.morto) return false; t += dt / dur; const k = Math.min(1, t); v.copy(typeof b === 'function' ? b() : b); o.position.lerpVectors(p, v, k); o.position.y += Math.sin(k * Math.PI) * arco; o.rotation.x += dt * 14; o.rotation.z += dt * 6; if (t >= 1) { e.morto = true; arrivo && arrivo(v); return false; } return true; } };
    vivi.push(e); return e;
  }
  // ritratti dei personaggi per l'interfaccia, disegnati una volta con gli stessi modelli
  function ritratto(tipo, felice) {
    const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, 0.1, 20), p = personaggio(tipo, 1), l = new T.DirectionalLight(0xfff3d6, 1.1); l.position.set(2, 5, 3); p.braccio1.visible = p['braccio-1'].visible = false; p.rotation.y = 0.18; if (felice) { p.bocca.rotation.set(-0.3, 0, Math.PI); p.bocca.position.y = -0.2; p.bocca.scale.setScalar(1.25); for (const k of [-1, 1]) { p['ciglio' + k].rotation.z = -k * 0.25; p['ciglio' + k].position.y = 0.58; } }
    s.add(p, new T.HemisphereLight(0xffffff, 0x9aa888, 1.05), l); c.position.set(0, 0.12, 5.6); const pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(320, 320, false); r.render(s, c); const u = tela.toDataURL('image/png'); r.setPixelRatio(pr); misura(); return u;
  }
  const bocca = () => cam.localToWorld(new T.Vector3(0.05, -0.27, -1.0));
  const avanti = (d = 1) => new T.Vector3(0, 0, -d).applyQuaternion(cam.quaternion);
  function tira(tipo, dest, arrivo) { rinculo = 1; vola(tipo, bocca(), dest, Math.max(0.16, dest.length() * 0.05), 0.12, 0.09, arrivo); }

  // --- orientamento: giroscopio oppure trascinamento ---
  const q0 = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qd = new T.Quaternion(), qz = new T.Quaternion(), eu = new T.Euler(), zz = new T.Vector3(0, 0, 1);
  let giro = false, tr = { yaw: 0, pitch: 0 }, libero = false, primo = true;
  addEventListener('deviceorientation', (e) => {
    if (e.beta == null || e.gamma == null) return;
    const k = Math.PI / 180, so = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * k;
    eu.set(e.beta * k, (e.alpha || 0) * k, -e.gamma * k, 'YXZ'); qd.setFromEuler(eu).multiply(q0).multiply(qz.setFromAxisAngle(zz, -so)); giro = true;
  });
  async function chiediMoto() { try { const D = window.DeviceOrientationEvent; if (D && D.requestPermission) return (await D.requestPermission()) === 'granted'; } catch (e) { return false; } return true; }
  let dito = null;
  tela.addEventListener('pointerdown', e => { dito = [e.clientX, e.clientY]; });
  addEventListener('pointermove', e => { if (!dito || giro) return; tr.yaw += (e.clientX - dito[0]) * 0.005; tr.pitch = Math.max(-1.2, Math.min(1.2, tr.pitch + (e.clientY - dito[1]) * 0.005)); dito = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => dito = null); addEventListener('pointercancel', () => dito = null);
  function orienta() {
    if (!libero) { cam.quaternion.identity(); return; }
    if (giro) { primo ? cam.quaternion.copy(qd) : cam.quaternion.slerp(qd, 0.6); primo = false; }
    else cam.quaternion.setFromEuler(eu.set(tr.pitch, tr.yaw, 0, 'YXZ'));
  }
  const yaw = () => { const f = avanti(); return Math.atan2(-f.x, -f.z); };
  const dir = (y, p, d) => new T.Vector3(-Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, -Math.cos(y) * Math.cos(p) * d);

  // --- macchie sullo schermo ---
  const tm = document.getElementById('macchie'), xm = tm.getContext('2d'), mac = []; let pulita = true;
  function sporca(tipo) {
    const c = document.createElement('canvas'), R = Math.min(innerWidth, innerHeight) * (0.2 + Math.random() * 0.12); c.width = c.height = R * 3.2; const x = c.getContext('2d'); x.translate(R * 1.6, R * 1.6); disegnaMacchia(x, R, tipo);
    mac.push({ c, x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * (0.22 + Math.random() * 0.45), t: 0, tipo, col: [0, 1, 2].map(() => [(Math.random() - 0.5) * R * 1.1, 0.4 + Math.random(), R * 0.05 + Math.random() * R * 0.05]) }); if (mac.length > 5) mac.shift();
  }
  function passoMacchie(dt) {
    if (!mac.length) { if (!pulita) { xm.clearRect(0, 0, tm.width, tm.height); pulita = true; } return; }
    if (tm.width !== innerWidth || tm.height !== innerHeight) { tm.width = innerWidth; tm.height = innerHeight; }
    xm.clearRect(0, 0, tm.width, tm.height); pulita = false;
    for (let i = mac.length - 1; i >= 0; i--) { const m = mac[i]; m.t += dt; if (m.t > 3) { mac.splice(i, 1); continue; }
      xm.globalAlpha = Math.min(0.94, (3 - m.t) * 0.9); xm.fillStyle = CSS[m.tipo]; for (const [dx, v, w] of m.col) { const l = m.t * v * 90; xm.beginPath(); xm.moveTo(m.x + dx - w, m.y); xm.lineTo(m.x + dx - w, m.y + 40 + l); xm.arc(m.x + dx, m.y + 40 + l, w, Math.PI, 0, true); xm.lineTo(m.x + dx + w, m.y); xm.fill(); }
      const s = Math.min(1, 0.6 + m.t * 6), d = m.c.width * s; xm.drawImage(m.c, m.x - d / 2, m.y - d / 2, d, d); }
    xm.globalAlpha = 1;
  }

  function passo(dt) {
    orienta(); cam.updateMatrixWorld();
    for (let i = vivi.length - 1; i >= 0; i--) if (!vivi[i].passo(dt)) { scena.remove(vivi[i].o); vivi.splice(i, 1); }
    rinculo = Math.max(0, rinculo - dt * 6); arma.position.z = -0.82 + rinculo * 0.07; arma.rotation.x = 0.12 + rinculo * 0.18;
    passoMacchie(dt); r.render(scena, cam);
  }
  function pulisci() { vivi.splice(0).forEach(v => scena.remove(v.o)); mac.length = 0; }
  return { ritratto, T, scena, cam, arma, CSS, personaggio, spremuta, frutto, caricaArma, mostraColpi, schizzo, vola, tira, avanti, yaw, dir, sporca, passo, pulisci, chiediMoto,
    set libero(v) { libero = v; primo = true; }, get giro() { return giro; }, guarda(y, p) { tr.yaw = y; tr.pitch = p; } };
})();
