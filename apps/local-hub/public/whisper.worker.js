// 🎙 Whisper in its own thread (2026-12-02): listening to a whole guide track took the page's thread for a minute, so
// MD&TRACK (the buttons, the transport, the screen) froze while ✦ Secțiuni automat worked. Here the model loads and runs
// in a Worker; the page only sends the sound and gets the text. Same model and cache as before (~80 MB, once).
let asr = null, asrP = null;
const post = (m, transfer) => self.postMessage(m, transfer || []);

async function load(id) {
  if (asr) return asr;
  if (asrP) return asrP;
  asrP = (async () => {
    let lib;
    try { lib = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2'); }
    catch { throw new Error('Nu pot descărca recunoașterea vocii. Ai internet? (prima dată e nevoie, apoi merge și fără)'); }
    const { pipeline, env } = lib;
    env.allowLocalModels = false;
    const files = {};
    return asr = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {
      dtype: 'q8', progress_callback: p => {
        if (p.file && p.total) files[p.file] = [p.loaded || 0, p.total];
        const all = Object.values(files), got = all.reduce((x, f) => x + f[0], 0), tot = all.reduce((x, f) => x + f[1], 0);
        post({ id, progress: { got, tot } });
      } });
  })();
  try { return await asrP; } catch (e) { asrP = null; throw e; }
}

self.onmessage = async ({ data: { id, op, pcm, opts } }) => {
  try {
    const model = await load(id);
    if (op === 'load') return post({ id, data: true });
    const out = await model(pcm, opts || {});
    post({ id, data: { text: out?.text ?? '', chunks: (out?.chunks || []).map(c => ({ text: c.text, timestamp: c.timestamp })) } });
  } catch (e) { post({ id, error: String(e?.message || e) }); }
};
