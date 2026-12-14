/**
 * Rig engine: a Live2D-style 2D character player.
 *
 * A "character pack" is a base painting plus transparent expression patches (closed eyes, a wink, mouth
 * shapes) that are all the same size and line up with the base. The engine draws everything on one shared
 * mesh (a grid of points over the picture). Moving the points bends the head smoothly around the neck
 * (turn, nod, tilt) without any seams, and the patches fade in and out on top for blinks, winks, talking
 * and laughing. To add a character, drop in a new pack folder; no code changes are needed.
 */
import { Application, Assets, MeshPlane, type Texture } from "pixi.js";

export type RigPack = {
  name: string;
  image_w: number;
  image_h: number;
  patches: string[]; // names of the patch images: patch_<name>.png
  ext?: string; // image file type, default png
  gestures?: string[]; // full hand/body frames: gesture_<name>
  poses?: string[]; // full head-pose frames: pose_left, pose_right, pose_down (look-aside frames)
  pivot: [number, number]; // the neck point the head turns around, in image pixels
  head_full_y: number; // above this line the head moves fully
  head_zero_y: number; // below this line (shoulders) nothing moves
};

export type RigInput = {
  talking: boolean;
  mood: "calm" | "happy" | "sad" | "excited";
  /** Where to look, -1 (viewer's left) .. 1 (right) and -1 (up) .. 1 (down). */
  lookX: number;
  lookY: number;
  /** Play a one-off hand gesture by name (speak, point, cheer, reach, push, tap). Change `gestureId` to fire again. */
  gesture?: string;
  gestureId?: number;
  /** Hold a painted expression: ee (smile), wink, closed (eyes shut), oh, laugh or sad. */
  face?: string;
};

