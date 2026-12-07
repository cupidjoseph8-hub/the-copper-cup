// All sound is synthesised with the Web Audio API, so the game ships no audio files and
// loads nothing over the network. The context starts on the first gesture; a browser that
// blocks it simply stays silent.

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let crowdSource = null;
  let muted = false;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startCrowd();
  }

  function noiseBuffer(seconds) {
    const size = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < size; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  function startCrowd() {
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = noiseBuffer(3);
    crowdSource.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 520;
    band.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.05;
    crowdSource.connect(band).connect(crowdGain).connect(master);
    crowdSource.start();
  }

  function tone(freq, when, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  function thump(volume, duration) {
    if (!ctx || muted) return;
    const when = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(52, when + duration);
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    kick(power = 0.7) {
      if (!ctx) return;
      thump(0.28 * power, 0.14);
      tone(220, ctx.currentTime, 0.07, 'triangle', 0.09 * power, 90);
    },
    pass() {
      if (!ctx) return;
      thump(0.14, 0.09);
      tone(330, ctx.currentTime, 0.05, 'triangle', 0.05, 200);
    },
    save() {
      if (!ctx) return;
      thump(0.22, 0.18);
      tone(160, ctx.currentTime, 0.12, 'sawtooth', 0.06, 90);
    },
    post() {
      if (!ctx) return;
      tone(1180, ctx.currentTime, 0.35, 'sine', 0.14, 760);
      tone(1570, ctx.currentTime, 0.28, 'sine', 0.08, 1050);
    },
    whistle() {
      if (!ctx) return;
      const when = ctx.currentTime;
      tone(2050, when, 0.18, 'square', 0.07);
      tone(2350, when + 0.22, 0.32, 'square', 0.07);
    },
    goal() {
      if (!ctx) return;
      const when = ctx.currentTime;
      [523, 659, 784, 1046].forEach((f, i) => tone(f, when + i * 0.09, 0.5, 'triangle', 0.1));
      if (crowdGain) {
        crowdGain.gain.cancelScheduledValues(when);
        crowdGain.gain.setValueAtTime(0.5, when);
        crowdGain.gain.exponentialRampToValueAtTime(0.07, when + 3.2);
      }
    },
    crowd(level) {
      if (!crowdGain || !ctx) return;
      const target = 0.04 + level * 0.08;
      crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
    },
  };
}
