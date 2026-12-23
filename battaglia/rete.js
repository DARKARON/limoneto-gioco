// Collegamento diretto fra i telefoni (WebRTC). Il servizio pubblico PeerJS serve solo a farli incontrare.
// Sfida: due telefoni. Squadre: tutti collegati al telefono di chi ha creato la partita.
const Rete = (() => {
  const PRE = 'limoneto-battaglia-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', locale = location.hostname === 'localhost';
  let peer, linee = [], molti = 0, senti = () => {}, batt, conta = 0;
  const opz = locale ? { host: 'localhost', port: 9000, path: '/' } : {};
  const nuovoCodice = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => LETTERE[n % LETTERE.length]).join('');
  const carica = () => window.Peer ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'libs/peerjs.min.js'; s.onload = ok; s.onerror = () => ko(new Error('rete')); document.head.appendChild(s); });
  function aggancia(c, aperto) {
    const l = { c, id: 'g' + (++conta), ultimo: Date.now() }; linee.push(l);
    c.on('data', d => { l.ultimo = Date.now(); if (d && typeof d === 'object' && d.t !== 'ping' && linee.includes(l)) senti(d, l.id); });
    c.on('close', () => persa(l)); c.on('error', () => persa(l));
    c.open ? aperto(l.id) : c.on('open', () => { l.ultimo = Date.now(); aperto(l.id); });
    clearInterval(batt); batt = setInterval(() => { for (const x of [...linee]) { invia(x, { t: 'ping' }); if (Date.now() - x.ultimo > (x.c.open ? 9000 : 20000)) persa(x); } }, 1500);
  }
  function persa(l) {
    const i = linee.indexOf(l); if (i < 0) return;
    if (molti) { linee.splice(i, 1); try { l.c.close(); } catch (e) {} senti({ t: 'uscito' }, l.id); } else { chiudi(); senti({ t: 'persa' }); }
  }
  function invia(l, m) { try { l.c.open && l.c.send(m); } catch (e) {} }
  const manda = (m) => linee.forEach(l => invia(l, m)), mandaA = (id, m) => { const l = linee.find(l => l.id === id); if (l) invia(l, m); };
  function chiudi() { clearInterval(batt); const p = peer; peer = null; linee = []; try { p && p.destroy(); } catch (e) {} }
  // massimo: quanti telefoni possono collegarsi a questo (1 = sfida)
  async function crea(aperto, massimo = 1) {
    chiudi(); molti = massimo > 1; await carica();
    return new Promise((ok, ko) => { const prova = (n) => {
      const cod = nuovoCodice(), p = peer = new Peer(PRE + cod, opz);
      p.on('open', () => ok(cod));
      p.on('connection', c => { if (linee.length >= massimo) { c.on('open', () => { c.send({ t: 'pieno' }); setTimeout(() => c.close(), 500); }); return; } aggancia(c, aperto); });
      p.on('disconnected', () => { if (p === peer && !p.destroyed) setTimeout(() => { try { p === peer && p.reconnect(); } catch (e) {} }, 800); });
      p.on('error', e => { if (e.type === 'unavailable-id' && n < 4) { p.destroy(); prova(n + 1); } else if (!linee.length) ko(e); });
    }; prova(0); });
  }
  async function entra(cod, aperto) {
    chiudi(); molti = 0; await carica();
    return new Promise((ok, ko) => {
      const p = peer = new Peer(opz), via = setTimeout(() => { if (p === peer) chiudi(); ko({ type: 'tempo' }); }, 20000);
      p.on('open', () => aggancia(p.connect(PRE + cod, { reliable: true, serialization: 'json' }), () => { clearTimeout(via); ok(); aperto(); }));
      p.on('error', e => { if (linee[0] && linee[0].c.open) return; clearTimeout(via); if (p === peer) chiudi(); ko(e); });
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { linee.forEach(l => l.ultimo = Date.now()); if (peer && peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) {} } });
  return { crea, entra, manda, mandaA, chiudi, set senti(f) { senti = f; } };
})();
