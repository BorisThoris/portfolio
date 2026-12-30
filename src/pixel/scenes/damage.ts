// A car meets a wall. The body is a grid of cells, and each column gives way by how hard it was hit.
import { INK, Surface, WHITE, dither, hex, mix, random, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, ROAD = 78, L = 72, T = 26, WALL = 142;
const paints = [["#2f7fd8", "#1b4b94", "#8cc4ff"], ["#e8792b", "#9a4315", "#ffc07d"], ["#c4303c", "#771826", "#ff8b85"], ["#d5dde0", "#87969c", "#ffffff"]].map((set) => set.map(hex));
const skyTop = hex("#2b2a4a"), skyMid = hex("#a8505e"), skyLow = hex("#f5a864"), road = hex("#39434a"), roadLight = hex("#4b575e"), stripe = hex("#f2d06b"), concrete = hex("#c7c0ae"), concreteDark = hex("#8a8475"), glass = hex("#1c2f3d"), glassLight = hex("#5f8ba0"), tyre = hex("#15181b"), rim = hex("#cfd6d8"), lamp = hex("#fff2b0"), tail = hex("#ff3b3b"), spark = hex("#ffe27a"), skyline = hex("#3b2b48");

function body(paint: Color[]) {
  const s = new Surface(L, T); s.px.fill(0); const [base, dark, light] = paint;
  for (let x = 0; x < L; x++) {
    const hood = x > 50 ? 9 + ((x - 50) / 22) ** 2 * 3 : x < 12 ? 8 + (12 - x) * 0.12 : 9, roof = x > 17 && x < 51 ? Math.max(1, x < 28 ? 9 - (x - 17) * 0.75 : x > 38 ? 1 + (x - 38) * 0.62 : 1) : 99, low = x < 3 || x > 68 ? 19 : 21;
    for (let y = Math.floor(Math.min(hood, roof)); y < low; y++) { let color = base; if (y < hood) { color = y - roof < 1.2 ? base : x === 33 || x === 34 ? base : (x + y) % 17 < 3 ? glassLight : glass; } else if (y < hood + 1.2) color = light; else if (y > 17) color = dark; else if (y === 13) color = mix(base, dark, 0.45); s.set(x, y, color); }
  }
  s.rect(0, 11, 3, 4, tail); s.rect(68, 12, 4, 3, lamp); s.rect(35, 10, 1, 9, dark); s.rect(52, 10, 1, 8, dark); s.rect(37, 12, 4, 1, dark); s.rect(1, 5, 12, 2, dark); s.rect(3, 7, 2, 2, dark); s.rect(9, 7, 2, 2, dark);
  for (const cx of [14, 58]) for (let y = 13; y < 22; y++) for (let x = cx - 8; x <= cx + 8; x++) if (Math.hypot(x - cx, y - 21) < 8) s.set(x, y, 0);
  return s;
}
type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: Color; size: number };
class Damage implements Actor {
  private paint = 0; private art = body(paints[0]); private x = -80; private v = 95; private crush = 0; private give = 0; private hit = 0; private t = 0; private bits: Bit[] = []; private back = new Surface(W, H); private bend = Array.from({ length: L }, (_, i) => Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.6 + 1) * 0.7); private spin = 0; private percent = 0; private floor = 1;
  constructor() {
    const s = this.back, roll = random(5); s.gradient(0, 0, W, 62, [skyTop, skyMid, skyLow], 5); s.disc(44, 50, 12, hex("#ffd98a"));
    for (let x = 0; x < W;) { const w = 7 + roll() * 13, h = 8 + roll() * 24; s.rect(x, 62 - h, w, h, skyline); for (let i = 0; i < 5; i++) if (roll() > 0.5) s.set(x + 2 + roll() * (w - 3), 62 - h + 3 + roll() * (h - 4), stripe); x += w; }
    s.rect(0, 60, W, 3, concreteDark); s.rect(0, 60, W, 1, concrete); s.rect(0, 63, W, H - 63, road); for (let i = 0; i < 160; i++) s.set(roll() * W, 63 + roll() * 37, roadLight); for (let x = 0; x < W; x += 26) s.rect(x, 90, 14, 2, stripe);
    s.rect(WALL, 34, 18, 48, concrete); s.rect(WALL, 34, 18, 2, WHITE); s.rect(WALL, 34, 2, 48, concreteDark); for (let y = 40; y < 82; y++) for (let x = WALL + 2; x < W; x++) if (((x + y) >> 3) & 1 && y < 56) s.set(x, y, y < 41 || y > 54 ? INK : hex("#ffc93c")); s.rect(WALL, 82, 18, 2, INK);
  }
  press() { this.reset(1.45); }
  private reset(power: number) { this.paint = (this.paint + 1) % paints.length; this.art = body(paints[this.paint]); this.x = -80; this.v = 95 * power; this.crush = this.give = this.hit = this.percent = 0; this.floor = power; beep(70, 0.5, "sawtooth", 0.05, 190); }
  step(dt: number) {
    this.t += dt; this.spin += this.v * dt * 0.25;
    if (!this.hit) {
      this.x += this.v * dt;
      if (this.x + L >= WALL) {
        this.hit = 0.001; this.crush = Math.min(30, this.v * 0.2); this.percent = Math.min(99, Math.round(this.v * 0.62)); beep(90, 0.4, "square", 0.12, 28); beep(1400, 0.12, "sawtooth", 0.03, 200);
        for (let i = 0; i < 46; i++) this.bits.push({ x: WALL - 2, y: 58 + Math.random() * 18, vx: -Math.random() * 120, vy: -20 - Math.random() * 90, life: 0.5 + Math.random() * 1.1, color: i % 4 === 0 ? paints[this.paint][0] : i % 4 === 1 ? glassLight : spark, size: i % 4 === 0 ? 2 : 1 });
        this.v = -this.v * 0.17;
      }
    } else { this.hit += dt; this.give += (this.crush - this.give) * Math.min(1, dt * 26); this.x += this.v * dt; this.v *= Math.exp(-3.4 * dt); if (this.hit > 3.4) this.reset(0.8 + Math.random() * 0.5); if (Math.random() < 0.3) this.bits.push({ x: this.x + L - this.give - 4, y: 60, vx: -4 + Math.random() * 6, vy: -14 - Math.random() * 8, life: 1.1, color: mix(concrete, road, Math.random()), size: 2 }); }
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.size === 1 || b.vy > -5 || b.vx < -8) b.vy += 210 * dt; if (b.y > 86) { b.y = 86; b.vy *= -0.35; b.vx *= 0.6; } b.life -= dt; } this.bits = this.bits.filter((b) => b.life > 0);
  }
  draw(s: Surface) {
    s.px.set(this.back.px); const shake = this.hit && this.hit < 0.25 ? Math.round(Math.sin(this.t * 90) * 2) : 0, squat = this.hit && this.hit < 0.3 ? 1 : 0, base = ROAD - 20 + shake + squat, px = Math.round(this.x);
    for (let x = 4; x < L - this.give; x++) for (let y = 0; y < 3; y++) if (dither(px + x, y) < 0.75) s.set(px + x, ROAD + 4 + y, INK);
    // Each column moves back by its share of the crush, and buckles up or down.
    const shift = (x: number) => { const near = Math.max(0, (x - (L - 46)) / 46); return this.give * near ** 1.7; };
    const wheel = (cx: number, tilt: number) => { const wx = px + cx - shift(cx), wy = ROAD + shake; s.disc(wx, wy, 6.3, tyre); s.disc(wx + tilt, wy, 3.8, rim); s.disc(wx + tilt, wy, 1.2, tyre); for (let i = 0; i < 3; i++) { const a = this.spin + (i * Math.PI * 2) / 3; s.set(wx + tilt + Math.cos(a) * 2.7, wy + Math.sin(a) * 2.7, tyre); } };
    wheel(14, 0); wheel(58, this.give > 8 ? -1 : 0);
    for (let x = 0; x < L; x++) { const near = Math.max(0, (x - (L - 40)) / 40), to = Math.round(px + x - shift(x)), lift = this.bend[x] * near * this.give * 0.27 - near * this.give * 0.13; for (let y = 0; y < T; y++) { const color = this.art.px[y * L + x]; if (!color) continue; const rough = near * this.give > 5 && dither(x * 3, y * 5) < 0.22; s.set(to, Math.round(base + y - 1 + lift * (1 - y / 30)), rough ? mix(color, INK, 0.45) : this.give > 6 && x > 67 && y > 11 && y < 15 ? glass : color); } }
    for (const b of this.bits) s.rect(b.x, b.y, b.size, b.size, b.color); if (this.hit && this.hit < 0.12) s.light(WALL, 66, 40, WHITE, 0.9);
    s.rect(4, 4, 64, 16, INK); s.text("DAMAGE", 7, 6, stripe); s.rect(7, 15, 58, 2, road); s.rect(7, 15, (58 * this.percent * (this.hit ? Math.min(1, this.hit * 5) : 0)) / 100, 2, tail); s.text(`${Math.round(this.hit ? Math.abs(this.crush * 5) : Math.abs(this.v))} KM/H`, 74, 6, WHITE);
  }
}
export const damage: SceneModule = { cells: [W, H], warm: 1.62, label: "A car drives into a wall and its front crumples.", hint: "Press to send the next one in faster.", create: () => new Damage() };
