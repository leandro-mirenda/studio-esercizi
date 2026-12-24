// Manichino di lato, disegnato per questa app. Guarda verso destra.
// Ogni posizione dice dove sono caviglia (a), anche (h), mani (m) e quanto è inclinato il busto (t, in gradi).
// Ginocchia e gomiti si calcolano da soli, così le proporzioni restano uguali in tutti i disegni.
const MANICHINO = (() => {
  const GAMBA = 27, BUSTO = 30, BRACCIO = 17;
  const piu = (p, x, y) => [p[0] + x, p[1] + y];
  const verso = (p, gradi, l) => piu(p, l * Math.sin(gradi * Math.PI / 180), -l * Math.cos(gradi * Math.PI / 180));
  const n = v => Math.round(v * 10) / 10;

  // Articolazione di mezzo tra due punti: tra le due soluzioni prende quella verso "pref".
  function snodo(p, q, l, pref) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 0.01;
    const u = [dx / d, dy / d], dd = Math.min(d, 2 * l - 0.01);
    const fine = piu(p, u[0] * dd, u[1] * dd);
    const alto = Math.sqrt(l * l - dd * dd / 4);
    let v = [-u[1], u[0]];
    if (v[0] * pref[0] + v[1] * pref[1] < 0) v = [-v[0], -v[1]];
    return [piu(p, u[0] * dd / 2 + v[0] * alto, u[1] * dd / 2 + v[1] * alto), fine];
  }

  function corpo(f) {
    const s = verso(f.h, f.t, BUSTO);
    const mano = typeof f.m === 'function' ? f.m(s, f.h) : f.m;
    const [k, a] = snodo(f.h, f.a, GAMBA, f.kp || [1, -0.2]);
    const [e, m] = snodo(s, mano, BRACCIO, f.ep || [-1, 0.3]);
    const gambaDietro = f.a2 ? snodo(f.h, f.a2, GAMBA, f.kp2 || [0.3, 1]) : null;
    return { h: f.h, s, k, a, e, m, c: verso(s, f.t, 15), g2: gambaDietro };
  }

  const linea = (p, q, w, col, extra = '') => `<line x1="${n(p[0])}" y1="${n(p[1])}" x2="${n(q[0])}" y2="${n(q[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
  const cerchio = (p, r, col, extra = '') => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" fill="${col}" ${extra}/>`;

  // Striscia di muscolo su un segmento. p è il capo "basso", q quello "alto"; lato 1 = davanti, -1 = dietro.
  function striscia(p, q, lato, da, a, scarto, w, col) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d * lato * scarto, ny = dx / d * lato * scarto;
    return linea([p[0] + dx * da + nx, p[1] + dy * da + ny], [p[0] + dx * a + nx, p[1] + dy * a + ny], w, col);
  }

  function disegno(f, m1, m2) {
    const c = corpo(f);
    const colore = nome => m1.includes(nome) ? '#E0453A' : m2.includes(nome) ? '#F2B705' : '';
    const se = (nomi, fn) => { const col = nomi.map(colore).find(x => x === '#E0453A') || nomi.map(colore).find(Boolean); return col ? fn(col) : ''; };
    const PELLE = '#AEB8C8', DIETRO = '#CDD4DF', BRACCIA = '#98A3B6';
    let o = f.sfondo ? f.sfondo(c) : '';
    if (c.g2) {
      const [k2, a2] = c.g2;
      o += linea(c.h, k2, 13, DIETRO) + linea(k2, a2, 9, DIETRO) + linea(a2, piu(a2, -9, 3), 6, DIETRO);
    }
    // gambe
    o += linea(c.a, f.piede ? f.piede(c.a) : piu(c.a, 12, 2), 7, PELLE);
    o += linea(c.a, c.k, 10, PELLE) + linea(c.k, c.h, 14, PELLE);
    o += se(['polpacci'], col => striscia(c.a, c.k, -1, 0.45, 0.9, 2.5, 5, col));
    o += se(['tibiali'], col => striscia(c.a, c.k, 1, 0.3, 0.8, 2.5, 4, col));
    o += se(['quadricipiti'], col => striscia(c.k, c.h, 1, 0.12, 0.85, 3.5, 7, col));
    o += se(['femorali'], col => striscia(c.k, c.h, -1, 0.12, 0.75, 3.5, 7, col));
    o += se(['adduttori'], col => striscia(c.k, c.h, 1, 0.3, 0.75, -0.5, 3.5, col));
    // busto
    o += linea(c.h, c.s, 18, '#C3CBD8');
    o += se(['glutei'], col => cerchio(striscia0(c.h, c.s, -1, 0.02, 3.5), 7.5, col));
    o += se(['flessori'], col => cerchio(striscia0(c.h, c.s, 1, 0.02, 4), 4.5, col));
    o += se(['lombari'], col => striscia(c.h, c.s, -1, 0.18, 0.45, 5, 7, col));
    o += se(['dorsali'], col => striscia(c.h, c.s, -1, 0.45, 0.82, 5, 8, col));
    o += se(['trapezio'], col => striscia(c.h, c.s, -1, 0.82, 1.08, 4.5, 6, col));
    o += se(['addome', 'obliqui'], col => striscia(c.h, c.s, 1, 0.15, 0.52, 5, 7, col));
    o += se(['pettorali'], col => striscia(c.h, c.s, 1, 0.64, 0.9, 5, 8, col));
    o += cerchio(c.c, 9.5, PELLE);
    o += se(['collo'], col => linea(c.s, c.c, 4, col));
    o += cerchio(c.a, 2.2, '#fff') + cerchio(c.k, 2.8, '#fff') + cerchio(c.h, 2.8, '#fff');
    if (f.attrezzo) o += f.attrezzo(c);
    // braccio davanti a tutto
    o += linea(c.s, c.e, 8, BRACCIA) + linea(c.e, c.m, 6.5, BRACCIA);
    o += se(['bicipiti'], col => striscia(c.e, c.s, 1, 0.2, 0.75, 2, 4.5, col));
    o += se(['tricipiti'], col => striscia(c.e, c.s, -1, 0.2, 0.75, 2, 4.5, col));
    o += se(['avambracci'], col => striscia(c.m, c.e, 1, 0.3, 0.85, 0.8, 3.5, col));
    o += se(['deltoidi'], col => cerchio(c.s, 5.5, col));
    o += cerchio(c.s, 2, '#fff') + cerchio(c.e, 2, '#fff');
    if (f.davanti) o += f.davanti(c);
    return o;
  }
  function striscia0(p, q, lato, t, scarto) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    return [p[0] + dx * t - dy / d * lato * scarto, p[1] + dy * t + dx / d * lato * scarto];
  }

  /* ---------- attrezzi ---------- */
  const disco = (p, r = 12) => cerchio(p, r, 'rgba(81,91,109,.45)', 'stroke="#515B6D" stroke-width="2"') + cerchio(p, 2.8, '#515B6D');
  const manubrio = p => linea(piu(p, -5, 0), piu(p, 5, 0), 3, '#515B6D') + cerchio(piu(p, -5, 0), 3.5, '#515B6D') + cerchio(piu(p, 5, 0), 3.5, '#515B6D');
  const rettangolo = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#8B96AA"/>`;
  const barraMano = r => c => disco(c.m, r);
  const barraSchiena = c => disco(piu(c.s, -7, 1));
  const barraFronte = c => disco(piu(c.s, 8, 0));

  /* ---------- posizioni ---------- */
  const A = [58, 113];                               // caviglia in piedi
  const IN_PIEDI = { a: A, h: [58, 60], t: 0 };
  const lungo = s => piu(s, 3, 33);                  // braccia distese in basso
  const sopra = s => piu(s, 0, -34);                 // braccia sopra la testa
  const spalle = s => piu(s, 8, -1);                 // barra sulle spalle davanti

  const squatDietro = (h, t) => ({ a: A, h, t, m: s => piu(s, -5, -3), ep: [-0.6, 1], attrezzo: barraSchiena });
  const squatDavanti = (h, t) => ({ a: A, h, t, m: s => piu(s, 6, -1), ep: [1, 0.6], attrezzo: barraFronte });
  const stacco = (h, t, m) => ({ a: A, h, t, m, ep: [-1, 0], davanti: barraMano(12) });
  const inPiediBarra = { ...IN_PIEDI, m: lungo, davanti: barraMano(12) };
  const sopraTesta = (h, t, dx = 0) => ({ a: A, h, t, m: s => piu(s, dx, -34), ep: [-1, 0], davanti: barraMano(10) });
  const frontRack = { ...IN_PIEDI, m: spalle, ep: [0.7, 1], davanti: barraMano(10) };

  const panca = () => rettangolo(20, 92, 58, 7) + rettangolo(26, 99, 5, 19) + rettangolo(68, 99, 5, 19);
  const distensione = m => ({ a: [89, 113], h: [70, 84], t: -90, m, kp: [0, -1], ep: [0.4, 1], sfondo: panca, davanti: barraMano(9) });
  const inclinata = m => ({
    a: [88, 113], h: [66, 94], t: -55, m, kp: [0, -1], ep: [0.4, 1],
    sfondo: () => linea([70, 104], [30, 76], 7, '#8B96AA') + linea([70, 104], [70, 118], 5, '#8B96AA') + linea([42, 85], [42, 118], 5, '#8B96AA'),
    davanti: barraMano(9)
  });
  const pancaGlutei = () => rettangolo(12, 92, 26, 8) + rettangolo(18, 100, 6, 18);
  const spintaAnche = (h, t) => ({ a: [86, 113], h, t, kp: [0, -1], m: (s, anche) => piu(anche, 2, -9), ep: [0, 1], sfondo: pancaGlutei, davanti: c => disco(piu(c.h, 2, -9), 11) });
  const pressa = a => ({
    a, h: [42, 94], t: -50, m: [46, 98], kp: [-0.4, -1], ep: [0, 1],
    piede: p => piu(p, -5, -11),
    sfondo: c => linea([38, 105], [10, 80], 7, '#8B96AA') + linea([34, 106], [54, 106], 7, '#8B96AA') + linea([40, 110], [40, 118], 5, '#8B96AA')
      + linea(piu(c.a, 14, 6), piu(c.a, 0, -18), 6, '#515B6D') + linea([60, 118], [112, 62], 2, '#8B96AA')
  });
  const sbarra = () => linea([92, -14], [92, 118], 4, '#8B96AA') + linea([60, -2], [92, -2], 3, '#8B96AA');
  const trazione = (h, t, a) => ({ a, h, t, m: [60, -2], kp: [1, 0.4], ep: [-0.5, 1], sfondo: sbarra, davanti: () => cerchio([60, -2], 3.5, '#515B6D') });
  const lat = (t, m) => ({
    a: [79, 113], h: [50, 89], t, m, kp: [0, -1], ep: [-0.4, 1],
    sfondo: () => rettangolo(38, 96, 24, 6) + linea([50, 102], [50, 118], 5, '#8B96AA') + rettangolo(64, 74, 14, 6) + linea([96, -14], [96, 118], 4, '#8B96AA') + linea([62, -12], [96, -12], 3, '#8B96AA'),
    davanti: c => linea([62, -12], c.m, 1.5, '#515B6D') + cerchio(c.m, 3.5, '#515B6D') + cerchio([62, -12], 3, '#515B6D')
  });
  const divaricata = (h, t) => ({
    a: [72, 113], a2: [24, 92], h, t, m: lungo, ep: [-1, 0],
    sfondo: () => rettangolo(8, 95, 24, 7) + rettangolo(17, 102, 6, 16), davanti: c => manubrio(c.m)
  });
  const campana = (h, t, m) => ({
    a: A, h, t, m, ep: [-1, 0.2],
    davanti: c => { const d = Math.hypot(c.m[0] - c.s[0], c.m[1] - c.s[1]); const p = piu(c.m, (c.m[0] - c.s[0]) / d * 8, (c.m[1] - c.s[1]) / d * 8); return linea(c.m, p, 3, '#515B6D') + cerchio(p, 7.5, '#515B6D'); }
  });
  const trapBar = (h, t, m) => ({ a: A, h, t, m, ep: [-1, 0], davanti: c => disco(piu(c.m, 0, 9), 11) + linea(c.m, piu(c.m, 0, 9), 3, '#515B6D') });

  // Per ogni esercizio: le immagini in ordine, con il nome, e quale usare come miniatura.
  const POSE = {
    'back-squat': { mini: 1, foto: [['Partenza', squatDietro([58, 60], 8)], ['In basso', squatDietro([44, 90], 36)]] },
    'front-squat': { mini: 1, foto: [['Partenza', squatDavanti([58, 60], 3)], ['In basso', squatDavanti([47, 92], 18)]] },
    'overhead-squat': { mini: 1, foto: [['Partenza', sopraTesta([58, 60], 3)], ['In basso', sopraTesta([47, 91], 30, -5)]] },
    'deadlift': { mini: 0, foto: [['Partenza', stacco([40, 82], 68, [66, 104])], ['In alto', inPiediBarra]] },
    'sumo-deadlift': { mini: 0, foto: [['Partenza', stacco([47, 90], 46, [68, 104])], ['In alto', inPiediBarra]] },
    'romanian-deadlift': { mini: 1, foto: [['Partenza', inPiediBarra], ['In basso', stacco([45, 63], 75, s => piu(s, -3, 33))]] },
    'trap-bar-deadlift': { mini: 0, foto: [['Partenza', trapBar([43, 83], 48, [61, 96])], ['In alto', trapBar([58, 60], 0, s => piu(s, 0, 34))]] },
    'bulgarian-split-squat': { mini: 1, foto: [['Partenza', divaricata([57, 63], 5)], ['In basso', divaricata([52, 85], 16)]] },
    'leg-press': { mini: 1, foto: [['Gambe distese', pressa([88, 64])], ['Gambe piegate', pressa([72, 76])]] },
    'hip-thrust': { mini: 1, foto: [['Partenza', spintaAnche([59, 105], -50)], ['In alto', spintaAnche([66, 86], -90)]] },
    'bench-press': { mini: 1, foto: [['Partenza', distensione(s => piu(s, 2, -34))], ['Al petto', distensione(s => piu(s, 9, -9))]] },
    'incline-bench-press': { mini: 1, foto: [['Partenza', inclinata(s => piu(s, 0, -34))], ['Al petto', inclinata(s => piu(s, 11, -4))]] },
    'overhead-press': { mini: 1, foto: [['Partenza', frontRack], ['In alto', sopraTesta([58, 60], 0)]] },
    'push-press': { mini: 2, foto: [['Partenza', frontRack], ['Piegamento', { ...frontRack, h: [55, 66] }], ['In alto', sopraTesta([58, 60], 0)]] },
    'pull-up': { mini: 1, foto: [['Appeso', trazione([57, 61], 5, [44, 105])], ['In alto', trazione([46, 32], 12, [32, 73])]] },
    'lat-pulldown': { mini: 1, foto: [['Partenza', lat(-4, [60, 27])], ['Al petto', lat(-16, [53, 62])]] },
    'bent-over-row': { mini: 1, foto: [['Partenza', stacco([44, 68], 65, s => piu(s, 0, 33))], ['Al busto', { ...stacco([44, 68], 65, [62, 70]), ep: [-1, -1] }]] },
    'snatch': { mini: 2, foto: [['Da terra', stacco([42, 88], 52, [68, 104])], ['Spinta', { ...inPiediBarra, t: -6, m: s => piu(s, 7, 30) }], ['Ricezione', sopraTesta([47, 91], 30, -5)]] },
    'clean-and-jerk': {
      mini: 2, foto: [['Da terra', stacco([42, 86], 56, [66, 104])], ['Sulle spalle', frontRack],
        ['Jerk', { a: [82, 113], a2: [30, 108], h: [56, 67], t: 0, m: sopra, ep: [-1, 0], davanti: barraMano(10) }]]
    },
    'kettlebell-swing': { mini: 1, foto: [['Indietro', campana([42, 70], 62, [52, 82])], ['In alto', campana([58, 60], 0, s => piu(s, 33, 2))]] }
  };

  const svg = (f, e) => `<svg viewBox="0 -24 120 146" role="img" aria-label="${e.nome}">${linea([6, 120], [114, 120], 2, '#D5DBE5')}${disegno(f, e.m1, e.m2)}</svg>`;

  // Nella miniatura si ritaglia attorno al corpo, così la figura resta grande.
  function ritaglio(f) {
    const c = corpo(f), punti = [c.h, c.s, c.k, c.a, c.e, c.m, c.c, ...(c.g2 || [])];
    const xs = punti.map(p => p[0]), ys = punti.map(p => p[1]);
    const x = Math.min(...xs) - 14, y = Math.min(...ys) - 13;
    return `${n(x)} ${n(y)} ${n(Math.max(...xs) + 14 - x)} ${n(123 - y)}`;
  }

  return {
    ha: id => Object.hasOwn(POSE, id),
    mini: e => { const f = POSE[e.id].foto[POSE[e.id].mini][1]; return svg(f, e).replace('0 -24 120 146', ritaglio(f)); },
    scheda: e => `<div class="manichino">${POSE[e.id].foto.map(([nome, f], i) => `<figure>${svg(f, e)}<figcaption>${i + 1} · ${nome}</figcaption></figure>`).join('')}</div>`,
    ids: Object.keys(POSE)
  };
})();
