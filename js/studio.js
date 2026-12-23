// Fase 2: ripasso dilazionato, flashcard e quiz.
// Funzioni che usano i dati di app.js (ES, BASE, io, salva, ...).
const INTERVALLI = [0, 1, 3, 7, 16, 35]; // giorni, per livello di memoria
const IMPARATO_DA = 3;
const CARTE_PER_GIRO = 10;

let categoriaStudio = '';
let carte = null; // { coda, fatte, totale, girata, voti }
let quiz = null;  // { domande, i, risposta, giuste, sbagliate }

function numeroGiorno(d = new Date()) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
const mescola = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const daRipassareOggi = e => statoDi(e.id) !== 'nuovo' && (io.sr[e.id]?.d ?? 0) <= numeroGiorno();
const dellaCategoria = () => ES.filter(e => !categoriaStudio || e.cat.includes(categoriaStudio));

function segna(id, livello, traGiorni) {
  io.sr[id] = { b: livello, d: numeroGiorno() + traGiorni };
  io.stato[id] = livello >= IMPARATO_DA ? 'imparato' : 'ripassare';
}
// Voto della flashcard: 0 = no, 1 = quasi, 2 = sì.
function vota(id, voto) {
  const b = io.sr[id]?.b ?? 0;
  if (voto === 0) segna(id, 0, 0);
  else if (voto === 1) segna(id, Math.max(1, b), 1);
  else { const nuovo = Math.min(b + 1, INTERVALLI.length - 1); segna(id, nuovo, INTERVALLI[nuovo]); }
  salva();
}
// Scelta a mano dalla scheda.
function impostaStato(id, stato) {
  if (stato === 'nuovo') { delete io.sr[id]; delete io.stato[id]; }
  else if (stato === 'ripassare') segna(id, 0, 0);
  else segna(id, IMPARATO_DA, INTERVALLI[IMPARATO_DA]);
  salva();
}

/* ---------- flashcard ---------- */
const DOMANDE_CARTA = [
  { q: 'Quali sono i muscoli principali?', r: e => `${figura(e.m1, e.m2, false, BASE.muscoli)}<p><b>${e.m1.map(m => esc(BASE.muscoli[m])).join(', ')}</b></p>` },
  { q: 'Quali sono i 3 punti chiave?', r: e => `<ul class="lista">${e.punti.map(p => `<li><span class="ok">${ic('ok')}</span><span>${esc(p)}</span></li>`).join('')}</ul>` },
  { q: 'Quali errori si fanno, e come si correggono?', r: e => `<ul class="lista">${e.errori.map(([a, b]) => `<li><span class="att">${ic('att')}</span><span><b>${esc(a)}</b><br><span class="ok">→ ${esc(b)}</span></span></li>`).join('')}</ul>` },
  { q: 'Da quale base deriva, e cosa cambia?', soloFamiglia: true, r: e => { const f = famigliaDi(e.id); return `<p>Base: <b>${esc(PER_ID[f.base].nome)}</b></p><p>${esc(f.varianti[e.id])}</p>`; } },
  { q: 'Approfondimento: quali sono le differenze?', soloTecnica: true, r: e => e.tecnica.scelte.map(s => `<p><b>${esc(s.nome)}</b></p><ul class="lista">${s.punti.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`).join('') },
  { q: 'Come si esegue, passo per passo?', r: e => `<ol class="passi">${e.passi.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` }
];
function avviaCarte() {
  const l = dellaCategoria();
  const scadute = mescola(l.filter(daRipassareOggi)).slice(0, CARTE_PER_GIRO);
  const nuove = mescola(l.filter(e => statoDi(e.id) === 'nuovo')).slice(0, CARTE_PER_GIRO - scadute.length);
  const coda = [...scadute, ...nuove].map(e => {
    const f = famigliaDi(e.id), tipi = DOMANDE_CARTA.map((d, i) => i).filter(i => (!DOMANDE_CARTA[i].soloFamiglia || (f && f.base !== e.id)) && (!DOMANDE_CARTA[i].soloTecnica || e.tecnica));
    return { id: e.id, tipo: tipi[Math.floor(Math.random() * tipi.length)] };
  });
  carte = { coda, totale: coda.length, girata: false, voti: [0, 0, 0] };
}
function rispondiCarta(voto) {
  const c = carte.coda.shift();
  vota(c.id, voto);
  carte.voti[voto]++;
  if (voto === 0) carte.coda.push(c); // torna in fondo al giro
  carte.girata = false;
}
const testata = titolo => `<div class="riga"><a class="tasto" href="#/studio" aria-label="Torna a Studio">${ic('indietro')}</a><h1>${titolo}</h1></div>`;
function vistaCarte() {
  if (!carte) return `${testata('Flashcard')}<div class="carta">Parti dalla pagina Studio.</div>`;
  if (!carte.coda.length) {
    return `${testata('Flashcard')}<div class="carta" style="text-align:center">
      <h2 style="justify-content:center">${carte.totale ? 'Giro finito' : 'Niente da studiare qui oggi'}</h2>
      ${carte.totale ? `<p class="ok">Sì: ${carte.voti[2]}</p><p class="att">Quasi: ${carte.voti[1]}</p><p style="color:#B3261E">No: ${carte.voti[0]}</p>` : ''}
      <button data-avvia="carte" style="margin-top:12px">Altro giro</button></div>`;
  }
  const c = carte.coda[0], e = PER_ID[c.id], d = DOMANDE_CARTA[c.tipo];
  return `${testata('Flashcard')}<p class="tenue">Carte rimaste: ${carte.coda.length}</p>
    <div class="carta flash" style="--c:${colore(e)}"><div class="avvolgi">${tagCat(e)}</div>
      <h2>${esc(e.nome)}</h2><p class="tenue">${esc(e.it)}</p><p class="domanda">${d.q}</p>
      ${carte.girata ? `<div class="risposta">${d.r(e)}<a class="tasto" href="#/e/${e.id}">Apri la scheda</a></div>` : ''}</div>
    ${carte.girata ? `<p class="tenue" style="text-align:center">La sapevi?</p><div class="voti">
        <button data-voto="0" style="--c:#B3261E">✕ No</button><button data-voto="1" style="--c:#7A5A00">~ Quasi</button><button data-voto="2" style="--c:#0B6B4F">✓ Sì</button></div>`
      : '<button data-gira class="grandissimo">Gira la carta</button>'}`;
}

