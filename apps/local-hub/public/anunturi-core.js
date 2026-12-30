// 📣 The announcements written in the program itself (30 Dec 2026, asked by the owner): „Anunțuri:” opens a list right under the
// row, one announcement on a line. Pure text rules, used by planning.html and by the tests; the text is `news` of the moment, as before.
const MARK = /^(\s*[•●▪◦*–—-]\s*)/;

/** „Anunțuri: botez duminică” → its heading and what was written after the colon; null when the row is not that. */
export function newsHead(text) {
  const m = /^\s*(anun[tțţ]uri?(?:le)?)\s*:\s*([\s\S]*)$/i.exec(String(text || '')); if (!m) return null;
  return { title: m[1][0].toUpperCase() + m[1].slice(1) + ':', rest: m[2].trim() };
}
/** What is kept: no empty line and no bullet left without words. */
export const cleanNews = text => String(text || '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).filter(l => l.replace(MARK, '').trim()).join('\n').slice(0, 4000);
/** Enter in the list, with the cursor at `at`: a new line with the same mark; on an empty line it leaves the list (`out`). */
export function newsEnter(text, at) {
  const from = text.lastIndexOf('\n', at - 1) + 1, nl = text.indexOf('\n', at), to = nl < 0 ? text.length : nl, line = text.slice(from, to), mark = MARK.exec(line)?.[1] || '';
  if (!line.slice(mark.length).trim()) return { out: true, text: cleanNews(text) };
  const add = '\n' + mark; return { text: text.slice(0, at) + add + text.slice(at), at: at + add.length };
}
