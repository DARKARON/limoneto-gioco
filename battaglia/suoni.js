// Suoni sintetizzati: nessun file da scaricare.
const Suoni = (() => {
  let ac, rumore;
  function sblocca() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') ac.resume();
      if (!rumore) {
        rumore = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = rumore.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
    } catch (e) {}
  }
  function inviluppo(v, dur, t) {
    const g = ac.createGain();
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    g.connect(ac.destination); return g;
  }
  function nota(f1, f2, dur, v = 0.25, tipo = 'sine', dopo = 0) {
    if (!ac) return; const t = ac.currentTime + dopo, o = ac.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    o.connect(inviluppo(v, dur, t)); o.start(t); o.stop(t + dur);
  }
  function soffio(freq, dur, v = 0.4, dopo = 0) {
    if (!ac) return; const t = ac.currentTime + dopo, s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = rumore; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq / 6, t + dur);
    s.connect(f); f.connect(inviluppo(v, dur, t)); s.start(t, Math.random() * 0.5, dur);
  }
  const vibra = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  return {
    sblocca,
    tiro() { nota(420, 90, 0.13, 0.4, 'triangle'); soffio(2400, 0.09, 0.2); vibra(18); },
    vuoto() { nota(180, 140, 0.06, 0.2, 'square'); },
    ciac() { soffio(1500, 0.24, 0.6); nota(260, 60, 0.16, 0.3); },
    colpito() { soffio(900, 0.4, 0.9); nota(150, 45, 0.35, 0.5); vibra([90, 40, 60]); },
    fischio() { nota(1500, 500, 0.3, 0.06); },
    ricarica() { [0, 0.12, 0.24].forEach((d, i) => nota(300 + i * 90, 200 + i * 90, 0.07, 0.2, 'triangle', d)); },
    vita() { [523, 659, 784].forEach((f, i) => nota(f, f, 0.16, 0.2, 'sine', i * 0.08)); },
    conto(ult) { nota(ult ? 880 : 440, ult ? 880 : 440, ult ? 0.5 : 0.15, 0.25, 'triangle'); },
    vinto() { [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.3, 0.25, 'triangle', i * 0.14)); },
    perso() { [392, 330, 262].forEach((f, i) => nota(f, f * 0.95, 0.35, 0.25, 'triangle', i * 0.2)); }
  };
})();
