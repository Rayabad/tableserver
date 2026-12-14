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

let noiseBuf: AudioBuffer | null = null;

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.25), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/** A very short band-passed noise burst: the basic sound of two hard objects touching. */
function click(freq: number, q: number, dur: number, gain: number) {
  const c = getCtx();
  if (!c || !master || muted) return;
  if (c.state === "suspended") return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(master);
  src.start(t, Math.random() * 0.2);
  src.stop(t + dur + 0.02);
  src.onended = () => {
    src.disconnect();
    bp.disconnect();
    g.disconnect();
  };
}

/** A mahjong tile landing on the pile: a sharp tick plus a softer wooden thock. */
export function sfxTileClack(strength = 1) {
  click(2000 + Math.random() * 700, 4, 0.05, 0.5 * strength);
  click(900 + Math.random() * 200, 1.2, 0.06, 0.25 * strength);
}

/** A die hitting the tray; louder for harder bounces. */
export function sfxDiceImpact(strength: number) {
  click(1400 + Math.random() * 500, 2.2, 0.035, 0.4 * Math.max(0.15, strength));
}

export function sfxDiscard() {
  sfxTileClack();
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

/* ---- Magic chimes: the game's own sparkle sounds for tile events ---- */

/** One glassy bell note: a pure tone plus two bright inharmonic partials, with a long soft tail. */
function bell(freq: number, when: number, dur: number, gain: number) {
  const c = getCtx();
  if (!c || !master || muted || c.state === "suspended") return;
  const t = c.currentTime + when;
  const parts: Array<[number, number, number]> = [
    [1, 1, 1],
    [2.76, 0.32, 0.55],
    [5.4, 0.12, 0.3],
  ];
  for (const [mult, amp, decay] of parts) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * decay);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur * decay + 0.03);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }
}

// A pentatonic scale (C major pentatonic) so any combination of chimes sounds pleasant.
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

/** Draw (Bunot): two soft rising notes. */
export function chimeDraw() {
  bell(PENTA[2], 0, 0.5, 0.2);
  bell(PENTA[4], 0.07, 0.6, 0.16);
}

/** Discard: one bright falling sparkle. */
export function chimeDiscard() {
  const i = 3 + Math.floor(Math.random() * 3);
  bell(PENTA[i], 0, 0.7, 0.22);
  bell(PENTA[i - 2], 0.09, 0.5, 0.12);
}

/** Claim (Chow/Pong/Kang): a rising three-note flourish. */
export function chimeClaim() {
  bell(PENTA[3], 0, 0.6, 0.22);
  bell(PENTA[5], 0.08, 0.6, 0.22);
  bell(PENTA[7], 0.16, 0.9, 0.24);
}

/** Win: a full shimmering run up the scale. */
export function chimeWin() {
  [0, 2, 3, 4, 5, 6, 7, 8].forEach((n, i) => bell(PENTA[n], i * 0.1, 1.4, 0.24));
  bell(PENTA[4], 0.9, 1.8, 0.2);
  bell(PENTA[8], 0.9, 1.8, 0.2);
}
