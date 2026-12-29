// 🎨 Atelier (22 dec. 2026): ce au în comun Planificarea și paginile de lucru ale liderilor, în aspectul ales de proprietar:
// iconițele desenate cu linie și ilustrația din antet. Doar desen: nimic de aici nu ține date și nu schimbă vreo comandă.
export const paths = { brand: 'M3 10v4M7 6v12M11 3v18M15 7v10M19 5v14M23 10v4', search: 'M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0', note: 'M5 3h10l4 4v14H5z M14 3v6h5 M9 13h6 M9 17h4', task: 'M20 11v9H4V4h11 M9 10l3 3 9-10', event: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 14h2 M14 14h2 M8 17h2', goal: 'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12L22 2 M17 2v5h5', idea: 'M9 18h6 M10 21h4 M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7z', feedback: 'M3 4h18v13H9l-5 4v-4H3z M8 9h8 M8 12h5', plus: 'M4 12h16M12 4v16', check: 'M4 12l5 5L20 6', head: 'M5 4v16M19 4v16M5 12h14', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', more: 'M5 12h.2M12 12h.2M19 12h.2', drag: 'M9 5h.2M15 5h.2M9 12h.2M15 12h.2M9 19h.2M15 19h.2', close: 'M5 5l14 14 M5 19L19 5', print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z', menu: 'M3 6h18M3 12h18M3 18h18', doc: 'M3 4h7l2 3h9v13H3z', all: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' };

// places of Planificare (the menu by domains), drawn in the same line style
Object.assign(paths, {
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  month: 'M3 5h18v16H3z M3 10h18 M9 10v11 M15 10v11 M7 3v4 M17 3v4',
  music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  teams: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  heart: 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z',
  person: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  home: 'M3 11l9-8 9 8 M5 10v10h14V10 M10 20v-6h4v6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  bars: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  dept: 'M4 20V4h12v16 M2 20h20 M16 10h5v10 M8 8h4 M8 12h4 M9 20v-4h2v4',
  year: 'M3 5h18v14H3z M3 10h18 M8 5v14 M13 5v14 M18 5v14',
  mentor: 'M11 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 21v-2a6 6 0 0 1 12 0v2 M15 5a4 4 0 0 1 0 8 M17 15q5 1 5 6',
});
export const icon = k => '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="' + (['more', 'drag'].includes(k) ? 3 : 1.75) + '" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>';

let landN = 0;
export function landscape() {
  const n = ++landN, sky = 'atSky' + n, fog = 'atFog' + n;   // its own ids: two landscapes on a page (one of them hidden) must not share a gradient
  const stars = Array.from({ length: 26 }, (_, i) => '<circle cx="' + (300 + (i * 137) % 490) + '" cy="' + (8 + (i * 53) % 78) + '" r="' + (i % 3 ? .9 : 1.4) + '"/>').join('');
  return `<svg class="land" viewBox="0 0 800 180" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${sky}" x2="0" y2="1"><stop class="sky-a" stop-color="#cedaf7"/><stop class="sky-b" offset="1" stop-color="#ffe4d5"/></linearGradient><linearGradient id="${fog}"><stop class="fog" stop-color="#eef2ff"/><stop class="fog" offset=".48" stop-color="#eef2ff" stop-opacity=".96"/><stop class="fog" offset=".88" stop-color="#eef2ff" stop-opacity="0"/></linearGradient></defs><path fill="url(#${sky})" d="M0 0H800V180H0Z"/><g class="stars" fill="#fff" opacity="0">${stars}</g><circle class="sun" cx="665" cy="58" r="26" fill="#fff5df"/><g class="hills"><path fill="#abbce6" d="M250 145L540 75 577 83 630 62 691 91 742 66 800 74V180H250Z"/><path fill="#889bd0" d="M330 170L542 100 610 117 690 87 732 97 800 65V180H330Z"/><path fill="#5c74ac" d="M400 175L570 130 646 149 742 109 800 92V180H400Z"/><path fill="#384e89" d="M530 180L662 162 762 131 800 128V180Z"/>${Array.from({ length: 42 }, (_, i) => { const x = 601 + i * 5, h = 6 + (i * 17) % 19 + i * .29, y = 181 - i * 1.3; return '<path fill="#384e89" d="M' + x + ' ' + y + 'l5 -' + h + ' 5 ' + h + 'Z"/>'; }).join('')}</g><path fill="url(#${fog})" d="M0 0H800V180H0Z"/></svg>`;
}

/** 🏔 Coperta unui document (29 dec. 2026): creste în ceață, cu lumină caldă în spate; se pierde spre stânga în culoarea paginii.
 *  `kind`: 'munti' (violet, dimineață) sau 'zori' (cald). Culorile vin din temă (--cv-*), deci are și varianta de noapte. */
let coverN = 0;
export function cover(kind = 'munti') {
  const n = ++coverN, id = k => 'cv' + k + n;
  const ridge = (y, a, f, ph) => { let d = 'M0 260'; for (let x = 0; x <= 800; x += 20) d += ' L' + x + ' ' + (y - a * Math.sin(x / f + ph) - a * .45 * Math.sin(x / (f * .37) + ph * 2.3) - a * .22 * Math.sin(x / (f * .17) + ph * 5.1)).toFixed(1); return d + ' L800 260Z'; };
  const L = [[112, 34, 150, 1.1, .3], [136, 36, 118, 2.6, .42], [162, 30, 96, 4.4, .56], [190, 24, 82, .4, .74], [216, 16, 64, 3.2, .92]];
  return `<svg class="cover ${kind}" viewBox="0 0 800 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>
    <radialGradient id="${id('s')}" cx="66%" cy="24%" r="50%"><stop offset="0" class="cv-sun" stop-opacity=".95"/><stop offset=".22" class="cv-glow" stop-opacity=".55"/><stop offset="1" class="cv-glow" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id('f')}" x1="0" x2="1"><stop offset=".06" class="cv-page" stop-opacity="1"/><stop offset=".5" class="cv-page" stop-opacity=".82"/><stop offset=".86" class="cv-page" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id('b')}" x1="0" x2="0" y1="0" y2="1"><stop offset=".55" class="cv-page" stop-opacity="0"/><stop offset="1" class="cv-page" stop-opacity="1"/></linearGradient>
    <filter id="${id('m')}" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter></defs>
    <rect width="800" height="260" fill="url(#${id('s')})"/>
    ${L.map(([y, a, f, ph, o], i) => `<path class="cv-r cv-r${i}" d="${ridge(y, a, f, ph)}" fill-opacity="${o}" ${i < 3 ? `filter="url(#${id('m')})"` : ''}/>`).join('')}
    <rect width="800" height="260" fill="url(#${id('b')})"/><rect width="800" height="260" fill="url(#${id('f')})"/></svg>`;
}
