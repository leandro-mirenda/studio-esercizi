// Figura del corpo originale: si disegna la metà sinistra e si specchia.
(function () {
  const BASE = '<circle class="base" cx="60" cy="20" r="14"/>' +
    '<path class="base" d="M53 32h14l1 9 18 5q10 4 11 16l7 40 6 24q1 8-5 9t-8-7l-8-27-8-20-2 24 5 22q2 26-3 47l-2 30 1 40 5 10H64l-2-52-2-44-2 44-2 52H39l5-10 1-40-2-30q-5-21-3-47l5-22-2-24-8 20-8 27q-2 8-8 7t-5-9l6-24 7-40q1-12 11-16l18-5z"/>';

  const FRONTE = {
    collo: 'M54 33h6v12l-8-4z',
    trapezio: 'M52 40l8 5-18 3z',
    deltoidi: 'M41 47q-12 1-13 17l1 8 9-9 8-14z',
    pettorali: 'M59 49l-12 1-8 15q3 11 20 7z',
    bicipiti: 'M29 74l9-8 1 13-7 19-7-2z',
    avambracci: 'M24 100l8 2-5 24-6 1z',
    addome: 'M50 76h9v45h-6l-4-14z',
    obliqui: 'M41 74l8 3-1 30 3 14-8-6 2-18z',
    flessori: 'M43 118l14 12 2 10-17-14z',
    quadricipiti: 'M42 130l12 11 2 24-4 28h-7q-6-32-3-63z',
    adduttori: 'M54 139l5 6-2 30-2-11z',
    tibiali: 'M45 202h6l1 20-3 28-3-20z',
    polpacci: 'M54 204q5 13 1 27l-2-6z'
  };
  const RETRO = {
    collo: 'M54 32h6v9h-7z',
    trapezio: 'M59 40l-6 2-11 6 12 5 5 30z',
    deltoidi: 'M40 49q-11 2-12 17l1 7 9-8 6-11z',
    cuffia: 'M45 53l11 3 1 13-13-2-4-4z',
    tricipiti: 'M29 74l9-9 2 14-8 20-7-3z',
    avambracci: 'M24 99l8 2-5 25-6 1z',
    dorsali: 'M41 68l17 4 1 25-10 9-6-18z',
    lombari: 'M50 108l9-8v20h-10z',
    glutei: 'M43 121h16v24q-10 8-18-1z',
    femorali: 'M42 148q9 6 16 1l-4 45h-9q-5-23-3-46z',
    adduttori: 'M59 150v18l-3 8z',
    polpacci: 'M45 199q9-4 11 3 2 17-4 27h-3q-6-13-4-30z'
  };

  window.figura = function (primari, secondari, cliccabile, nomi) {
    const uno = (forme, titolo) => {
      let s = '';
      for (const [id, d] of Object.entries(forme)) {
        const cls = 'm' + (primari.includes(id) ? ' p1' : secondari.includes(id) ? ' p2' : '');
        const attr = cliccabile ? ` role="button" tabindex="0" aria-label="${nomi[id]}"` : '';
        s += `<g data-m="${id}"${attr}><title>${nomi[id]}</title><path class="${cls}" d="${d}"/><path class="${cls}" d="${d}" transform="matrix(-1 0 0 1 120 0)"/></g>`;
      }
      return `<div><svg viewBox="12 4 96 268" role="${cliccabile ? 'group' : 'img'}" aria-label="Figura ${titolo}">${BASE}${s}</svg><div class="tenue">${titolo}</div></div>`;
    };
    return `<div class="figure">${uno(FRONTE, 'Fronte')}${uno(RETRO, 'Retro')}</div>`;
  };
})();
