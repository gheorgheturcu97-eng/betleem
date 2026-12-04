// Modulele: în bara de sus (o singură bară, la toți) sau în stânga (⚙ Setări → Biserica și aspectul → „Unde stau modulele”).
// Aceleași patru module pe calculator și pe telefon: Planificare, Proiecție, MD & Track, Lumini; jos Asistent și Setări.
// Nu are logică proprie: fiecare buton apasă butonul care exista deja în pagină, deci nimic nu se face în două feluri.
const KEY = 'reverb.rail';
// where the modules sit: 'top' = in the bar at the top, one bar for everything (the default); 'left' = the bar on the left
export const railPlace = () => { try { const v = localStorage.getItem(KEY); return v === 'left' ? 'left' : v === '0' ? 'off' : 'top'; } catch { return 'top'; } };
export const railOn = () => railPlace() !== 'off';
export function setPlace(p) { try { localStorage.setItem(KEY, p === 'left' ? 'left' : p === 'off' ? '0' : 'top'); } catch {} $('rail')?.remove(); apply(); }
export function setRail(on) { setPlace(on ? 'top' : 'off'); }
const $ = id => document.getElementById(id);
const ITEMS = [['plan', 'calendar', 'Planificare'], ['live', 'monitor', 'Proiecție'], ['music', 'sliders-horizontal', 'MD & Track'], ['lights', 'lightbulb', 'Lumini'],
  ['-'], ['ai', 'sparkles', 'Asistent'], ['set', 'settings', 'Setări']];
const onPlan = () => /planning\.html/.test(location.pathname);
const lightTab = () => document.querySelector('.bgtabs [data-bt="light"]');
function go(k) {
  if (onPlan()) {
    if (k === 'live') $('toLive')?.click(); else if (k === 'music') $('toMusicP')?.click();
    else if (k === 'lights') location.href = '/control.html?mode=complet#lumini'; else if (k === 'set') location.href = '/control.html#setari';
    else if (k === 'ai') $('aiOpen')?.click();
    return;
  }
  if (k === 'plan') $('toPlan')?.click(); else if (k === 'live') { $('toLive')?.click(); document.querySelector('.bgtabs [data-bt="bg"]')?.click(); }
  else if (k === 'music') $('toMusic')?.click();
  else if (k === 'lights') { if ($('toLights')) $('toLights').click(); else { $('toLive')?.click(); lightTab()?.click(); document.getElementById('bgPanel')?.scrollIntoView({ block: 'nearest' }); } }
  else if (k === 'ai') $('aiBtn')?.click(); else if (k === 'set') $('bSettings')?.click();
  mark();
}
function mark() {
  const r = $('rail'); if (!r) return;
  const cur = onPlan() ? 'plan' : $('toMusic')?.classList.contains('sel') ? 'music' : $('toLights') ? ($('toLights').classList.contains('sel') ? 'lights' : 'live') : lightTab()?.classList.contains('sel') ? 'lights' : 'live';
  for (const b of r.querySelectorAll('[data-k]')) b.classList.toggle('on', b.dataset.k === cur);
  const lt = r.querySelector('[data-k="lights"]'); if (lt && !onPlan()) lt.hidden = !lightTab() || lightTab().hidden || getComputedStyle(lightTab()).display === 'none';
  const md = r.querySelector('[data-k="music"]'), src = $('toMusic') || $('toMusicP'); if (md && src) md.hidden = getComputedStyle(src).display === 'none';
}
function apply() {
  const place = railPlace(), bar = document.querySelector('header.top'), top = place === 'top' && !!bar, on = place !== 'off';
  document.documentElement.classList.toggle('rail', on && !top); document.documentElement.classList.toggle('railtop', top);
  let r = $('rail');
  if (!on) { r?.remove(); return; }
  if (!r) {
    r = document.createElement('nav'); r.id = 'rail'; r.setAttribute('aria-label', 'Module');
    r.innerHTML = '<span class="rail-logo" title="Reverb"></span>' + ITEMS.map(([k, ic, n]) => k === '-' ? '<span class="rail-sp"></span>'
      : `<button data-k="${k}" title="${n}"><i data-ic="${ic}"></i><span>${n}</span></button>`).join('');
    r.onclick = e => { const b = e.target.closest('[data-k]'); if (b) go(b.dataset.k); };
    if (top) (bar.querySelector('#dot') || bar.firstElementChild).after(r); else document.body.appendChild(r);
    for (const el of [$('toMusic'), $('toLive'), lightTab(), document.querySelector('.bgtabs')].filter(Boolean)) new MutationObserver(mark).observe(el, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true });
  }
  mark();
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', apply); else apply();
// from Planificare: „Lumini” and „Setări” open the Live page on that place
addEventListener('load', () => setTimeout(() => { if (onPlan()) return;
  if (location.hash === '#lumini') { history.replaceState(null, '', '/control.html'); go('lights'); }
  if (location.hash === '#setari') { history.replaceState(null, '', '/control.html'); go('set'); } }, 700));
