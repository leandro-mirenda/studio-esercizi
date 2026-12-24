// Disegni di Everkinetic (CC BY-SA 4.0), ritagliati. Vedi img/CREDITI.md.
// Per ogni esercizio: nome delle due immagini e quale usare come miniatura (1 o 2).
const DISEGNI = (() => {
  const squat = { nomi: ['In basso', 'In alto'], mini: 1 };
  const elenco = {
    'back-squat': squat, 'front-squat': squat, 'overhead-squat': squat,
    'deadlift': { nomi: ['Partenza', 'In alto'], mini: 1 },
    'romanian-deadlift': { nomi: ['In basso', 'In alto'], mini: 1 },
    'bench-press': { nomi: ['Al petto', 'In alto'], mini: 2 },
    'incline-bench-press': { nomi: ['Al petto', 'In alto'], mini: 2 },
    'pull-up': { nomi: ['Appeso', 'In alto'], mini: 2 },
    'leg-press': { nomi: ['Gambe piegate', 'Gambe distese'], mini: 1 },
    'dip': { nomi: ['', ''], mini: 2 },
    'back-extension': { nomi: ['', ''], mini: 2 },
    'good-morning': { nomi: ['', ''], mini: 2 },
    'reverse-lunge': { nomi: ['', ''], mini: 2 },
    'calf-raise': { nomi: ['', ''], mini: 2 },
    'walking-lunge': { nomi: ['', ''], mini: 2 },
    'push-up': { nomi: ['', ''], mini: 2 },
    'step-up': { nomi: ['', ''], mini: 2 },
    'glute-bridge': { nomi: ['', ''], mini: 2 },
    'side-plank': { nomi: ['', ''], mini: 2 },
    'box-squat': { nomi: ['', ''], mini: 1 },
    'smith-squat': { nomi: ['', ''], mini: 1 },
    'hack-squat': { nomi: ['', ''], mini: 2 },
    'forward-lunge': { nomi: ['', ''], mini: 2 },
    'dumbbell-bench-press': { nomi: ['', ''], mini: 2 },
    'close-grip-bench-press': { nomi: ['', ''], mini: 2 },
    'machine-chest-press': { nomi: ['', ''], mini: 2 },
    'seated-cable-row': { nomi: ['', ''], mini: 2 },
    't-bar-row': { nomi: ['', ''], mini: 2 },
    'barbell-curl': { nomi: ['', ''], mini: 2 },
    'dumbbell-curl': { nomi: ['', ''], mini: 2 },
    'hammer-curl': { nomi: ['', ''], mini: 2 },
    'incline-dumbbell-curl': { nomi: ['', ''], mini: 2 },
    'preacher-curl': { nomi: ['', ''], mini: 2 },
    'cable-curl': { nomi: ['', ''], mini: 2 },
    'concentration-curl': { nomi: ['', ''], mini: 2 },
    'cable-pushdown': { nomi: ['', ''], mini: 2 },
    'rope-pushdown': { nomi: ['', ''], mini: 2 },
    'overhead-triceps-extension': { nomi: ['', ''], mini: 2 },
    'skull-crusher': { nomi: ['', ''], mini: 2 },
    'dumbbell-kickback': { nomi: ['', ''], mini: 2 },
    'lateral-raise': { nomi: ['', ''], mini: 2 },
    'front-raise': { nomi: ['', ''], mini: 2 },
    'reverse-fly': { nomi: ['', ''], mini: 2 },
    'dumbbell-fly': { nomi: ['', ''], mini: 2 },
    'incline-dumbbell-fly': { nomi: ['', ''], mini: 2 },
    'cable-crossover': { nomi: ['', ''], mini: 2 },
    'lying-leg-curl': { nomi: ['', ''], mini: 2 },
    'seated-leg-curl': { nomi: ['', ''], mini: 2 },
    'cable-glute-kickback': { nomi: ['', ''], mini: 2 },
    'hip-abduction-machine': { nomi: ['', ''], mini: 2 },
    'hip-adduction-machine': { nomi: ['', ''], mini: 2 },
    'seated-calf-raise': { nomi: ['', ''], mini: 2 },
    'leg-press-calf-raise': { nomi: ['', ''], mini: 2 },
    'leg-extension': { nomi: ['', ''], mini: 2 },
    'shrug': { nomi: ['', ''], mini: 2 },
    'pullover': { nomi: ['', ''], mini: 2 },
    'straight-arm-pulldown': { nomi: ['', ''], mini: 2 },
    'crunch': { nomi: ['', ''], mini: 2 },
    'decline-crunch': { nomi: ['', ''], mini: 2 },
    'swiss-ball-crunch': { nomi: ['', ''], mini: 2 },
    'reverse-crunch': { nomi: ['', ''], mini: 2 },
    'dumbbell-side-bend': { nomi: ['', ''], mini: 1 },
    'bicycle-crunch': { nomi: ['', ''], mini: 2 },
    'ankle-cars': { nomi: ['', ''], mini: 2 }
  };
  const pronti = {};
  const src = nome => pronti[nome] || (pronti[nome] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG_DISEGNI[nome]));
  const img = (e, i, alt) => `<img class="disegno" src="${src(`${e.id}-${i}`)}" alt="${alt}" loading="lazy">`;
  return {
    ha: id => Object.hasOwn(elenco, id),
    mini: e => img(e, elenco[e.id].mini, ''),
    scheda: e => `<div class="manichino disegni">${elenco[e.id].nomi.map((nome, i) => `<figure>${img(e, i + 1, `${e.nome}: ${nome}`)}<figcaption>${i + 1}${nome ? ` · ${nome}` : ''}</figcaption></figure>`).join('')}</div>
      <p class="tenue credito">Disegni: Everkinetic, CC BY-SA 4.0</p>`,
    nomi: Object.keys(elenco).flatMap(id => [`${id}-1`, `${id}-2`])
  };
})();
