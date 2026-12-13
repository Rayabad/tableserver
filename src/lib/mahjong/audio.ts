let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(ctx.destination);
  }
  return ctx;
}

export function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
}

export function setMuted(v: boolean) {
  muted = v;
  if (master && ctx) master.gain.setTargetAtTime(v ? 0 : 0.22, ctx.currentTime, 0.02);
}

export function isMuted() {
  return muted;
}

function beep(freq: number, dur: number, type: OscillatorType, gain = 0.4) {
  const c = getCtx();
  if (!c || !master || muted) return;
  if (c.state === "suspended") return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  osc.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(c.currentTime + dur + 0.02);
  osc.onended = () => {
    osc.disconnect();
    g.disconnect();
  };
}

export function sfxDiscard() {
  beep(220 + Math.random() * 30, 0.07, "triangle", 0.35);
}

export function sfxDraw() {
  beep(380, 0.05, "sine", 0.22);
}

export function sfxClaim() {
  beep(520, 0.08, "square", 0.18);
  setTimeout(() => beep(660, 0.09, "square", 0.16), 70);
}

export function sfxWin() {
  beep(523, 0.12, "sine", 0.3);
  setTimeout(() => beep(659, 0.12, "sine", 0.28), 110);
  setTimeout(() => beep(784, 0.22, "sine", 0.32), 220);
}

export function sfxFlower() {
  beep(880, 0.06, "sine", 0.14);
}
