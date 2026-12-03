// Tiny WebAudio synth: no audio files, no network — a few oscillator blips
// for clicks, building and events. The AudioContext is created only on the
// first user gesture, so headless screenshot runs stay silent and never throw.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, gain) {
    const ac = ensure();
    if (!ac) return;
    try {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  return {
    click() { tone(660, 0.06, 'sine', 0.08); },
    build() { tone(392, 0.12, 'triangle', 0.12); setTimeout(() => tone(523, 0.14, 'triangle', 0.12), 90); },
    done() { tone(523, 0.1, 'triangle', 0.12); setTimeout(() => tone(659, 0.1, 'triangle', 0.12), 100); setTimeout(() => tone(784, 0.18, 'triangle', 0.12), 200); },
    event() { tone(311, 0.16, 'sine', 0.12); setTimeout(() => tone(233, 0.22, 'sine', 0.12), 140); },
    toggleMuted() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
}
