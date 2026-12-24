'use strict';
const CHIAVE = 'studio-pt';
const FILE = ['forza', 'funzionale', 'mobilita', 'flessibilita', 'crossfit', 'hyrox', 'palestra'];
const STATI = { nuovo: 'Nuovo', ripassare: 'Da ripassare', imparato: 'Imparato' };
let BASE, ES = [], PER_ID = {}, VIDEO = {};
const filtri = { zona: '', testo: '', cat: '', muscolo: '', attr: '', liv: '', schema: '', pref: false };
let muscoloScelto = '';
let statoScelto = 'ripassare';

/* ---------- dati personali ---------- */
const vuoti = () => ({ v: 1, pref: {}, note: {}, stato: {}, sr: {}, lette: {}, sessioni: [], visti: [], grande: false });
function pulisci(x) {
  const d = vuoti();
  if (!x || typeof x !== 'object') return d;
  const oggetto = o => o && typeof o === 'object' ? Object.entries(o) : [];
  for (const [k, v] of oggetto(x.pref)) if (v === true) d.pref[k] = true;
  for (const [k, v] of oggetto(x.note)) if (typeof v === 'string') d.note[k] = v;
  for (const [k, v] of oggetto(x.stato)) if (Object.hasOwn(STATI, v)) d.stato[k] = v;
  for (const [k, v] of oggetto(x.sr)) if (v && Number.isInteger(v.b) && v.b >= 0 && v.b <= 5 && Number.isInteger(v.d)) d.sr[k] = { b: v.b, d: v.d };
  for (const [k, v] of oggetto(x.lette)) if (v === true) d.lette[k] = true;
  if (Array.isArray(x.sessioni)) d.sessioni = x.sessioni.slice(0, 200).map(pulisciSessione).filter(Boolean);
  if (Array.isArray(x.visti)) d.visti = x.visti.filter(i => typeof i === 'string').slice(0, 8);
  d.grande = x.grande === true;
  return d;
}
let io = vuoti();
try { io = pulisci(JSON.parse(localStorage.getItem(CHIAVE))); } catch { /* dati illeggibili: si riparte */ }
function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(io)); }
  catch { alert('Non riesco a salvare: memoria piena o bloccata.'); }
}