/** Bump when the character art changes: the files are cached for a week, so the new version name makes browsers fetch them again. */
const PACK_V = "v=20";
const GRID = 22;
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class RigPlayer {
  private app = new Application();
  private pack!: RigPack;
  private base!: MeshPlane;
  private patch: Record<string, MeshPlane> = {};
  private pose: Record<string, MeshPlane> = {};
  private gest: Record<string, MeshPlane> = {};
  private gestW: Record<string, number> = {};
  private gestCur = "";
  private gestT = -1;
  private gestHold = 0.9;
  private nextGest = 2;
  private lastGestId = -1;
  private poseW: Record<string, number> = { left: 0, right: 0, down: 0 };
  private rest!: Float32Array;
  private w!: Float32Array; // how much each point follows the head (0 = shoulders, 1 = head)
  private dead = false;
  private t = 0;
  input: RigInput = { talking: false, mood: "calm", lookX: 0, lookY: 0.3 };
  // smoothed pose
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private vis: Record<string, number> = {};
  // timers
  private nextBlink = 1 + Math.random() * 2;
  private blinkT = -1;
  private nextWink = 5 + Math.random() * 5;
  private winkT = -1;
  private nextViseme = 0;
  private viseme: "ah" | "oh" | "half" | "none" = "none";
  private laughT = -1;
  private lastMood = "calm";
  private idleGlance = { x: 0, y: 0, until: 0 };

  async mount(host: HTMLElement, baseUrl: string) {
    const pack: RigPack = await (await fetch(`${baseUrl}/pack.json?${PACK_V}`)).json();
    this.pack = pack;
    await this.app.init({ width: pack.image_w, height: pack.image_h, backgroundAlpha: 0, antialias: true, autoDensity: false, resolution: 1 });
    if (this.dead) {
      this.app.destroy(true);
      return;
    }
    const canvas = this.app.canvas;
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.style.display = "block";
    host.appendChild(canvas);
    const poses = pack.poses ?? [];
    const gests = pack.gestures ?? [];
    const ext = pack.ext ?? "png";
    const names = ["base", ...pack.patches.map((n) => `patch_${n}`), ...poses.map((n) => `pose_${n}`), ...gests.map((n) => `gesture_${n}`)];
    const tex = (await Promise.all(names.map((n) => Assets.load<Texture>({ src: `${baseUrl}/${n}.${ext}?${PACK_V}`, parser: "loadTextures" })))) as Texture[];
    if (this.dead) return;
    const mk = (t: Texture) => new MeshPlane({ texture: t, verticesX: GRID, verticesY: GRID });
    this.base = mk(tex[0]);
    this.app.stage.addChild(this.base);
    poses.forEach((n, i) => {
      const m = mk(tex[pack.patches.length + 1 + i]);
      m.alpha = 0;
      this.pose[n] = m;
      this.app.stage.addChild(m);
    });
    gests.forEach((n, i) => {
      const m = mk(tex[pack.patches.length + 1 + poses.length + i]);
      m.alpha = 0;
      this.gest[n] = m;
      this.gestW[n] = 0;
      this.app.stage.addChild(m);
    });
    pack.patches.forEach((n, i) => {
      const m = mk(tex[i + 1]);
      m.alpha = 0;
      this.patch[n] = m;
      this.vis[n] = 0;
      this.app.stage.addChild(m);
    });
    // rest positions and head weights
    const buf = this.base.geometry.getBuffer("aPosition");
    this.rest = Float32Array.from(buf.data as Float32Array);
    const n = this.rest.length / 2;
    this.w = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const y = this.rest[i * 2 + 1];
      const k = Math.min(1, Math.max(0, (pack.head_zero_y - y) / (pack.head_zero_y - pack.head_full_y)));
      this.w[i] = ease(k);
    }
    this.app.ticker.add((tk) => this.update(Math.min(0.05, tk.deltaMS / 1000)));
  }

  private setVis(name: string, target: number, dt: number, speed = 18) {
    if (!(name in this.vis)) return;
    this.vis[name] = lerp(this.vis[name], target, 1 - Math.exp(-speed * dt));
    this.patch[name].alpha = this.vis[name];
  }

  private update(dt: number) {
    if (this.dead || !this.base) return;
    this.t += dt;
    const inp = this.input;
    // --- looking: the other players, the pile, or a glance away now and then ---
    if (this.t > this.idleGlance.until) {
      const r = Math.random();
      this.idleGlance = r < 0.6 ? { x: 0, y: 0, until: this.t + 1.5 + Math.random() * 3 } : { x: (Math.random() - 0.5) * 1.2, y: 0.1 + Math.random() * 0.6, until: this.t + 0.8 + Math.random() * 1.6 };
    }
    const lx = Math.max(-1, Math.min(1, inp.lookX + this.idleGlance.x));
    const ly = Math.max(-0.6, Math.min(1, inp.lookY + this.idleGlance.y));
    const talkBob = inp.talking ? Math.sin(this.t * 9) * 0.35 : 0;
    const sway = Math.sin(this.t * 0.9) * 0.18;
    const k = 1 - Math.exp(-3.2 * dt);
    this.yaw = lerp(this.yaw, lx, k);
    this.pitch = lerp(this.pitch, ly + talkBob * 0.4, k);
    this.roll = lerp(this.roll, lx * 0.35 + sway + talkBob * 0.25, k);
    // --- blinking and winking ---
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkT < 0 && this.winkT < 0) {
      this.blinkT = 0;
      this.nextBlink = 2.2 + Math.random() * 3.8;
    }
    let eyes = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      eyes = this.blinkT < 0.07 ? this.blinkT / 0.07 : this.blinkT < 0.13 ? 1 : Math.max(0, 1 - (this.blinkT - 0.13) / 0.09);
      if (this.blinkT > 0.24) this.blinkT = -1;
    }
    this.nextWink -= dt;
    if (this.nextWink <= 0 && this.winkT < 0 && this.blinkT < 0) {
      this.winkT = 0;
      this.nextWink = 7 + Math.random() * 9;
    }
    let wink = 0;
    if (this.winkT >= 0) {
      this.winkT += dt;
      wink = this.winkT < 0.12 ? this.winkT / 0.12 : this.winkT < 0.55 ? 1 : Math.max(0, 1 - (this.winkT - 0.55) / 0.15);
      if (this.winkT > 0.7) this.winkT = -1;
    }
    // --- mood: excited or happy bursts of laughing ---
    if (inp.mood !== this.lastMood) {
      if (inp.mood === "excited") this.laughT = 0;
      this.lastMood = inp.mood;
    }
    let laugh = 0;
    if (this.laughT >= 0) {
      this.laughT += dt;
      laugh = this.laughT < 0.15 ? this.laughT / 0.15 : this.laughT < 1.3 ? 1 : Math.max(0, 1 - (this.laughT - 1.3) / 0.3);
      if (this.laughT > 1.6) this.laughT = -1;
    }
    // --- talking: a lively random run of mouth shapes ---
    let ah = 0;
    let oh = 0;
    this.nextViseme -= dt;
    if (inp.talking) {
      if (this.nextViseme <= 0) {
        const r = Math.random();
        this.viseme = r < 0.38 ? "ah" : r < 0.62 ? "oh" : r < 0.82 ? "half" : "none";
        this.nextViseme = 0.07 + Math.random() * 0.11;
      }
      ah = this.viseme === "ah" ? 1 : this.viseme === "half" ? 0.5 : 0;
      oh = this.viseme === "oh" ? 1 : 0;
    } else this.viseme = "none";
    // --- hand gestures: while talking he gestures now and then; a caller can fire one by name ---
    const gnames = Object.keys(this.gest);
    if (gnames.length) {
      if (inp.gesture && inp.gestureId !== this.lastGestId) {
        this.lastGestId = inp.gestureId ?? -1;
        if (this.gest[inp.gesture]) {
          this.gestCur = inp.gesture;
          this.gestT = 0;
          this.gestHold = 0.9;
        }
      }
      this.nextGest -= dt;
      if (this.nextGest <= 0) {
        this.nextGest = 1.2 + Math.random() * 2.2;
        if (this.gestT < 0 && !inp.talking && Math.random() < 0.3) {
          // idle fidget: a little tap or a small reach now and then, so the hands never look frozen
          const idle = ["tap", "tap", "reach"].filter((g) => this.gest[g]);
          if (idle.length) {
            this.gestCur = idle[Math.floor(Math.random() * idle.length)];
            this.gestT = 0;
            this.gestHold = 0.5 + Math.random() * 0.5;
          }
        }
        if (this.gestT < 0 && inp.talking) {
          const pool = ["speak", "speak", "speak", "point", "reach", "tap"].filter((g) => this.gest[g]);
          if (pool.length) {
            this.gestCur = pool[Math.floor(Math.random() * pool.length)];
            this.gestT = 0;
            this.gestHold = 0.7 + Math.random() * 0.7;
          }
        }
      }
      if (inp.mood === "excited" && this.gestT < 0 && this.gest.cheer && Math.random() < dt * 0.5) {
        this.gestCur = "cheer";
        this.gestT = 0;
        this.gestHold = 1.2;
      }
      let g = 0;
      if (this.gestT >= 0) {
        this.gestT += dt;
        const h = this.gestHold;
        g = this.gestT < 0.18 ? this.gestT / 0.18 : this.gestT < 0.18 + h ? 1 : Math.max(0, 1 - (this.gestT - 0.18 - h) / 0.25);
        if (this.gestT > 0.43 + h) this.gestT = -1;
      }
      for (const n of gnames) {
        const tgt = n === this.gestCur ? ease(g) : 0;
        this.gestW[n] = lerp(this.gestW[n], tgt, 1 - Math.exp(-22 * dt));
        this.gest[n].alpha = this.gestW[n];
      }
    }
    const gestAmt = Math.max(0, ...Object.values(this.gestW));
    // --- look-aside frames: fade in the painted head turn / head down when he looks that way ---
    const want = {
      left: Math.max(0, -this.yaw - 0.15) / 0.85,
      right: Math.max(0, this.yaw - 0.15) / 0.85,
      down: Math.max(0, this.pitch - 0.95) / 0.25,
    };
    let sum = 0;
    for (const key of Object.keys(this.poseW)) {
      const tgt = (want as Record<string, number>)[key] > 0.3 ? 1 : 0;
      this.poseW[key] = lerp(this.poseW[key], tgt * (1 - gestAmt), 1 - Math.exp(-20 * dt));
      sum += this.poseW[key];
    }
    if (sum > 1) for (const key of Object.keys(this.poseW)) this.poseW[key] /= sum;
    const posed = Math.min(1, sum);
    for (const [key, m] of Object.entries(this.pose)) m.alpha = this.poseW[key] ?? 0;
    const lc = Math.max(laugh, 0);
    const eyeClosed = Math.max(eyes, lc > 0.5 ? 0 : 0);
    // Dissolve the resting painting out as a pose / gesture frame takes over, otherwise its hands and profile
    // show through wherever the new frame is transparent and the character looks doubled.
    const cover = Math.max(posed, gestAmt);
    const sm = Math.min(1, Math.max(0, (cover - 0.55) / 0.45));
    this.base.alpha = 1 - sm * sm * (3 - 2 * sm);
    const keep = (1 - posed) * (1 - gestAmt); // expression patches are drawn for the front-facing head only
    // A face asked for by name (from the expression table) is held for as long as it is set.
    const fc = inp.face;
    const held = (n: string) => (fc === n ? 1 : 0);
    const free = fc ? 0 : 1; // blinks, winks and laughs are paused while a face is held
    this.setVis("closed", Math.max(Math.min(1, eyeClosed) * (1 - wink) * (1 - lc) * free, held("closed")) * keep, dt, 40);
    this.setVis("wink", Math.max(wink * (1 - lc) * free, held("wink")) * keep, dt, 30);
    this.setVis("laugh", Math.max(lc * free, held("laugh")) * keep, dt, 22);
    this.setVis("ah", ah * (1 - Math.max(lc * free, held("laugh"))) * keep, dt, 26);
    this.setVis("oh", Math.max(oh * (1 - lc), held("oh")) * keep, dt, 26);
    const talkIdle = ah + oh > 0.1 ? 0 : 1;
    this.setVis("sad", Math.max((inp.mood === "sad" ? 1 : 0) * (1 - lc) * (1 - eyeClosed) * talkIdle, held("sad")) * keep, dt, 6);
    this.setVis("ee", Math.max((inp.mood === "happy" ? 0.9 : 0) * (1 - lc) * talkIdle, held("ee")) * keep, dt, 6);
    // --- deform the mesh: turn / nod / tilt the head around the neck, breathe with the body ---
    const [px, py] = this.pack.pivot;
    const calm = 1 - posed * 0.75;
    const roll = (this.roll * 3.2 * calm * Math.PI) / 180;
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const breath = Math.sin(this.t * 1.5) * 1.6;
    const H = this.pack.image_h;
    const buf = this.base.geometry.getBuffer("aPosition");
    const data = buf.data as Float32Array;
    const n = this.w.length;
    for (let i = 0; i < n; i++) {
      const x0 = this.rest[i * 2];
      const y0 = this.rest[i * 2 + 1];
      const w = this.w[i];
      let x = x0;
      let y = y0 + breath * (1 - y0 / H) * 0.6;
      if (w > 0) {
        const dx = x0 - px;
        const dy = y0 - py;
        // roll (tilt) around the neck
        const rx = dx * cr - dy * sr;
        const ry = dx * sr + dy * cr;
        // yaw (turn) shifts the face sideways and squeezes it a little; pitch (nod) shifts it up and down
        const squeeze = 1 - Math.abs(this.yaw) * 0.025 * w;
        x = px + rx * lerp(1, squeeze, w) + this.yaw * 20 * calm * w;
        y = py + ry + this.pitch * 11 * calm * w + breath * 0.3 * w;
        x = lerp(x0, x, w);
        y = lerp(y0, y, w);
      }
      data[i * 2] = x;
      data[i * 2 + 1] = y;
    }
    buf.update();
    for (const m of [...Object.values(this.patch), ...Object.values(this.pose), ...Object.values(this.gest)]) {
      const pb = m.geometry.getBuffer("aPosition");
      (pb.data as Float32Array).set(data);
      pb.update();
    }
  }

  destroy() {
    this.dead = true;
    try {
      if (this.app.renderer) this.app.destroy(true, { children: true });
    } catch {
      /* already gone */
    }
  }
}
