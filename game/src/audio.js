// Synthesised sound effects with the Web Audio API: no audio files, nothing
// to load. Every sound is a short oscillator or noise burst with an envelope.
// The context is created lazily on the first user gesture, so loading the page
// never needs permission; in screenshot mode it simply stays silent.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, volume, filterFreq) {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  return {
    /** Call from any key or click handler so the context may start. */
    unlock() {
      ensure();
    },
    hit(heavy) {
      noise(heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.35, heavy ? 900 : 1600);
      tone(heavy ? 140 : 190, 0.1, 'square', 0.22, 60);
    },
    block() {
      noise(0.07, 0.25, 3200);
      tone(520, 0.06, 'triangle', 0.16, 380);
    },
    jump() {
      tone(240, 0.14, 'sine', 0.14, 520);
    },
    dash() {
      noise(0.08, 0.14, 2400);
    },
    special() {
      tone(180, 0.35, 'sawtooth', 0.2, 900);
      noise(0.3, 0.18, 1200);
    },
    ko() {
      tone(220, 0.7, 'sawtooth', 0.3, 40);
      noise(0.5, 0.4, 500);
      tone(55, 0.8, 'sine', 0.4, 30);
    },
    roundStart() {
      tone(440, 0.12, 'square', 0.18);
      setTimeout(() => tone(660, 0.2, 'square', 0.18), 110);
    },
    win() {
      [523, 659, 784].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.22, 'triangle', 0.2), i * 130);
      });
    },
  };
}
