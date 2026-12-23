// Fase 3: sessioni di allenamento e timer AMRAP, EMOM, For Time, Tabata.
const PRONTI = 10; // secondi di preparazione prima di partire
const TIPI = {
  amrap: { nome: 'AMRAP', spiega: 'Più giri possibile nel tempo dato.', campi: [['min', 'Minuti', 1, 120]] },
  emom: { nome: 'EMOM', spiega: 'Un esercizio a ogni intervallo, a turno.', campi: [['giri', 'Intervalli', 1, 120], ['int', 'Secondi per intervallo', 15, 600]] },
  fortime: { nome: 'For Time', spiega: 'Finisci il lavoro nel minor tempo.', campi: [['giri', 'Giri da fare', 1, 50], ['min', 'Tempo massimo (minuti)', 1, 180]] },
  tabata: { nome: 'Tabata', spiega: 'Lavoro e riposo alternati.', campi: [['lavoro', 'Secondi di lavoro', 5, 600], ['riposo', 'Secondi di riposo', 0, 600], ['giri', 'Intervalli', 1, 60]] }
};
const PREDEFINITI = { amrap: { min: 12 }, emom: { giri: 10, int: 60 }, fortime: { giri: 3, min: 20 }, tabata: { lavoro: 20, riposo: 10, giri: 8 } };

let bozza = null; // sessione che sto scrivendo
let timer = null; // { s, via, passato, contati, fine, ultimoSegnale }
let orologio = null, audio = null, schermo = null;

const intero = (v, min, max, base) => Number.isFinite(+v) && v !== '' ? Math.min(max, Math.max(min, Math.round(+v))) : base;
function pulisciSessione(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(TIPI, x.tipo)) return null;
  const s = { id: typeof x.id === 'string' && /^[a-z0-9]+$/.test(x.id) ? x.id : Date.now().toString(36), nome: String(x.nome || '').slice(0, 60), tipo: x.tipo, es: [] };
  for (const [k, , min, max] of TIPI[s.tipo].campi) s[k] = intero(x[k], min, max, PREDEFINITI[s.tipo][k]);
  if (Array.isArray(x.es)) s.es = x.es.filter(v => v && typeof v.id === 'string').slice(0, 30).map(v => ({ id: v.id, q: String(v.q || '').slice(0, 30) }));
  return s;
}
const nuovaSessione = tipo => ({ id: Date.now().toString(36), nome: '', tipo, es: [], ...PREDEFINITI[tipo] });
const orario = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const durata = s => s.tipo === 'amrap' || s.tipo === 'fortime' ? s.min * 60 : s.tipo === 'emom' ? s.giri * s.int : s.giri * s.lavoro + (s.giri - 1) * s.riposo;
const riassunto = s => ({
  amrap: () => `${s.min} minuti`, emom: () => `${s.giri} × ${s.int} s`,
  fortime: () => `${s.giri} giri, max ${s.min} min`, tabata: () => `${s.giri} × ${s.lavoro}/${s.riposo} s`
})[s.tipo]();

/* Dove siamo, dopo "t" secondi dall'avvio (preparazione compresa). */
function fase(s, t) {
  if (t < PRONTI) return { nome: 'pronti', mostra: Math.ceil(PRONTI - t), giro: 1, indice: 0 };
  const x = t - PRONTI, totale = durata(s);
  if (x >= totale) return { nome: 'fine', mostra: s.tipo === 'fortime' ? totale : 0, giro: s.giri || 1, indice: 0 };
  if (s.tipo === 'amrap') return { nome: 'lavoro', mostra: Math.ceil(totale - x), giro: 1, indice: 0 };
  if (s.tipo === 'fortime') return { nome: 'lavoro', mostra: Math.floor(x), giro: 1, indice: 0 };
  if (s.tipo === 'emom') { const i = Math.floor(x / s.int); return { nome: 'lavoro', mostra: Math.ceil(s.int - x % s.int), giro: i + 1, indice: i }; }
  const blocco = s.lavoro + s.riposo, i = Math.floor(x / blocco), dentro = x - i * blocco;
  return dentro < s.lavoro
    ? { nome: 'lavoro', mostra: Math.ceil(s.lavoro - dentro), giro: i + 1, indice: i }
    : { nome: 'riposo', mostra: Math.ceil(blocco - dentro), giro: i + 1, indice: i + 1 };
}

