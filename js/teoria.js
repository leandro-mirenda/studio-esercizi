// Fase 4: lezioni brevi di teoria, con mini-domande.
let TEORIA = { temi: {}, fonti: {}, lezioni: [] };
let risposte = { id: null, scelte: [], opzioni: [] };

const lezione = id => TEORIA.lezioni.find(l => l.id === id);
const videoHtml = v => `<div class="video" data-video="${esc(v.id)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg" alt="">
  <button data-play aria-label="Guarda il video"><span>${ic('play')}</span></button></div>
  <p class="tenue">${esc(v.canale)} (in inglese) · <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}">Apri su YouTube</a></p>`;

function vistaTeoria() {
  return `${testata('Teoria')}${Object.entries(TEORIA.temi).map(([k, t]) => {
    const l = TEORIA.lezioni.filter(x => x.tema === k);
    return `<h2 style="color:${t.colore}">${ic(t.icona)}${esc(t.nome)} <span class="tenue">${l.filter(x => io.lette[x.id]).length}/${l.length}</span></h2>
      <div class="griglia">${l.map(x => `<a class="es" style="--c:${t.colore};padding:14px" href="#/lezione/${x.id}"><span class="corpo"><strong>${esc(x.titolo)}</strong><span class="tenue">${esc(x.idea)}</span></span>${io.lette[x.id] ? `<span class="ok" aria-label="Letta">${ic('ok')}</span>` : ''}</a>`).join('')}</div>`;
  }).join('')}`;
}

function vistaLezione(id) {
  const l = lezione(id);
  if (!l) return vistaTeoria();
  const t = TEORIA.temi[l.tema];
  if (risposte.id !== id) risposte = { id, scelte: [], opzioni: l.domande.map(d => mescola([d.giusta, ...d.altre])) };
  const dopo = TEORIA.lezioni[TEORIA.lezioni.indexOf(l) + 1];
  const domanda = (d, i) => {
    const scelta = risposte.scelte[i];
    return `<div class="carta"><p class="domanda">${esc(d.q)}</p>${risposte.opzioni[i].map((o, n) => {
      const cls = scelta === undefined ? '' : o === d.giusta ? ' giusta' : n === scelta ? ' sbagliata' : '';
      const segno = !cls ? '' : o === d.giusta ? '✓ ' : '✕ ';
      return `<button class="opzione${cls}" data-lez="${i}" data-n="${n}">${segno}${esc(o)}</button>`;
    }).join('')}</div>`;
  };
  return `<div style="--c:${t.colore}"><div class="riga"><a class="tasto" href="#/teoria" aria-label="Torna alla teoria">${ic('indietro')}</a><span class="tag">${ic(t.icona)}${esc(t.nome)}</span></div>
    <h1 style="margin-top:12px">${esc(l.titolo)}</h1><div class="carta idea">${esc(l.idea)}</div>
    ${l.video ? videoHtml(l.video) : ''}
    ${l.blocchi.map(([titolo, testo]) => `<div class="carta"><b style="color:${t.colore}">${esc(titolo)}</b><p>${esc(testo)}</p></div>`).join('')}
    <h2>${ic('corsa')}Esempio</h2><div class="carta">${esc(l.esempio)}</div>
    <h2>${ic('ok')}Da ricordare</h2><div class="carta"><ul class="lista">${l.ricorda.map(r => `<li><span class="ok">${ic('ok')}</span><span>${esc(r)}</span></li>`).join('')}</ul></div>
    <h2>Mettiti alla prova</h2>${l.domande.map(domanda).join('')}
    ${TEORIA.fonti[l.tema] ? `<h2>Per approfondire</h2><div class="carta">${TEORIA.fonti[l.tema].map(([n, u]) => `<p><a style="text-decoration:underline" target="_blank" rel="noopener" href="${esc(u)}">${esc(n)}</a></p>`).join('')}</div>` : ''}
    ${dopo ? `<a class="tasto" href="#/lezione/${dopo.id}">Prossima: ${esc(dopo.titolo)}</a>` : ''}</div>`;
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-lez]');
  if (!b) return;
  const i = +b.dataset.lez, l = lezione(risposte.id);
  if (risposte.scelte[i] !== undefined) return;
  risposte.scelte[i] = +b.dataset.n;
  if (l.domande.every((_, k) => risposte.scelte[k] !== undefined)) { io.lette[l.id] = true; salva(); }
  aggiorna();
});
