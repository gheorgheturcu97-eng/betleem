// 🎙 point 9, step 3: the guide recorded with the microphone. This only taps the input: every ~¼ s it sends the samples
// it got, with the audio clock's frame of the first one, so the page can put them at the right place in the song
// (public/guide-rec.js placeTake). Nothing is played; it stops for good after „stop”.
class RecTap extends AudioWorkletProcessor {
  constructor() {
    super(); this.buf = []; this.n = 0; this.f0 = 0; this.on = true;
    this.port.onmessage = e => { if (e.data === 'stop') { this.flush(); this.on = false; this.port.postMessage({ done: true }); } };
  }
  process(inputs) {
    if (!this.on) return false;
    const ch = inputs[0]?.[0];
    if (ch?.length) {
      if (this.n && currentFrame !== this.f0 + this.n) this.flush();   // a hole in the input: a new piece, placed by its own frame
      if (!this.n) this.f0 = currentFrame;
      this.buf.push(ch.slice()); this.n += ch.length;
      if (this.n >= sampleRate / 4) this.flush();
    }
    return true;
  }
  flush() {
    if (!this.n) return;
    const d = new Float32Array(this.n); let o = 0;
    for (const b of this.buf) { d.set(b, o); o += b.length; }
    this.port.postMessage({ frame: this.f0, data: d }, [d.buffer]); this.buf = []; this.n = 0;
  }
}
registerProcessor('rec-tap', RecTap);
