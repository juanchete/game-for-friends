// Synthesized retro SFX + music via the Web Audio API. No external assets.
const SFX = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = "square", gain = 0.15, when = 0) {
    if (muted) return;
    const ac = ensure();
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
    return osc;
  }

  // Filtered noise burst — used for the pee stream hiss.
  function noise(dur, gain = 0.08) {
    if (muted) return;
    const ac = ensure();
    const t = ac.currentTime;
    const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filt = ac.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = 1400;
    filt.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(ac.destination);
    src.start(t);
    src.stop(t + dur);
  }

  let lastSpray = 0;
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    spray() {
      // Throttle the hiss so held-fire doesn't stack into a roar.
      const now = performance.now();
      if (now - lastSpray < 55) return;
      lastSpray = now;
      noise(0.09, 0.05);
    },
    splat() {
      tone(220, 0.12, "sawtooth", 0.14);
      noise(0.12, 0.09);
    },
    hurt() {
      tone(140, 0.25, "square", 0.16);
      tone(90, 0.3, "square", 0.12, 0.05);
    },
    wave() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, "square", 0.13, i * 0.08));
    },
    start() {
      [392, 523, 659, 784].forEach((f, i) => tone(f, 0.13, "square", 0.14, i * 0.09));
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, "sawtooth", 0.14, i * 0.16));
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) =>
        tone(f, 0.18, "square", 0.14, i * 0.11));
    },
  };
})();