/* ---------- suono e schermo acceso ---------- */
function preparaAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch { audio = null; }
}
function bip(hz, secondi) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = hz; g.gain.value = 0.3;
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + secondi);
}
async function tieniAcceso(si) {
  try {
    if (si && !schermo) { schermo = await navigator.wakeLock?.request('screen'); schermo?.addEventListener('release', () => { schermo = null; }); }
    else if (!si) { await schermo?.release(); schermo = null; }
  } catch { schermo = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && timer?.via) tieniAcceso(true); });

/* ---------- motore del timer ---------- */
const trascorso = () => timer.passato + (timer.via ? (Date.now() - timer.via) / 1000 : 0);
function ferma() { if (timer?.via) { timer.passato = trascorso(); timer.via = null; } clearInterval(orologio); tieniAcceso(false); }
function parti() {
  preparaAudio(); tieniAcceso(true);
  timer.via = Date.now();
  clearInterval(orologio);
  orologio = setInterval(battito, 200);
  battito();
}
function battito() {
  const f = fase(timer.s, trascorso());
  // Un segnale per ogni cambio e per gli ultimi 3 secondi.
  const chiave = `${f.nome}-${f.giro}-${f.mostra <= 3 && f.nome !== 'fine' && timer.s.tipo !== 'fortime' ? f.mostra : ''}`;
  if (chiave !== timer.ultimoSegnale) {
    if (f.nome === 'fine') bip(520, 1.2);
    else if (chiave.endsWith('-')) bip(880, 0.4);
    else bip(660, 0.12);
    timer.ultimoSegnale = chiave;
  }
  if (f.nome === 'fine' && !timer.fine) { timer.fine = true; ferma(); }
  aggiornaTimer();
}

/* ---------- viste ---------- */
const nomeEs = v => PER_ID[v.id]?.nome || v.id;
const rigaEs = v => `${v.q ? `<b>${esc(v.q)}</b> ` : ''}${esc(nomeEs(v))}`;

function vistaAllena() {
  const attivo = timer && !timer.fine && (timer.via || timer.passato);
  return `<h1>Allenamenti</h1>
    ${attivo ? `<a class="carta riga tra" href="#/timer" style="border:2px solid #2ED9A8"><span>Timer in corso: ${esc(timer.s.nome || TIPI[timer.s.tipo].nome)}</span><b>Apri</b></a>` : ''}
    <h2>Nuova sessione</h2><div class="azioni">${Object.entries(TIPI).map(([k, t]) => `<button data-al="nuova" data-tipo="${k}">${ic('timer')}<span>${t.nome}<br><small>${t.spiega}</small></span></button>`).join('')}</div>
    <h2>Le mie sessioni</h2>${io.sessioni.length ? io.sessioni.map(s => `<div class="carta"><div class="riga tra"><b>${esc(s.nome || TIPI[s.tipo].nome)}</b><span class="tag neutro">${TIPI[s.tipo].nome}</span></div>
      <p class="tenue">${riassunto(s)}</p><p>${s.es.map(rigaEs).join(' · ') || 'Solo timer'}</p>
      <div class="avvolgi" style="margin-top:10px"><button data-al="avvia" data-id="${s.id}" class="verde">${ic('play')} Avvia</button>
      <button data-al="modifica" data-id="${s.id}">${ic('matita')} Modifica</button><button data-al="elimina" data-id="${s.id}">Elimina</button></div></div>`).join('')
    : '<p class="vuoto">Nessuna sessione salvata.</p>'}`;
}

