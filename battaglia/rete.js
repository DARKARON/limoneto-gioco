// Collegamento diretto fra i due telefoni (WebRTC). Il servizio pubblico PeerJS serve solo a farli incontrare.
const Rete = (() => {
  const PRE = 'limoneto-battaglia-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', locale = location.hostname === 'localhost';
  let peer, con, senti = () => {}, batt, ultimo = 0, chiusa = true;
  const opz = locale ? { host: 'localhost', port: 9000, path: '/' } : {};
  const nuovoCodice = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => LETTERE[n % LETTERE.length]).join('');
  const carica = () => window.Peer ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'libs/peerjs.min.js'; s.onload = ok; s.onerror = () => ko(new Error('rete')); document.head.appendChild(s); });
  function aggancia(c, aperto) {
    con = c; chiusa = false; ultimo = Date.now();
    c.on('data', d => { ultimo = Date.now(); if (d && typeof d === 'object' && d.t !== 'ping') senti(d); });
    c.on('close', () => c === con && persa()); c.on('error', () => c === con && persa());
    const via = () => { clearInterval(batt); batt = setInterval(() => { manda({ t: 'ping' }); if (Date.now() - ultimo > 9000) persa(); }, 1500); aperto(); };
    c.open ? via() : c.on('open', via);
  }
  function persa() { if (chiusa) return; chiudi(); senti({ t: 'persa' }); }
  function manda(m) { try { con && con.open && con.send(m); } catch (e) {} }
  function chiudi() { chiusa = true; clearInterval(batt); const p = peer; peer = con = null; try { p && p.destroy(); } catch (e) {} }
  async function crea(aperto) {
    chiudi(); await carica();
    return new Promise((ok, ko) => { const prova = (n) => {
      const cod = nuovoCodice(), p = peer = new Peer(PRE + cod, opz);
      p.on('open', () => ok(cod));
      p.on('connection', c => { if (con) { c.on('open', () => { c.send({ t: 'pieno' }); setTimeout(() => c.close(), 500); }); return; } aggancia(c, aperto); });
      p.on('disconnected', () => { if (p === peer && !p.destroyed) setTimeout(() => { try { p === peer && p.reconnect(); } catch (e) {} }, 800); });
      p.on('error', e => { if (e.type === 'unavailable-id' && n < 4) { p.destroy(); prova(n + 1); } else if (!con) ko(e); });
    }; prova(0); });
  }
  async function entra(cod, aperto) {
    chiudi(); await carica();
    return new Promise((ok, ko) => {
      const p = peer = new Peer(opz), via = setTimeout(() => { if (p === peer) chiudi(); ko({ type: 'tempo' }); }, 20000);
      p.on('open', () => aggancia(p.connect(PRE + cod, { reliable: true, serialization: 'json' }), () => { clearTimeout(via); ok(); aperto(); }));
      p.on('error', e => { if (con && con.open) return; clearTimeout(via); if (p === peer) chiudi(); ko(e); });
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { ultimo = Date.now(); if (peer && peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) {} } });
  return { crea, entra, manda, chiudi, set senti(f) { senti = f; } };
})();
