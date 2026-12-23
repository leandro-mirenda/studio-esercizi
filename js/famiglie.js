// Famiglie: un esercizio base e le sue varianti, con "cosa cambia".
let FAM = { famiglie: [], casi: [] };

const membri = f => [f.base, ...Object.keys(f.varianti)];
const famigliaDi = id => FAM.famiglie.find(f => membri(f).includes(id));

function vistaFamiglie() {
  return `<div class="riga"><a class="tasto" href="#/esercizi" aria-label="Torna a Esercizi">${ic('indietro')}</a><h1>Famiglie</h1></div>
    <p class="tenue">Parti dalla base, poi guarda cosa cambia.</p>
    <div class="griglia">${FAM.famiglie.map(f => `<a class="es" style="--c:${f.colore};padding:14px" href="#/famiglia/${f.id}"><span class="corpo">
      <strong>${esc(f.nome)}</strong><span class="tenue">${esc(f.idea)}</span><span class="tenue" style="display:block;margin-top:6px">Base: ${esc(PER_ID[f.base].nome)} · ${Object.keys(f.varianti).length} varianti</span></span></a>`).join('')}</div>`;
}

const rigaVariante = (id, testo) => `<div class="variante">${scheda(PER_ID[id])}<p class="cambia">${esc(testo)}</p></div>`;

function vistaFamiglia(id) {
  const f = FAM.famiglie.find(x => x.id === id);
  if (!f) return vistaFamiglie();
  return `<div style="--c:${f.colore}"><div class="riga"><a class="tasto" href="#/famiglie" aria-label="Torna alle famiglie">${ic('indietro')}</a><h1>${esc(f.nome)}</h1></div>
    <div class="carta idea">${esc(f.idea)}</div>
    <h2>Base</h2>${scheda(PER_ID[f.base])}
    <h2>Varianti: cosa cambia</h2>${Object.entries(f.varianti).map(([k, t]) => rigaVariante(k, t)).join('')}</div>`;
}

// Riquadro dentro la scheda di un esercizio.
function boxFamiglia(e) {
  const f = famigliaDi(e.id);
  if (!f) return '';
  const eBase = e.id === f.base;
  return `<h2>Famiglia ${esc(f.nome)}</h2><div class="carta idea" style="--c:${f.colore}">
    ${eBase ? '<p><b>Questa è la base.</b></p>' : `<p>Deriva da <a style="text-decoration:underline" href="#/e/${f.base}"><b>${esc(PER_ID[f.base].nome)}</b></a></p><p><b>Cosa cambia:</b> ${esc(f.varianti[e.id])}</p>`}
    <a class="tasto" href="#/famiglia/${f.id}">Vedi tutta la famiglia</a></div>`;
}

/* ---------- domande del quiz ---------- */
const quattro = (giusta, vicine, altre = []) => {
  const distrattori = [...new Set([...mescola(vicine), ...mescola(altre)])].filter(x => x !== giusta).slice(0, 3);
  return mescola([giusta, ...distrattori]);
};
function domandeCambia() {
  const tutte = FAM.famiglie.flatMap(f => Object.values(f.varianti));
  return FAM.famiglie.flatMap(f => Object.entries(f.varianti).map(([id, t]) => ({
    id, testo: `${PER_ID[id].nome}: cosa cambia rispetto a ${PER_ID[f.base].nome}?`, giusta: t, opzioni: quattro(t, Object.values(f.varianti), tutte)
  })));
}
function domandeCliente() {
  return FAM.casi.map(c => {
    const giusta = PER_ID[c.giusta].nome;
    return { id: c.giusta, testo: c.q, giusta, perche: c.perche, opzioni: quattro(giusta, c.altre.map(i => PER_ID[i].nome)) };
  });
}
function domandeTecnica(lista) {
  return lista.filter(e => e.tecnica).flatMap(e => e.tecnica.domande.map(d => ({ id: e.id, testo: d.q, giusta: d.giusta, perche: d.perche, opzioni: mescola([d.giusta, ...d.altre]) })));
}
function domandeErrore(lista) {
  const correzioni = lista.flatMap(e => e.errori.map(x => x[1]));
  return lista.map(e => {
    const [errore, correzione] = e.errori[Math.floor(Math.random() * e.errori.length)];
    const proprie = new Set(e.errori.map(x => x[1]));
    return { id: e.id, testo: `${e.nome}. Vedi questo errore: "${errore}". Come lo correggi?`, giusta: correzione, opzioni: quattro(correzione, correzioni.filter(c => !proprie.has(c))) };
  });
}