/* ---------- utilità ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const semplice = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ICONE = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  lista: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  corpo: '<circle cx="12" cy="4" r="2"/><path d="M5 8h14M12 8v7M12 15l-4 6M12 15l4 6"/>',
  carte: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 012 2v12"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  barbell: '<path d="M2 12h20M5 7v10M8 5v14M16 5v14M19 7v10"/>',
  kettle: '<path d="M8 9V6a4 4 0 018 0v3"/><circle cx="12" cy="15" r="6"/>',
  ruota: '<path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/>',
  allunga: '<circle cx="17" cy="5" r="2"/><path d="M3 20h18M6 20l5-7 4-1 2-3M11 13l4 7"/>',
  anelli: '<path d="M7 3v8M17 3v8"/><circle cx="7" cy="16" r="5"/><circle cx="17" cy="16" r="5"/>',
  corsa: '<circle cx="15" cy="4" r="2"/><path d="M5 11l4-3 5 1-3 6 4 3v4M11 15l-3 3H4M14 9l3 4h3"/>',
  cuore: '<path d="M12 20S3 14.5 3 8.5C3 5.5 5 4 7.5 4c2 0 3.500 1 4.500 2.500C13 5 14.500 4 16.500 4 19 4 21 5.500 21 8.500c0 6-9 11.500-9 11.500z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  ok: '<path d="M4 12l5 5L20 6"/>',
  att: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
  su: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  giu: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  matita: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
  indietro: '<path d="M15 5l-7 7 7 7"/>',
  fulmine: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
  luna: '<path d="M20 14a8 8 0 01-10-10 8 8 0 1010 10z"/>',
  ingranaggio: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONE[n]}</svg>`;
const cat = id => BASE.categorie.find(c => c.id === id);
const colore = e => cat(e.cat[0]).colore;
const tagCat = e => e.cat.map(id => { const c = cat(id); return `<span class="tag" style="--c:${c.colore}">${ic(c.icona)}${esc(c.breve)}</span>`; }).join('');
const statoDi = id => io.stato[id] || 'nuovo';

function scheda(e) {
  const v = VIDEO[e.id];
  const mini = DISEGNI.ha(e.id) ? DISEGNI.mini(e) : MANICHINO.ha(e.id) ? MANICHINO.mini(e) : v ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg" alt="" loading="lazy">` : ic(cat(e.cat[0]).icona);
  return `<a class="es" href="#/e/${e.id}" style="--c:${colore(e)}"><span class="mini">${mini}</span><span class="corpo">
    <strong>${esc(e.nome)}</strong><span class="tenue">${esc(e.it)}</span>
    <span class="avvolgi">${tagCat(e)}</span></span>${io.pref[e.id] ? `<span aria-label="Preferito" style="color:#B3261E">${ic('cuore')}</span>` : ''}</a>`;
}
const griglia = (lista, vuoto) => lista.length ? `<div class="griglia">${lista.map(scheda).join('')}</div>` : `<p class="vuoto">${vuoto}</p>`;

/* ---------- viste ---------- */
function vistaHome() {
  const oggi = new Date();
  const giorno = numeroGiorno(oggi);
  const delGiorno = ES[(giorno * 37) % ES.length];
  const ripasso = ES.filter(daRipassareOggi);
  const visti = io.visti.map(i => PER_ID[i]).filter(Boolean).slice(0, 4);
  const progressi = BASE.categorie.map(c => {
    const tutti = ES.filter(e => e.cat.includes(c.id));
    const fatti = tutti.filter(e => statoDi(e.id) === 'imparato').length;
    return `<div style="--c:${c.colore};margin-bottom:12px"><div class="riga tra"><span class="riga" style="color:${c.colore}">${ic(c.icona)}${esc(c.nome)}</span><span class="tenue">${fatti}/${tutti.length}</span></div>
      <div class="barra-p"><i style="width:${tutti.length ? fatti / tutti.length * 100 : 0}%"></i></div></div>`;
  }).join('');
  return `<div class="riga tra"><h1>Studio Esercizi</h1><a class="tasto" href="#/impostazioni" aria-label="Impostazioni e backup">${ic('ingranaggio')}</a></div>
    <h2>Esercizio del giorno</h2>${scheda(delGiorno)}
    <h2>Ripasso di oggi</h2><div class="carta riga tra"><span>${ripasso.length ? ripasso.length + ' carte ti aspettano' : 'Niente in scadenza. Puoi studiare carte nuove.'}</span><button data-avvia="carte" data-tutte>Inizia</button></div>
    <h2>Ultimi visti</h2>${griglia(visti, 'Ancora nessuno.')}
    <h2>Imparati per categoria</h2><div class="carta">${progressi}</div>`;
}

