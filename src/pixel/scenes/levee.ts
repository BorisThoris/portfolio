import { INK, Surface, WHITE, dither, hex, mix, random } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, GROUND = 74, DAM = 88;
const skyTop = hex("#1d2c3c"), skyLow = hex("#5d7680"), sea = hex("#2e8296"), seaDeep = hex("#14465a"), foam = hex("#dff4ec"), sand = hex("#c89a5b"), sandDark = hex("#8a6033"), sandLight = hex("#ecc98a"), grass = hex("#58803f"), grassDark = hex("#36562c"), soil = hex("#5a4030"), wall = hex("#ead9b8"), roof = hex("#b8452f"), window = hex("#ffd166"), rain = hex("#8fb1ba"), cloud = hex("#33424e");
class Levee implements Actor {
  private t = 0; private n = DAM; private high = new Float32Array(DAM); private speed = new Float32Array(DAM); private bags: { x: number; y: number; to: number }[] = []; private storm = 0; private flood = 0; private flash = 0; private next = 2; private drops: { x: number; y: number; v: number }[] = [];
  constructor() { const roll = random(8); for (let i = 0; i < 90; i++) this.drops.push({ x: roll() * W, y: roll() * H, v: 130 + roll() * 60 }); for (let i = 0; i < 12; i++) this.add(true); }
  private add(now = false) { const i = this.bags.length; let row = 0, left = i; while (left >= 5 - row && row < 4) { left -= 5 - row; row++; } if (row >= 4) return; const to = GROUND - 6 - row * 5; this.bags.push({ x: DAM - 2 + left * 9 + row * 4.5, y: now ? to : -8 - Math.random() * 12, to }); }
  private get top() { return Math.min(GROUND, ...this.bags.filter((b) => b.y >= b.to).map((b) => b.to)); }
  press(x: number) { if (x < DAM) { for (let i = 0; i < DAM; i++) this.speed[i] -= 120 * Math.exp(-(((i - x) / 6) ** 2)); beep(300, 0.2, "sine", 0.08, 90); } else { if (this.bags.length >= 14) this.bags = this.bags.slice(0, 10); this.add(); beep(170, 0.08, "triangle", 0.12, 90); } }
  step(dt: number) {
    this.t += dt; this.storm = (Math.sin(this.t * 0.35) + 1) / 2; this.flash = Math.max(0, this.flash - dt * 3); if (this.storm > 0.7 && Math.random() < dt * 0.5) { this.flash = 1; beep(60, 0.7, "sawtooth", 0.06, 30); }
    const { high, speed, n } = this; speed[0] += Math.sin(this.t * 2.3) * (90 + this.storm * 190) * dt; speed[1] += Math.sin(this.t * 2.3) * 120 * dt;
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) { const a = high[Math.max(0, i - 1)], b = high[Math.min(n - 1, i + 1)]; speed[i] += ((a + b) / 2 - high[i]) * 260 * dt - high[i] * 1.5 * dt; }
    for (let i = 0; i < n; i++) { speed[i] *= Math.exp(-0.55 * dt); high[i] += speed[i] * dt; high[i] = Math.max(-16, Math.min(18, high[i])); }
    if (this.level(n - 2) < this.top - 1) this.flood = Math.min(8, this.flood + dt * 5); else this.flood = Math.max(0, this.flood - dt * 0.7);
    for (const b of this.bags) if (b.y < b.to) { b.y = Math.min(b.to, b.y + 130 * dt); if (b.y === b.to) beep(80, 0.05, "square", 0.05); }
    if ((this.next -= dt) < 0) { if (this.bags.length < 14) this.add(); else this.bags = this.bags.slice(0, 11); this.next = 2.4; }
    for (const d of this.drops) { d.y += d.v * dt; d.x -= d.v * 0.3 * dt; if (d.y > H || d.x < 0) { d.y = -4; d.x = Math.random() * (W + 30); } }
  }
  private level(i: number) { return 62 - this.storm * 6 - this.high[Math.max(0, Math.min(this.n - 1, i | 0))]; }
  draw(s: Surface) {
    s.gradient(0, 0, W, GROUND, [mix(skyTop, INK, this.storm * 0.4), skyLow], 5); if (this.flash > 0.5) { for (let i = 0; i < s.px.length; i++) if (dither(i % W, (i / W) | 0) < this.flash * 0.6) s.px[i] = mix(s.px[i], WHITE, 0.6); let x = 40; for (let y = 8; y < 52; y += 6) { const to = x + Math.sin(y * 3.1) * 6; s.line(x, y, to, y + 6, WHITE, 2); x = to; } }
    for (let i = 0; i < 9; i++) { const x = ((i * 27 + this.t * 5) % (W + 50)) - 25; s.disc(x, 5 + (i % 3) * 3, 11 + (i % 4) * 2, i & 1 ? cloud : mix(cloud, INK, 0.25)); }
    s.rect(DAM, GROUND, W, H, soil); s.rect(DAM, GROUND, W, 3, grass); for (let x = DAM; x < W; x += 3) s.set(x, GROUND + 3 + (x % 2), grassDark);
    for (const [x, tall] of [[132, 18], [147, 14]] as const) { s.rect(x, GROUND - tall, 13, tall, wall); for (let k = 0; k < 7; k++) s.rect(x - 2 + k, GROUND - tall - k, 17 - k * 2, 1, roof); s.rect(x + 2, GROUND - tall + 4, 3, 4, window); s.rect(x + 8, GROUND - tall + 4, 3, 4, window); s.rect(x + 5, GROUND - 7, 3, 7, roof); }
    for (let x = 0; x < DAM + 2; x++) { const top = Math.round(this.level(x)); for (let y = top; y < H; y++) { const deep = y - top; s.set(x, y, deep < 1 ? foam : deep < 3 && dither(x, y) < 0.5 ? foam : mix(sea, seaDeep, Math.floor((deep / 34) * 5 + dither(x, y)) / 5)); } }
    if (this.flood > 0.5) for (let x = DAM + 44; x < W; x++) for (let y = GROUND - Math.round(this.flood + Math.sin(x * 0.4 + this.t * 5)); y < GROUND; y++) s.set(x, y, dither(x, y) < 0.8 ? sea : s.get(x, y));
    for (const b of this.bags) { s.rect(b.x, b.y, 10, 6, INK); s.rect(b.x + 1, b.y, 8, 5, sand); s.rect(b.x + 1, b.y, 8, 1, sandLight); s.rect(b.x + 1, b.y + 4, 8, 1, sandDark); s.rect(b.x, b.y + 1, 1, 3, sandDark); s.set(b.x + 4, b.y + 2, sandDark); }
    if (this.high[this.n - 1] > 5) for (let i = 0; i < 9; i++) s.rect(DAM - 4 + Math.sin(i * 7 + this.t * 20) * 6, this.top - 4 - ((i * 5 + this.t * 40) % 16), 1, 2, foam);
    for (const d of this.drops) if (d.v < 145 + this.storm * 60) s.line(d.x, d.y, d.x - 1, d.y + 3, rain);
    s.rect(4, 4, 56, 11, INK); s.text("SURGE", 7, 6, foam); for (let i = 0; i < 5; i++) s.rect(39 + i * 4, 6, 3, 7, this.storm * 5 > i ? (i > 3 ? roof : window) : cloud);
  }
}
export const levee: SceneModule = { cells: [W, H], warm: 2, label: "Waves roll at a sandbag wall in front of two houses.", hint: "Press the wall to drop a sandbag, or the sea to make a splash.", create: () => new Levee() };
