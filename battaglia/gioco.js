// Regole e schermate della Battaglia di agrumi.
(() => {
  const $ = (i) => document.getElementById(i), W = Mondo, V3 = W.T.Vector3;
  const COLPI = 8, CADENZA = 330, RICARICA = 1400, DANNO = { corpo: 12, testa: 25 }, VITTORIE = 2;
  const altro = (f) => f === 'limone' ? 'arancia' : 'limone', NOME = { limone: 'Limoni', arancia: 'Arance' };
  let modo = 'menu', scelta = 'solo', mio = 'limone', ospite = false, attivo = false, vita = 100, vitaLui = 100, colpi = COLPI, ricaricando = 0, ultimoTiro = 0;
  let round = 0, punti = [0, 0], tirati = 0, presi = 0, teste = 0, timer = [], veglia = null, premuto = false, riprova = null;
  const dopo = (ms, f) => { const t = setTimeout(f, ms); timer.push(t); return t; }, scorda = () => { timer.splice(0).forEach(clearTimeout); };

  function mostra(id) { document.querySelectorAll('.schermo').forEach(s => s.classList.toggle('su', s.id === id)); $('hud').classList.toggle('su', !id || id === 'fine'); }
  let tAvv; function avviso(t, ms = 1400) { $('avviso').textContent = t; $('avviso').classList.add('su'); clearTimeout(tAvv); tAvv = setTimeout(() => $('avviso').classList.remove('su'), ms); }
  function problema(t, p, f) { ferma(); $('probT').textContent = t; $('probP').textContent = p; riprova = f; $('probB').style.display = f ? '' : 'none'; mostra('problema'); }
  async function sveglio() { try { veglia = await navigator.wakeLock.request('screen'); } catch (e) {} }

  // --- menu animato ---
  const eroi = new W.T.Group(); { const l = W.personaggio('limone', 0.62), a = W.personaggio('arancia', 0.66); l.position.set(-0.72, 0, 0); a.position.set(0.78, -0.05, 0); l.rotation.y = 0.45; a.rotation.y = -0.45; eroi.add(l, a); eroi.position.set(0, 0.32, -5); W.scena.add(eroi); eroi.l = l; eroi.a = a; }
  let tMenu = 0, turno = 0;
  function passoMenu(dt) {
    tMenu += dt; const e = Math.min(1, W.cam.aspect * 1.55); eroi.scale.setScalar(e);
    eroi.l.position.y = Math.abs(Math.sin(tMenu * 3)) * 0.22; eroi.a.position.y = Math.abs(Math.sin(tMenu * 3 + 1.4)) * 0.22 - 0.05;
    if (tMenu > 1.1) { if (tMenu - turno > 1.1) { turno = tMenu; const da = Math.floor(tMenu / 1.1) % 2 ? eroi.l : eroi.a, verso = da === eroi.l ? eroi.a : eroi.l, tipo = da === eroi.l ? 'limone' : 'arancia'; const p = new V3(), q = new V3(); da.getWorldPosition(p); verso.getWorldPosition(q); p.z += 0.7; q.z += 0.7; W.vola(tipo, p, q, 0.55, 0.75, 0.13, (v) => W.schizzo(v, tipo, 0.65)); } }
  }

  // --- avvio: permessi, fotocamera, riconoscimento ---
  async function prepara(persone) {
    Suoni.sblocca(); const moto = W.chiediMoto(); mostra('prep'); $('prepT').textContent = 'Preparo la battaglia'; $('prepP').textContent = 'Se il telefono chiede fotocamera e movimento, tocca Consenti.'; $('prepB').style.width = '5%';
    await moto; sveglio();
    try { await Occhio.apri(); } catch (e) {
      if (persone) { const n = e.name === 'NonSupportata'; throw { titolo: 'Mi serve la fotocamera', testo: n ? 'Questo browser non la lascia usare. Apri il link con Safari su iPhone o con Chrome su Android.' : 'Senza fotocamera non posso vedere l\'avversario. Consentila nelle impostazioni del sito e riprova.' }; }
    }
    if (persone) { $('prepP').textContent = 'Insegno al telefono a riconoscere l\'avversario. La prima volta ci mette un po\'.'; try { await Occhio.prepara(k => $('prepB').style.width = k * 100 + '%'); } catch (e) { console.warn(e); throw { titolo: 'Non riesco a partire', testo: 'Il riconoscimento non si è caricato. Controlla la connessione e riprova.' }; } }
  }
  function ferma() { scorda(); attivo = false; modo = 'fermo'; premuto = false; $('conto').textContent = ''; $('avviso').classList.remove('su'); $('dolore').style.opacity = 0; Occhio.ferma(); Rete.chiudi(); W.pulisci(); via(nemici); via(bicchieri); palle.length = 0; W.arma.visible = false; $('sx').classList.remove('su'); $('dx').classList.remove('su'); }
  function menu() { ferma(); Occhio.chiudi(); try { veglia && veglia.release(); } catch (e) {} veglia = null; modo = 'menu'; tMenu = turno = 0; eroi.visible = true; W.libero = false; if (location.search) history.replaceState(null, '', location.pathname); mostra('menu'); }
  function campo() { eroi.visible = false; W.pulisci(); W.libero = true; W.caricaArma(mio); W.arma.visible = true; document.body.style.setProperty('--mio', W.CSS[mio]); $('vitaIo').style.setProperty('--c', W.CSS[mio]); $('vitaLui').style.setProperty('--c', W.CSS[altro(mio)]); $('nomeIo').textContent = 'Tu, ' + NOME[mio].toLowerCase(); tirati = presi = teste = 0; mostra(null); }
  function hud() { $('vitaIo').style.width = vita + '%'; $('vitaLui').style.width = vitaLui + '%'; $('colpi').textContent = colpi; W.mostraColpi(colpi); }
  function pieno() { vita = 100; colpi = COLPI; ricaricando = 0; hud(); }
  function conta(f) { let n = 3; const giu = () => { if (n) { $('conto').textContent = n--; Suoni.conto(); dopo(800, giu); } else { $('conto').textContent = 'Via!'; $('conto').style.fontSize = '90px'; Suoni.conto(true); dopo(600, () => { $('conto').textContent = ''; $('conto').style.fontSize = ''; }); f(); } }; giu(); }

  // --- tiro ---
  function ricarica() { if (!attivo || ricaricando || colpi === COLPI) return; ricaricando = performance.now() + RICARICA; Suoni.ricarica(); avviso('Ricarico', RICARICA - 200); }
  function nelMirino(pos, raggio) { const v = pos.clone(), d = v.length(); return v.normalize().angleTo(W.avanti()) < Math.atan(raggio / d) + 0.035; }
  function tira() {
    const ora = performance.now(); if (!attivo || ricaricando || ora - ultimoTiro < CADENZA) return; if (!colpi) return ricarica();
    ultimoTiro = ora; colpi--; tirati++; Suoni.tiro(); hud(); if (!colpi) dopo(250, ricarica);
    const b = bicchieri.find(b => nelMirino(b.o.position, 0.3)); if (b) { togli(bicchieri, b); presi++; W.tira(mio, b.o.position.clone(), p => { W.schizzo(p, 'arancia', 0.7); }); cura(); return; }
    if (modo === 'duello') {
      const z = Occhio.zona(), d = W.avanti(z ? 3.2 : 9); if (!z) d.y -= 1.2;
      if (z) { presi++; if (z === 'testa') teste++; Rete.manda({ t: 'preso', z, r: round }); segno(); }
      else Rete.manda({ t: 'mancato' });
      W.tira(mio, d, p => { if (z) { W.schizzo(p, mio, z === 'testa' ? 1.1 : 0.85); Suoni.ciac(); } });
    } else {
      const palla = palle.find(p => !p.morto && nelMirino(p.o.position, 0.28));
      if (palla) { palla.morto = true; presi++; punteggio += 5; segno(); const p = palla.o.position.clone(); W.tira(mio, p, () => { W.schizzo(p, palla.tipo, 0.6); Suoni.ciac(); }); centro(); return; }
      const n = nemici.filter(n => !n.ko && nelMirino(n.o.position, n.r)).sort((a, b) => a.o.position.length() - b.o.position.length())[0];
      if (n) { presi++; segno(); n.vita--; if (n.vita <= 0) n.ko = true; W.tira(mio, n.o.position.clone(), p => { W.schizzo(p, mio, n.r * 2.6); Suoni.ciac(); n.botta = 1; if (n.ko) { togli(nemici, n); W.schizzo(n.o.position, altro(mio), n.r * 3.4); punteggio += n.grosso ? 30 : 10; centro(); if (!nemici.length && !daNascere) dopo(700, ondata1); } }); }
      else { const d = W.avanti(9); d.y -= 1.2; W.tira(mio, d); }
    }
  }
  let tSegno; function segno() { $('mirino').classList.add('colto'); clearTimeout(tSegno); tSegno = setTimeout(() => $('mirino').classList.remove('colto'), 130); }
  function subisci(n, tipo) { if (!attivo) return; vita = Math.max(0, vita - n); W.sporca(tipo); Suoni.colpito(); $('dolore').style.transition = 'none'; $('dolore').style.opacity = 0.85; requestAnimationFrame(() => requestAnimationFrame(() => { $('dolore').style.transition = ''; $('dolore').style.opacity = vita < 26 ? 0.3 : 0; })); hud(); }
  function cura() { vita = Math.min(100, vita + 25); $('dolore').style.opacity = 0; Suoni.vita(); avviso('Spremuta! Vita +25'); hud(); if (modo === 'duello') Rete.manda({ t: 'vita', v: vita }); }

  // --- oggetti in giro ---
  const nemici = [], bicchieri = [], palle = []; let daNascere = 0, punteggio = 0, ond = 0, prossimoB = 0;
  const togli = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); W.scena.remove(o.o); }, via = (l) => { while (l.length) togli(l, l[0]); };
  function nasceBicchiere() { const o = W.spremuta(); let y = W.yaw() + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.2); if (modo === 'solo') y = dentro(y); o.position.copy(W.dir(y, 0.05, 2.8)); W.scena.add(o); bicchieri.push({ o, t: 9, y0: o.position.y }); avviso('Spremuta in arrivo: colpiscila!'); }
  function passoBicchieri(dt, t) { if (attivo && t > prossimoB) { prossimoB = t + 22 + Math.random() * 8; if (vita < 100) nasceBicchiere(); } for (const b of [...bicchieri]) { b.t -= dt; b.o.position.y = b.y0 + Math.sin(t * 2.4) * 0.12; b.o.rotation.y += dt * 1.5; if (b.t < 0) togli(bicchieri, b); } }

  // --- da solo ---
  // da solo tutto arriva nei 180 gradi davanti a dove guardavi al "Via!"
  let fronte = 0; const MEZZO = Math.PI / 2 - 0.12, dentro = (y) => { const d = Math.atan2(Math.sin(y - fronte), Math.cos(y - fronte)); return fronte + Math.max(-MEZZO, Math.min(MEZZO, d)); };
  const centro = () => { $('centro').textContent = modo === 'duello' ? punti[ospite ? 1 : 0] + ' : ' + punti[ospite ? 0 : 1] : punteggio; const s = document.createElement('small'); s.textContent = modo === 'duello' ? 'round ' + round : 'ondata ' + ond; $('centro').appendChild(s); };
  function nasci(i) {
    const grosso = ond > 2 && i % 4 === 3, r = grosso ? 0.55 : 0.36, o = W.personaggio(altro(mio), r), ampio = Math.min(MEZZO, 0.55 + ond * 0.3);
    const n = { o, r, grosso, vita: grosso ? 3 : 1, y: fronte + (Math.random() * 2 - 1) * ampio, p: -0.12 + Math.random() * 0.35, d: 4.2 + Math.random() * 1.8, f: Math.random() * 6, v: (Math.random() < 0.5 ? -1 : 1) * (0.08 + ond * 0.03), carica: 1.8 + Math.random() * 2.6, botta: 0, nato: 0 };
    o.position.copy(W.dir(n.y, n.p, n.d)); W.scena.add(o); nemici.push(n);
  }
  function ondata1() { if (modo !== 'solo' || !attivo) return; ond++; centro(); avviso('Ondata ' + ond); const q = Math.min(9, 2 + ond); daNascere = q; for (let i = 0; i < q; i++) dopo(500 + i * Math.max(350, 1300 - ond * 100), () => { daNascere--; nasci(i); }); }
  function passoNemici(dt, t) {
    let s = false, d = false; const inv = W.cam.quaternion.clone().invert(), hf = Math.atan(Math.tan(Math.PI / 6) * W.cam.aspect);
    const lato = (p) => { const v = p.clone().applyQuaternion(inv), a = Math.atan2(v.x, -v.z); if (a < -hf) s = true; else if (a > hf) d = true; };
    for (const n of nemici) {
      n.nato = Math.min(1, n.nato + dt * 3); n.y += n.v * Math.sin(t * 0.7 + n.f) * dt * 3; { const y = dentro(n.y); if (Math.abs(y - n.y) > 1e-6) { n.y = y; n.v = -n.v; } } n.d = Math.max(2.4, n.d - dt * 0.09); n.botta = Math.max(0, n.botta - dt * 4);
      n.o.position.copy(W.dir(n.y, n.p + Math.sin(t * 1.8 + n.f) * 0.06, n.d)); n.o.lookAt(0, n.o.position.y * 0.3, 0); n.o.rotation.z = Math.sin(t * 3 + n.f) * 0.12; n.o.scale.setScalar(n.r * n.nato * (1 + n.botta * 0.25));
      n.carica -= dt; if (n.o['braccio1']) n.o['braccio1'].rotation.z = n.carica < 0.5 ? 2.6 : 0.7;
      if (attivo && !n.ko && n.carica < 0) { n.carica = Math.max(1.5, 4.2 - ond * 0.25) + Math.random() * 1.6; Suoni.fischio(); const p = W.vola(altro(mio), n.o.position, () => W.cam.localToWorld(new V3(0, -0.05, -0.3)), 1.7, 0.45, 0.13, () => { subisci(n.grosso ? 15 : 10, altro(mio)); if (!vita) fineSolo(); }); palle.push(p); }
      lato(n.o.position);
    }
    for (let i = palle.length - 1; i >= 0; i--) if (palle[i].morto) palle.splice(i, 1);
    for (const b of bicchieri) lato(b.o.position);
    $('sx').classList.toggle('su', attivo && s); $('dx').classList.toggle('su', attivo && d);
  }
  async function solo() {
    try { await prepara(false); } catch (e) {}
    modo = 'solo'; punteggio = ond = daNascere = 0; vitaLui = 0; campo(); $('nomeLui').parentNode.style.visibility = 'hidden'; pieno(); centro();
    dopo(700, () => { if (!W.giro) avviso('Trascina il dito per girarti', 2500); conta(() => { attivo = true; fronte = W.yaw(); prossimoB = performance.now() / 1000 + 18; ondata1(); }); });
  }
  function fineSolo() {
    if (!attivo) return; attivo = false; scorda(); Suoni.perso(); let rec = 0; try { rec = +localStorage.getItem('battaglia-record') || 0; if (punteggio > rec) localStorage.setItem('battaglia-record', punteggio); } catch (e) {}
    $('fineT').textContent = 'Spremuto!'; $('fineP').textContent = punteggio > rec ? 'Hai fatto il tuo nuovo record.' : 'Il tuo record è ' + rec + '.';
    dati(punteggio, 'punti', ond, ond === 1 ? 'ondata' : 'ondate', prec(), 'precisione'); $('bAncora').textContent = 'Gioca ancora'; dopo(700, () => mostra('fine'));
  }
  const prec = () => tirati ? Math.round(presi / tirati * 100) + '%' : '0%';
  function dati(a, b, c, d, e, f) { [a, c, e].forEach((v, i) => $('d' + (i + 1)).textContent = v); [b, d, f].forEach((v, i) => $('e' + (i + 1)).textContent = v); }

  // --- duello: chi crea la sfida fa da arbitro ---
  let prontoLui = false, prontoIo = false;
  async function creaSfida() {
    try { await prepara(true); ospite = false; Rete.senti = ricevi; const c = await Rete.crea(() => { Rete.manda({ t: 'ciao', f: mio }); });
      const url = location.origin + location.pathname + '?sfida=' + c; $('codice').textContent = c; if (!window.qrcode) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'libs/qrcode.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
      const q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('bManda').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Battaglia di agrumi', text: 'Ti sfido a limoni e arance!', url }); else { await navigator.clipboard.writeText(url); $('bManda').textContent = 'Link copiato'; setTimeout(() => $('bManda').textContent = 'Manda il link', 1800); } } catch (e) {} };
      modo = 'attesa'; mostra('attesa');
    } catch (e) { guaio(e, creaSfida); }
  }
  async function entraSfida(c) {
    try { await prepara(true); ospite = true; Rete.senti = ricevi; $('prepT').textContent = 'Cerco l\'avversario'; $('prepP').textContent = 'Codice ' + c; modo = 'attesa'; await Rete.entra(c, () => {}); } catch (e) { guaio(e, () => entraSfida(c)); }
  }
  function guaio(e, f) {
    if (e && e.titolo) return problema(e.titolo, e.testo, f);
    if (e && e.type === 'peer-unavailable') return problema('Sfida non trovata', 'Controlla il codice e che l\'altro telefono abbia ancora aperta la schermata con il QR.', f);
    problema('Non riesco a collegarvi', 'Mettete i due telefoni sulla stessa wifi e riprovate.', f);
  }
  function ricevi(m) {
    if (m.t === 'persa') { if (modo === 'duello' || modo === 'attesa') problema('Collegamento perso', 'L\'altro telefono è uscito o ha perso la rete. Create una nuova sfida.', null); return; }
    if (m.t === 'pieno') return problema('Sfida già piena', 'Stanno già giocando in due.', null);
    if (m.t === 'ciao' && ospite) { mio = m.f === 'arancia' ? 'limone' : 'arancia'; Rete.manda({ t: 'eccomi' }); iniziaDuello(); }
    if (m.t === 'eccomi' && !ospite) { iniziaDuello(); nuovoRound(1); }
    if (m.t === 'round' && ospite) avviaRound(m.r | 0, m.p);
    if (modo !== 'duello') return;
    if (m.t === 'preso' && attivo && m.r === round) { subisci(DANNO[m.z] || 12, altro(mio)); Rete.manda({ t: 'vita', v: vita }); if (!vita) { attivo = false; ospite ? Rete.manda({ t: 'ko', r: round }) : chiudiRound(1); } }
    if (m.t === 'mancato' && attivo) Suoni.fischio();
    if (m.t === 'vita') { vitaLui = Math.max(0, Math.min(100, +m.v || 0)); hud(); }
    if (m.t === 'ko' && !ospite && m.r === round && attivo) chiudiRound(0);
    if (m.t === 'fine' && ospite) esito(m.v | 0, m.p);
    if (m.t === 'ancora') { prontoLui = true; if (prontoIo) rivincita(); else $('fineP').textContent = 'L\'avversario vuole la rivincita!'; }
  }
  function iniziaDuello() { modo = 'duello'; punti = [0, 0]; round = 0; prontoIo = prontoLui = false; $('nomeLui').parentNode.style.visibility = ''; $('nomeLui').textContent = 'Avversario'; campo(); vitaLui = 100; pieno(); centro(); Occhio.parti(); }
  function nuovoRound(r) { Rete.manda({ t: 'round', r, p: punti }); avviaRound(r, punti); }
  function avviaRound(r, p) { scorda(); round = r; punti = [p[0] | 0, p[1] | 0]; vitaLui = 100; via(bicchieri); $('dolore').style.opacity = 0; pieno(); centro(); avviso('Round ' + r + ': allontanatevi!', 2400); dopo(1500, () => conta(() => { attivo = true; prossimoB = performance.now() / 1000 + 20; })); }
  function chiudiRound(v) { punti[v]++; Rete.manda({ t: 'fine', v, p: punti }); esito(v, punti); }
  function esito(v, p) {
    attivo = false; punti = [p[0] | 0, p[1] | 0]; centro(); const vinto = (v === 1) === ospite; vinto ? Suoni.vinto() : Suoni.perso(); if (vinto) { vitaLui = 0; hud(); }
    if (Math.max(...punti) >= VITTORIE) { $('fineT').textContent = vinto ? 'Hai vinto!' : 'Spremuto!'; $('fineP').textContent = vinto ? NOME[mio] + ' campioni del giardino.' : 'Stavolta vincono ' + (mio === 'limone' ? 'le arance.' : 'i limoni.'); dati(punti[ospite ? 1 : 0] + ' : ' + punti[ospite ? 0 : 1], 'round', prec(), 'precisione', teste, 'in testa'); $('bAncora').textContent = 'Rivincita'; dopo(1200, () => mostra('fine')); }
    else { avviso(vinto ? 'Round tuo!' : 'Round suo', 2200); if (!ospite) dopo(2600, () => nuovoRound(round + 1)); }
  }
  function rivincita() { iniziaDuello(); if (!ospite) nuovoRound(1); }

  // --- comandi ---
  $('bSfida').onclick = () => { scelta = 'sfida'; $('sceltaNota').textContent = 'L\'avversario avrà gli altri.'; mostra('scelta'); };
  $('bSolo').onclick = () => { scelta = 'solo'; $('sceltaNota').textContent = 'I nemici saranno gli altri.'; mostra('scelta'); };
  $('bCome').onclick = () => mostra('come'); $('bCodice').onclick = () => mostra('unisciti');
  const entra = () => { const c = $('campo').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) { $('campo').blur(); entraSfida(c); } else $('campo').focus(); };
  $('bEntra').onclick = entra; $('campo').onkeydown = e => { if (e.key === 'Enter') entra(); };
  document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => mostra(b.dataset.vai));
  document.querySelectorAll('[data-frutto]').forEach(b => b.onclick = () => { mio = b.dataset.frutto; scelta === 'solo' ? solo() : creaSfida(); });
  for (const i of ['bAnnulla', 'probM', 'bMenu', 'esci']) $(i).onclick = menu;
  $('probB').onclick = () => riprova && riprova();
  $('bAncora').onclick = () => { if (modo === 'solo') { W.pulisci(); via(nemici); via(bicchieri); palle.length = 0; return solo(); } prontoIo = true; Rete.manda({ t: 'ancora' }); if (prontoLui) rivincita(); else { $('fineP').textContent = 'Aspetto l\'avversario…'; } };
  $('spara').addEventListener('pointerdown', e => { e.preventDefault(); premuto = true; Suoni.sblocca(); tira(); }); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => premuto = false);
  $('ricarica').addEventListener('pointerdown', e => { e.preventDefault(); ricarica(); });
  addEventListener('keydown', e => { if (e.code === 'Space' && attivo) { e.preventDefault(); tira(); } });
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if ($('hud').classList.contains('su')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && modo !== 'menu') sveglio(); });

  // --- ciclo ---
  let prima = performance.now();
  function ciclo(ora) {
    requestAnimationFrame(ciclo); const dt = Math.min(0.05, (ora - prima) / 1000); prima = ora; const t = ora / 1000;
    if (modo === 'menu') passoMenu(dt);
    else if (modo === 'solo' || modo === 'duello') {
      if (ricaricando && performance.now() > ricaricando) { ricaricando = 0; colpi = COLPI; hud(); }
      if (premuto && attivo && colpi) tira(); passoBicchieri(dt, t); passoNemici(dt, t);
      const m = $('mirino').classList; if (modo === 'duello') { const z = Occhio.zona(); m.toggle('ok', z === 'corpo'); m.toggle('testa', z === 'testa'); } else { m.remove('testa'); m.toggle('ok', nemici.some(n => !n.ko && nelMirino(n.o.position, n.r)) || bicchieri.some(b => nelMirino(b.o.position, 0.3))); }
    }
    W.passo(dt);
  }
  requestAnimationFrame(ciclo);
  if (location.hostname === 'localhost') window.__prova = { nemici, bicchieri, cura() { vita = 90; }, get s() { return { modo, attivo, vita, vitaLui, colpi, round, punti, punteggio, ond, mio, ospite, tirati, presi }; }, mira(o) { const p = o.position; W.guarda(Math.atan2(-p.x, -p.z), Math.atan2(p.y, Math.hypot(p.x, p.z))); }, tira };

  const link = new URLSearchParams(location.search).get('sfida');
  if (link && /^[A-Za-z]{4}$/.test(link)) { $('campo').value = link.toUpperCase(); mostra('unisciti'); }
})();