function vistaSessione() {
  if (!bozza) return `${testata('Sessione')}<p class="vuoto">Parti da Allenamenti.</p>`;
  const t = TIPI[bozza.tipo];
  const ordinati = [...ES].sort((a, b) => a.nome.localeCompare(b.nome));
  const gruppo = (titolo, l) => l.length ? `<optgroup label="${titolo}">${l.map(e => `<option value="${e.id}">${esc(e.nome)}</option>`).join('')}</optgroup>` : '';
  return `<div class="riga"><a class="tasto" href="#/allena" aria-label="Indietro">${ic('indietro')}</a><h1>${t.nome}</h1></div>
    <p class="tenue">${t.spiega}</p>
    <label>Nome<input class="cerca" data-campo="nome" maxlength="60" value="${esc(bozza.nome)}" placeholder="Es. Allenamento del lunedì"></label>
    <div class="filtri">${t.campi.map(([k, n, min, max]) => `<label>${n}<input class="cerca" type="number" inputmode="numeric" data-campo="${k}" min="${min}" max="${max}" value="${bozza[k]}"></label>`).join('')}</div>
    <h2>Esercizi</h2>
    ${bozza.es.map((v, i) => `<div class="carta riga"><input class="quanto" data-q="${i}" maxlength="30" value="${esc(v.q)}" placeholder="10 rip" aria-label="Quantità per ${esc(nomeEs(v))}">
      <span style="flex:1">${esc(nomeEs(v))}</span><button data-al="togli" data-i="${i}" aria-label="Togli ${esc(nomeEs(v))}">✕</button></div>`).join('')}
    <select data-aggiungi aria-label="Aggiungi un esercizio"><option value="">+ Aggiungi un esercizio</option>
      ${gruppo('Preferiti', ordinati.filter(e => io.pref[e.id]))}${gruppo('Tutti', ordinati.filter(e => !io.pref[e.id]))}</select>
    <div class="avvolgi" style="margin-top:20px"><button data-al="salva">Salva</button><button data-al="salva-avvia" class="verde">${ic('play')} Salva e avvia</button></div>`;
}

const NOMI_FASE = { pronti: 'Preparati', lavoro: 'Lavoro', riposo: 'Riposo', fine: 'Finito' };
function adesso(f) {
  const s = timer.s;
  if (!s.es.length) return '';
  if (s.tipo === 'emom' || s.tipo === 'tabata') {
    if (f.nome === 'fine') return '';
    const v = s.es[f.indice % s.es.length];
    return `<div class="carta adesso"><span class="tenue">${f.nome === 'lavoro' ? 'Ora' : 'Prossimo'}</span><p>${rigaEs(v)}</p></div>`;
  }
  return `<div class="carta"><ul class="lista">${s.es.map(v => `<li><span>•</span><span>${rigaEs(v)}</span></li>`).join('')}</ul></div>`;
}
function contenutoTimer() {
  const s = timer.s, t = trascorso(), f = fase(s, t);
  const finito = timer.fine;
  // For Time chiuso a mano: mostra il tempo impiegato.
  const mostra = finito && s.tipo === 'fortime' ? Math.min(Math.floor(Math.max(0, t - PRONTI)), durata(s)) : f.mostra;
  const nome = finito ? 'fine' : f.nome;
  const giri = s.tipo === 'emom' || s.tipo === 'tabata' ? `Intervallo ${Math.min(f.giro, s.giri)} di ${s.giri}` : s.tipo === 'fortime' ? `${timer.contati} di ${s.giri} giri` : `${timer.contati} giri fatti`;
  return `<div class="quadrante ${nome}"><p>${NOMI_FASE[nome]}</p><div class="cifre">${orario(mostra)}</div><p>${giri}</p></div>
    <div class="avvolgi centro">
      ${finito ? '' : timer.via ? '<button data-al="pausa" class="grande-t">Pausa</button>' : `<button data-al="parti" class="grande-t verde">${ic('play')} ${timer.passato ? 'Riprendi' : 'Avvia'}</button>`}
      ${!finito && f.nome === 'lavoro' && (s.tipo === 'amrap' || s.tipo === 'fortime') ? '<button data-al="giro" class="grande-t">+1 giro</button>' : ''}
      ${!finito && f.nome === 'lavoro' && s.tipo === 'fortime' ? '<button data-al="finito" class="grande-t">Ho finito</button>' : ''}
      <button data-al="azzera">Azzera</button></div>
    ${adesso(finito ? { ...f, nome: 'fine' } : f)}`;
}
function vistaTimer() {
  if (!timer) return `${testata('Timer')}<p class="vuoto">Parti da Allenamenti.</p>`;
  return `<div class="riga"><a class="tasto" href="#/allena" aria-label="Indietro">${ic('indietro')}</a><h1>${esc(timer.s.nome || TIPI[timer.s.tipo].nome)}</h1></div>
    <p class="tenue">${TIPI[timer.s.tipo].nome} · ${riassunto(timer.s)}</p><div id="timer">${contenutoTimer()}</div>`;
}
// Ridisegna solo quando cambia qualcosa, per non rubare il tocco ai tasti.
let ultimoHtml = '';
function aggiornaTimer() {
  const box = document.getElementById('timer');
  if (!box || !timer) return;
  const html = contenutoTimer();
  if (html !== ultimoHtml || !box.dataset.pronto) { box.innerHTML = html; box.dataset.pronto = '1'; ultimoHtml = html; }
}