function filtrati() {
  const t = semplice(filtri.testo.trim());
  return ES.filter(e =>
    (!t || semplice(e.nome + ' ' + e.it).includes(t)) &&
    (!filtri.cat || e.cat.includes(filtri.cat)) &&
    (!filtri.zona || e.zona?.includes(filtri.zona)) &&
    (!filtri.muscolo || e.m1.includes(filtri.muscolo) || e.m2.includes(filtri.muscolo)) &&
    (!filtri.attr || e.attr.includes(filtri.attr)) &&
    (!filtri.liv || String(e.liv) === filtri.liv) &&
    (!filtri.schema || e.schema.includes(filtri.schema)) &&
    (!filtri.pref || io.pref[e.id])
  ).sort((a, b) => a.nome.localeCompare(b.nome));
}
function scelta(chiave, etichetta, voci) {
  return `<select data-f="${chiave}" aria-label="${etichetta}"><option value="">${etichetta}: tutti</option>${voci.map(([v, n]) =>
    `<option value="${esc(v)}"${filtri[chiave] === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
}
const conZone = () => filtri.cat === 'mob' || filtri.cat === 'fle';
function zone() {
  if (!conZone()) return '';
  const c = cat(filtri.cat);
  const bottone = ([k, n]) => `<button class="chip" style="--c:${c.colore}" data-zona="${k}" aria-pressed="${filtri.zona === k}">${esc(n)} <b>${ES.filter(e => e.cat.includes(c.id) && e.zona?.includes(k)).length}</b></button>`;
  return `<h2>${ic('corpo')}Zona del corpo</h2><div class="avvolgi">${Object.entries(BASE.zone).filter(([k]) => ES.some(e => e.cat.includes(c.id) && e.zona?.includes(k))).map(bottone).join('')}</div>`;
}
function risultati() {
  const l = filtrati();
  return `<p class="tenue" aria-live="polite">${l.length} esercizi</p>${griglia(l, 'Nessun esercizio. Togli un filtro.')}`;
}
function vistaEsercizi() {
  const attrezzi = [...new Set(ES.flatMap(e => e.attr))].sort().map(a => [a, a]);
  return `<h1>Esercizi</h1>
    <a class="carta riga tra" href="#/famiglie" style="margin-bottom:12px"><span class="riga">${ic('lista')}<span><b>Famiglie</b><br><span class="tenue">Addome, gambe, petto, schiena, braccia</span></span></span><b>${FAM.famiglie.length}</b></a>
    <input class="cerca" type="search" placeholder="Cerca in inglese o italiano" aria-label="Cerca" value="${esc(filtri.testo)}">
    <div class="avvolgi">${BASE.categorie.map(c => `<button class="chip" style="--c:${c.colore}" data-cat="${c.id}" aria-pressed="${filtri.cat === c.id}">${ic(c.icona)}${esc(c.breve)}</button>`).join('')}
    <button data-pref aria-pressed="${filtri.pref}">${ic('cuore')} Preferiti</button></div>
    ${zone()}
    <div class="filtri">${scelta('muscolo', 'Muscolo', Object.entries(BASE.muscoli))}${scelta('attr', 'Attrezzo', attrezzi)}
    ${scelta('liv', 'Livello', Object.entries(BASE.livelli))}${scelta('schema', 'Schema', Object.entries(BASE.schemi))}</div>
    <button data-azzera>Togli i filtri</button><div id="risultati" style="margin-top:12px">${risultati()}</div>`;
}

function collegato(valore, icona, etichetta) {
  if (!valore) return '';
  const e = PER_ID[valore];
  const corpo = `<span class="riga">${ic(icona)}<span><span class="tenue">${etichetta}</span><br>${esc(e ? e.nome : valore)}</span></span>`;
  return e ? `<a class="carta" href="#/e/${e.id}" style="display:block;border:1px solid ${colore(e)}">${corpo}</a>` : `<div class="carta">${corpo}</div>`;
}
// Approfondimento tecnico: solo negli esercizi che hanno il campo "tecnica".
function boxTecnica(e) {
  const t = e.tecnica;
  if (!t) return '';
  return `<h2>${ic('lista')}Approfondimento: ${esc(t.titolo)}</h2><p class="tenue">${esc(t.intro)}</p>
    <div class="confronto">${t.scelte.map(s => `<div class="carta"><p><b>${esc(s.nome)}</b></p><ul class="lista">${s.punti.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="carta idea"><p>${esc(t.nota)}</p></div>
    ${t.fonti.map(([n, u]) => `<a class="tenue" style="display:block;text-decoration:underline" target="_blank" rel="noopener" href="${esc(u)}">${esc(n)}</a>`).join('')}`;
}
function vistaScheda(e) {
  const v = VIDEO[e.id];
  const video = v ? `<div class="video" data-video="${esc(v.id)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg" alt="">
      <button data-play aria-label="Guarda il video"><span>${ic('play')}</span></button></div>
      <p class="tenue">${esc(v.canale)} · <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}">Apri su YouTube</a></p>`
    : '<div class="carta tenue">Video non ancora disponibile.</div>';
  const muscoli = l => l.map(m => esc(BASE.muscoli[m])).join(', ') || '—';
  const punto = (icona, cls, html) => `<li><span class="${cls}">${ic(icona)}</span><span>${html}</span></li>`;
  return `<div style="--c:${colore(e)}">
    <div class="riga tra"><button data-indietro aria-label="Indietro">${ic('indietro')}</button>
      <button data-cuore="${e.id}" aria-pressed="${!!io.pref[e.id]}">${ic('cuore')} Preferito</button></div>
    <h1 style="margin-top:12px">${esc(e.nome)}</h1><p class="tenue">${esc(e.it)}</p>
    ${DISEGNI.ha(e.id) ? DISEGNI.scheda(e) : MANICHINO.ha(e.id) ? `${MANICHINO.scheda(e)}<p class="tenue">Rosso: lavora di più. Giallo: aiuta.</p>` : video}
    <div class="avvolgi">${tagCat(e)}<span class="tag neutro">${esc(BASE.livelli[e.liv])}</span>
      ${e.prep ? '<span class="tag neutro">Preparazione Hyrox (non è in gara)</span>' : ''}
      ${e.sotto && e.cat.includes('cf') ? `<span class="tag neutro">${esc(BASE.sottocategorie[e.sotto])}</span>` : ''}
      ${e.attr.map(a => `<span class="tag neutro">${esc(a)}</span>`).join('')}
      ${(e.zona || []).map(z => `<span class="tag neutro">${esc(BASE.zone[z])}</span>`).join('')}
      ${e.schema.map(s => `<span class="tag neutro">${esc(BASE.schemi[s])}</span>`).join('')}</div>
    ${boxFamiglia(e)}
    <h2>Come sto?</h2><div class="avvolgi">${Object.entries(STATI).map(([k, n]) => `<button data-stato="${k}" data-id="${e.id}" aria-pressed="${statoDi(e.id) === k}">${n}</button>`).join('')}</div>
    <h2>${ic('corpo')}Muscoli</h2><div class="carta">${figura(e.m1, e.m2, false, BASE.muscoli)}
      <p><span class="pallino" style="background:#E0453A"></span><b>Principali:</b> ${muscoli(e.m1)}</p>
      <p><span class="pallino" style="background:#F2B705"></span><b>Secondari:</b> ${muscoli(e.m2)}</p></div>
    <h2>${ic('lista')}Passo per passo</h2><ol class="passi">${e.passi.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    ${boxTecnica(e)}
    <h2>${ic('ok')}3 punti chiave</h2><div class="carta"><ul class="lista">${e.punti.map(p => punto('ok', 'ok', esc(p))).join('')}</ul></div>
    <h2>${ic('att')}3 errori comuni</h2><div class="carta"><ul class="lista">${e.errori.map(([er, c]) => punto('att', 'att', `<b>${esc(er)}</b><br><span class="ok">→ ${esc(c)}</span>`)).join('')}</ul></div>
    <h2>Più facile e più difficile</h2><div class="griglia">${collegato(e.facile, 'giu', 'Più facile')}${collegato(e.difficile, 'su', 'Più difficile')}</div>
    <h2>${ic('timer')}Serie e tempi indicativi</h2><div class="carta">${e.dosi.map(([o, t]) => `<p><b>${esc(o)}:</b> ${esc(t)}</p>`).join('')}</div>
    ${e.standard ? `<h2>Standard ufficiale</h2><div class="carta"><p>${esc(e.standard.testo)}</p><a class="tenue" style="text-decoration:underline" target="_blank" rel="noopener" href="${esc(e.standard.fonte)}">Fonte CrossFit</a></div>` : ''}
    <h2>${ic('att')}Precauzioni</h2><div class="carta" style="border:2px solid #7A5A00"><ul class="lista">${e.prec.map(p => punto('att', 'att', esc(p))).join('')}</ul></div>
    ${(DISEGNI.ha(e.id) || MANICHINO.ha(e.id)) && v ? `<details class="vedi-video"><summary>${ic('play')}Guarda il video</summary>${video}</details>` : ''}
    <h2>${ic('matita')}Le mie note</h2><textarea data-nota="${e.id}" aria-label="Le mie note" placeholder="Scrivi qui. Si salva da solo.">${esc(io.note[e.id] || '')}</textarea></div>`;
}

function vistaCorpo() {
  const m = muscoloScelto;
  const lista = (ruolo) => ES.filter(e => e[ruolo].includes(m));
  return `<h1>Corpo</h1><p class="tenue">Tocca un muscolo.</p>
    <div class="carta">${figura(m ? [m] : [], [], true, BASE.muscoli)}</div>
    <div class="avvolgi">${Object.entries(BASE.muscoli).map(([k, n]) => `<button data-muscolo="${k}" data-m="${k}" aria-pressed="${k === m}">${esc(n)}</button>`).join('')}</div>
    ${m ? `<div id="scelto"><h2>${esc(BASE.muscoli[m])}: muscolo principale</h2>${griglia(lista('m1'), 'Nessuno.')}
      <h2>Muscolo secondario</h2>${griglia(lista('m2'), 'Nessuno.')}</div>` : ''}`;
}

function vistaImpostazioni() {
  return `<div class="riga"><a class="tasto" href="#/home" aria-label="Indietro">${ic('indietro')}</a><h1>Impostazioni</h1></div>
    <h2>Lettura</h2><button data-grande aria-pressed="${io.grande}">Testo più grande</button>
    <h2>Crediti</h2><p class="tenue">Disegni degli esercizi: <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://github.com/everkinetic/data">Everkinetic</a>, licenza <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a>. Ritagliati.</p>
    <h2>Backup</h2><div class="carta"><p>Note, preferiti e progressi stanno solo su questo dispositivo. Salva un backup ogni tanto.</p>
    <div class="avvolgi" style="margin-top:12px"><button data-esporta>Esporta backup</button>
    <button data-importa>Importa backup</button><input type="file" accept="application/json,.json" id="file" hidden></div>
    <p id="esito" class="tenue" aria-live="polite"></p></div>`;
}

/* ---------- navigazione ---------- */
const SEZIONI = [['home', 'Home', 'home'], ['esercizi', 'Esercizi', 'lista'], ['corpo', 'Corpo', 'corpo'], ['studio', 'Studio', 'carte'], ['allena', 'Allena', 'timer']];
const vista = document.getElementById('vista');
const posizioni = {};
let attuale = '';

function disegna() {
  const [, sez = 'home', id] = location.hash.split('/');
  const e = sez === 'e' && Object.hasOwn(PER_ID, id) ? PER_ID[id] : null;
  if (e) { io.visti = [e.id, ...io.visti.filter(x => x !== e.id)].slice(0, 8); salva(); }
  const viste = { home: vistaHome, esercizi: vistaEsercizi, corpo: vistaCorpo, studio: vistaStudio, carte: vistaCarte, quiz: vistaQuiz, allena: vistaAllena, sessione: vistaSessione, timer: vistaTimer, teoria: vistaTeoria, lezione: () => vistaLezione(id), impostazioni: vistaImpostazioni, famiglie: vistaFamiglie, famiglia: () => vistaFamiglia(id) };
  vista.innerHTML = e ? vistaScheda(e) : (viste[sez] || vistaHome)();
  document.getElementById('barra').innerHTML = SEZIONI.map(([k, n, i]) =>
    `<a href="#/${k}"${(e || sez.startsWith('famigli') ? 'esercizi' : ['carte', 'quiz', 'teoria', 'lezione'].includes(sez) ? 'studio' : sez === 'sessione' || sez === 'timer' ? 'allena' : sez) === k ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span></a>`).join('');
}
function cambia() {
  posizioni[attuale] = window.scrollY;
  attuale = location.hash;
  disegna();
  window.scrollTo(0, /^#\/(e|carte|quiz|sessione|timer|lezione|famiglia)/.test(location.hash) ? 0 : posizioni[attuale] || 0);
}
// Ridisegna la pagina restando nello stesso punto.
function aggiorna() { const y = window.scrollY; disegna(); window.scrollTo(0, y); }

/* ---------- azioni ---------- */
function scegliMuscolo(m) {
  muscoloScelto = m;
  aggiorna();
  document.getElementById('scelto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function esporta() {
  const nome = `backup-studio-pt-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(io, null, 1)], nome, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file] }); } catch { /* annullato */ }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function importa(file) {
  const esito = document.getElementById('esito');
  try {
    const x = JSON.parse(await file.text());
    if (!x || x.v !== 1) throw new Error();
    if (!confirm('Sostituire i dati di questo dispositivo con il backup?')) return;
    io = pulisci(x); salva(); applicaTesto(); aggiorna();
    document.getElementById('esito').textContent = 'Backup importato.';
  } catch { esito.textContent = 'Questo file non è un backup valido.'; }
}
const applicaTesto = () => document.documentElement.classList.toggle('grande', io.grande);

vista.addEventListener('click', ev => {
  const b = ev.target.closest('button, [data-m]');
  if (!b) return;
  const d = b.dataset;
  if ('play' in d) {
    const box = b.closest('.video');
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.video)}?autoplay=1&playsinline=1&rel=0" title="Video dimostrativo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  } else if ('indietro' in d) { history.length > 1 ? history.back() : (location.hash = '#/esercizi'); }
  else if (d.cuore) { io.pref[d.cuore] ? delete io.pref[d.cuore] : (io.pref[d.cuore] = true); salva(); b.setAttribute('aria-pressed', !!io.pref[d.cuore]); }
  else if (d.stato) {
    impostaStato(d.id, d.stato);
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  } else if (d.cat) { filtri.cat = filtri.cat === d.cat ? '' : d.cat; filtri.zona = ''; aggiorna(); }
  else if (d.zona) { filtri.zona = filtri.zona === d.zona ? '' : d.zona; aggiorna(); }
  else if ('pref' in d) { filtri.pref = !filtri.pref; aggiorna(); }
  else if ('azzera' in d) { Object.assign(filtri, { zona: '', testo: '', cat: '', muscolo: '', attr: '', liv: '', schema: '', pref: false }); aggiorna(); }
  else if (d.m) scegliMuscolo(d.m);
  else if (d.avvia) {
    if ('tutte' in d) categoriaStudio = '';
    d.avvia === 'quiz' ? avviaQuiz(d.modo) : avviaCarte();
    const meta = '#/' + d.avvia;
    location.hash === meta ? (disegna(), window.scrollTo(0, 0)) : (location.hash = meta);
  }
  else if ('gira' in d) { carte.girata = true; aggiorna(); }
  else if (d.voto) { rispondiCarta(Number(d.voto)); disegna(); window.scrollTo(0, 0); }
  else if (d.risposta) { rispondiQuiz(Number(d.risposta)); aggiorna(); }
  else if ('avanti' in d) { quiz.i++; quiz.risposta = null; disegna(); window.scrollTo(0, 0); }
  else if (d.gruppo) { statoScelto = d.gruppo; aggiorna(); document.getElementById('scelto').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if ('grande' in d) { io.grande = !io.grande; salva(); applicaTesto(); aggiorna(); }
  else if ('esporta' in d) esporta();
  else if ('importa' in d) document.getElementById('file').click();
});
vista.addEventListener('keydown', ev => {
  const g = ev.target.closest('g[data-m]');
  if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); scegliMuscolo(g.dataset.m); }
});
vista.addEventListener('input', ev => {
  const t = ev.target;
  if (t.type === 'search') { filtri.testo = t.value; document.getElementById('risultati').innerHTML = risultati(); }
  else if (t.dataset.nota) { t.value.trim() ? (io.note[t.dataset.nota] = t.value) : delete io.note[t.dataset.nota]; salva(); }
});
vista.addEventListener('change', ev => {
  const t = ev.target;
  if ('studioCat' in t.dataset) { categoriaStudio = t.value; aggiorna(); }
  else if (t.dataset.f) { filtri[t.dataset.f] = t.value; document.getElementById('risultati').innerHTML = risultati(); }
  else if (t.id === 'file' && t.files[0]) importa(t.files[0]);
});

/* ---------- avvio ---------- */
(async function () {
  const leggi = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); };
  try {
    const [base, video, teoria, famiglie, ...gruppi] = await Promise.all([leggi('data/base.json'), leggi('data/video.json'), leggi('data/teoria.json'), leggi('data/famiglie.json'), ...FILE.map(f => leggi(`data/esercizi-${f}.json`))]);
    BASE = base; VIDEO = video; TEORIA = teoria; FAM = famiglie; ES = gruppi.flat();
    ES.forEach(e => { PER_ID[e.id] = e; });
  } catch (err) {
    vista.innerHTML = `<p class="vuoto">Non riesco a leggere i dati (${esc(err.message)}). Ricarica la pagina.</p>`;
    return;
  }
  applicaTesto();
  window.addEventListener('hashchange', cambia);
  attuale = location.hash;
  disegna();
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