/* ---------- quiz ---------- */
function creaDomanda(e) {
  const scegli = (giusta, altre) => mescola([giusta, ...mescola([...new Set(altre)].filter(x => x !== giusta)).slice(0, 3)]);
  const tipi = [
    () => {
      const giusta = BASE.muscoli[e.m1[Math.floor(Math.random() * e.m1.length)]];
      const altre = Object.entries(BASE.muscoli).filter(([k]) => !e.m1.includes(k) && !e.m2.includes(k)).map(([, n]) => n);
      return { testo: `Quale muscolo lavora di più in ${e.nome}?`, giusta, opzioni: scegli(giusta, altre) };
    },
    () => {
      const giusta = BASE.schemi[e.schema[0]];
      const altre = Object.entries(BASE.schemi).filter(([k]) => !e.schema.includes(k)).map(([, n]) => n);
      return { testo: `Qual è lo schema di movimento di ${e.nome}?`, giusta, opzioni: scegli(giusta, altre) };
    },
    () => {
      const [errore, correzione] = e.errori[Math.floor(Math.random() * e.errori.length)];
      const altre = e.errori.length && ES.filter(x => x.id !== e.id).flatMap(x => x.errori.map(y => y[1])).filter(c => !e.errori.some(y => y[1] === c));
      return { testo: `${e.nome}: come correggi "${errore}"?`, giusta: correzione, opzioni: scegli(correzione, altre) };
    },
    () => ({ testo: `Come si chiama in inglese: "${e.it}"?`, giusta: e.nome, opzioni: scegli(e.nome, ES.filter(x => x.it !== e.it).map(x => x.nome)) })
  ];
  // Scarta le domande che per questo esercizio non hanno senso.
  const validi = tipi.filter((t, i) => !(i === 1 && !e.schema.length) && !(i === 3 && e.nome === e.it));
  return { id: e.id, ...validi[Math.floor(Math.random() * validi.length)]() };
}
const MODI = {
  cambia: { nome: 'Cosa cambia?', sotto: 'Varianti contro la base', domande: () => domandeCambia() },
  cliente: { nome: 'Quale al cliente?', sotto: 'Casi da personal trainer', domande: () => domandeCliente() },
  tecnica: { nome: 'Approfondimento', sotto: 'Dettagli tecnici', domande: () => domandeTecnica(dellaCategoria()) },
  errore: { nome: "Trova l'errore", sotto: 'Scegli la correzione', domande: () => domandeErrore(dellaCategoria()) }
};
function avviaQuiz(modo) {
  const domande = MODI[modo] ? mescola(MODI[modo].domande()).slice(0, CARTE_PER_GIRO)
    : mescola(dellaCategoria()).slice(0, CARTE_PER_GIRO).map(creaDomanda);
  quiz = { modo: MODI[modo] ? modo : '', domande, i: 0, risposta: null, giuste: 0, sbagliate: [] };
}
function rispondiQuiz(n) {
  if (quiz.risposta !== null) return;
  const d = quiz.domande[quiz.i];
  quiz.risposta = n;
  if (d.opzioni[n] === d.giusta) quiz.giuste++;
  else { quiz.sbagliate.push(d.id); segna(d.id, 0, 0); salva(); }
}
function vistaQuiz() {
  if (!quiz) return `${testata('Quiz')}<div class="carta">Parti dalla pagina Studio.</div>`;
  const d = quiz.domande[quiz.i];
  if (!quiz.domande.length) return `${testata('Quiz')}<div class="carta">Nessuna domanda in questa categoria. Scegli "Tutte le categorie" in Studio.</div>`;
  if (!d) {
    return `${testata('Quiz')}<div class="carta" style="text-align:center"><h2 style="justify-content:center">${quiz.giuste} su ${quiz.domande.length}</h2>
      <p class="tenue">Gli errori sono finiti in "Da ripassare".</p><button data-avvia="quiz" data-modo="${quiz.modo}" style="margin-top:12px">Nuovo quiz</button></div>
      ${quiz.sbagliate.length ? `<h2>Da rivedere</h2>${griglia([...new Set(quiz.sbagliate)].map(i => PER_ID[i]), '')}` : ''}`;
  }
  const fatto = quiz.risposta !== null;
  return `${testata('Quiz')}<p class="tenue">Domanda ${quiz.i + 1} di ${quiz.domande.length}</p>
    <div class="carta"><p class="domanda">${esc(d.testo)}</p></div>
    ${d.opzioni.map((o, n) => {
      const cls = !fatto ? '' : o === d.giusta ? ' giusta' : n === quiz.risposta ? ' sbagliata' : '';
      const segno = !fatto ? '' : o === d.giusta ? '✓ ' : n === quiz.risposta ? '✕ ' : '';
      return `<button class="opzione${cls}" data-risposta="${n}">${segno}${esc(o)}</button>`;
    }).join('')}
    <div aria-live="polite">${fatto ? `<p class="${d.opzioni[quiz.risposta] === d.giusta ? 'ok' : 'att'}">${d.opzioni[quiz.risposta] === d.giusta ? 'Giusto!' : 'Non proprio: guarda la risposta verde.'}</p>${d.perche ? `<p class="carta">${esc(d.perche)}</p>` : ''}
      <div class="avvolgi"><button data-avanti>Avanti</button><a class="tasto" href="#/e/${d.id}">Apri la scheda</a></div>` : ''}</div>`;
}