/* ---------- azioni ---------- */
const vaiA = hash => { location.hash === hash ? aggiorna() : (location.hash = hash); };
function avviaSessione(s) {
  if (timer && !timer.fine && (timer.via || timer.passato) && !confirm('C\'è un timer in corso. Lo chiudo?')) return;
  ferma();
  timer = { s: structuredClone(s), via: null, passato: 0, contati: 0, fine: false, ultimoSegnale: '' };
  vaiA('#/timer');
}
function salvaBozza() {
  const s = pulisciSessione(bozza);
  const i = io.sessioni.findIndex(x => x.id === s.id);
  i < 0 ? io.sessioni.unshift(s) : (io.sessioni[i] = s);
  salva();
  return s;
}
const AZIONI = {
  nuova: d => { bozza = nuovaSessione(d.tipo); vaiA('#/sessione'); },
  modifica: d => { bozza = structuredClone(io.sessioni.find(s => s.id === d.id)); vaiA('#/sessione'); },
  elimina: d => { if (confirm('Eliminare questa sessione?')) { io.sessioni = io.sessioni.filter(s => s.id !== d.id); salva(); aggiorna(); } },
  avvia: d => avviaSessione(io.sessioni.find(s => s.id === d.id)),
  togli: d => { bozza.es.splice(+d.i, 1); aggiorna(); },
  salva: () => { salvaBozza(); vaiA('#/allena'); },
  'salva-avvia': () => avviaSessione(salvaBozza()),
  parti: () => { parti(); },
  pausa: () => { ferma(); aggiornaTimer(); },
  giro: () => { timer.contati++; if (timer.s.tipo === 'fortime' && timer.contati >= timer.s.giri) AZIONI.finito(); else aggiornaTimer(); },
  finito: () => { ferma(); timer.fine = true; bip(520, 1.2); aggiornaTimer(); },
  azzera: () => { if (!timer.passato && !timer.via || timer.fine || confirm('Azzerare il timer?')) { ferma(); Object.assign(timer, { passato: 0, contati: 0, fine: false, ultimoSegnale: '' }); aggiornaTimer(); } }
};

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-al]');
  if (b) AZIONI[b.dataset.al](b.dataset);
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (!bozza) return;
  if (t.dataset.campo) bozza[t.dataset.campo] = t.value;
  else if (t.dataset.q) bozza.es[+t.dataset.q].q = t.value;
});
document.addEventListener('change', ev => {
  if ('aggiungi' in ev.target.dataset && ev.target.value && bozza) { bozza.es.push({ id: ev.target.value, q: '' }); aggiorna(); }
});