/* ---------- pagina Studio ---------- */
function vistaStudio() {
  const l = dellaCategoria();
  const scelti = l.filter(e => statoDi(e.id) === statoScelto).sort((a, b) => a.nome.localeCompare(b.nome));
  return `<h1>Studio</h1>
    <select data-studio-cat aria-label="Categoria da studiare"><option value="">Tutte le categorie</option>${BASE.categorie.map(c => `<option value="${c.id}"${c.id === categoriaStudio ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
    <div class="azioni"><button data-avvia="carte">${ic('carte')}<span>Flashcard<br><small>${l.filter(daRipassareOggi).length} da ripassare oggi</small></span></button>
      <button data-avvia="quiz">${ic('ok')}<span>Quiz<br><small>${Math.min(CARTE_PER_GIRO, l.length)} domande</small></span></button></div>
    <h2>Quiz mirati</h2>
    ${Object.entries(MODI).map(([k, m]) => `<button class="gruppo" data-avvia="quiz" data-modo="${k}"><span><b>${m.nome}</b><br><small class="tenue">${m.sotto}</small></span>${ic('ok')}</button>`).join('')}
    <a class="carta riga tra" href="#/teoria" style="margin-top:12px"><span class="riga">${ic('lista')}<span><b>Teoria</b><br><span class="tenue">Lezioni brevi con video</span></span></span><b>${Object.keys(io.lette).length}/${TEORIA.lezioni.length}</b></a>
    <h2>I tuoi gruppi</h2>
    ${Object.entries(STATI).map(([k, n]) => `<button class="gruppo" data-gruppo="${k}" aria-pressed="${k === statoScelto}"><span>${n}</span><b>${l.filter(e => statoDi(e.id) === k).length}</b></button>`).join('')}
    <div id="scelto"><h2>${STATI[statoScelto]}</h2>${griglia(scelti, 'Nessuno per ora.')}</div>
    `;
}
