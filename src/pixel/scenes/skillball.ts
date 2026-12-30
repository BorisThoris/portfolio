// One rule: you only move by firing, the other way.
import { INK, Surface, WHITE, hex, mix, random, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100;
const floorA = hex("#2c5f73"), floorB = hex("#326b80"), line = hex("#4d8ea2"), wall = hex("#f2b134"), wallDark = hex("#a8621f"), ball = hex("#ff5d73"), ballDark = hex("#a82a4c"), ballLight = hex("#ffb0a8"), foe = hex("#8de06a"), foeDark = hex("#3d8a3a"), shot = hex("#ffe27a"), steel = hex("#dfe9ea");
type Dot = { x: number; y: number; vx: number; vy: number };
class SkillBall implements Actor {
  private t = 0; private me: Dot = { x: 40, y: 54, vx: 30, vy: 12 }; private foes: (Dot & { hp: number })[] = []; private shots: (Dot & { life: number })[] = []; private bits: (Dot & { life: number; color: Color })[] = [];
  private angle = 0; private next = 0.8; private score = 0; private shake = 0; private arena = new Surface(W, H);
  constructor() {
    const s = this.arena, roll = random(3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s.set(x, y, ((x >> 3) + (y >> 3)) & 1 ? floorA : floorB);
    s.ring(80, 50, 24, line, 1); s.rect(80, 5, 1, 90, line); for (let i = 0; i < 40; i++) s.set(roll() * W, roll() * H, line);
    s.rect(0, 0, W, 5, wall); s.rect(0, H - 5, W, 5, wallDark); s.rect(0, 0, 5, H, wall); s.rect(W - 5, 0, 5, H, wallDark); for (let x = 0; x < W; x += 10) { s.rect(x, 0, 5, 4, INK); s.rect(x, H - 4, 5, 4, INK); }
    for (let i = 0; i < 4; i++) this.spawn();
  }
  private spawn() { this.foes.push({ x: 90 + Math.random() * 55, y: 15 + Math.random() * 70, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, hp: 1 }); }
  press(x: number, y: number) { this.fire(x, y); this.next = 2.4; }
  private fire(x: number, y: number) {
    const { me } = this; this.angle = Math.atan2(y - me.y, x - me.x); const cx = Math.cos(this.angle), cy = Math.sin(this.angle);
    this.shots.push({ x: me.x + cx * 11, y: me.y + cy * 11, vx: cx * 190, vy: cy * 190, life: 1.2 }); me.vx -= cx * 78; me.vy -= cy * 78; this.shake = 0.12; beep(520, 0.1, "square", 0.05, 110);
    for (let i = 0; i < 6; i++) this.bits.push({ x: me.x + cx * 11, y: me.y + cy * 11, vx: cx * 40 + (Math.random() - 0.5) * 50, vy: cy * 40 + (Math.random() - 0.5) * 50, life: 0.25, color: shot });
  }
  private bounce(d: Dot, r: number) { if (d.x < 5 + r || d.x > W - 5 - r) { d.vx = -d.vx * 0.9; d.x = Math.max(5 + r, Math.min(W - 5 - r, d.x)); } if (d.y < 5 + r || d.y > H - 5 - r) { d.vy = -d.vy * 0.9; d.y = Math.max(5 + r, Math.min(H - 5 - r, d.y)); } }
  step(dt: number) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt); const { me } = this;
    if ((this.next -= dt) < 0) { const near = [...this.foes].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (near) this.fire(near.x + near.vx * 0.2, near.y + near.vy * 0.2); this.next = 0.85; }
    for (const d of [me, ...this.foes, ...this.shots, ...this.bits]) { d.x += d.vx * dt; d.y += d.vy * dt; }
    me.vx *= Math.exp(-0.9 * dt); me.vy *= Math.exp(-0.9 * dt); this.bounce(me, 8); this.foes.forEach((f) => this.bounce(f, 5));
    for (const b of this.shots) { b.life -= dt; if (b.x < 5 || b.x > W - 5 || b.y < 5 || b.y > H - 5) b.life = 0; for (const f of this.foes) if (f.hp && Math.hypot(f.x - b.x, f.y - b.y) < 8) { f.hp = 0; b.life = 0; this.score++; beep(200, 0.16, "sawtooth", 0.05, 50); for (let i = 0; i < 26; i++) { const a = Math.random() * 7, v = 20 + Math.random() * 80; this.bits.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3 + Math.random() * 0.5, color: i % 3 ? foe : foeDark }); } } }
    this.bits.forEach((b) => { b.life -= dt; b.vx *= 0.95; b.vy *= 0.95; }); this.bits = this.bits.filter((b) => b.life > 0); this.shots = this.shots.filter((b) => b.life > 0); this.foes = this.foes.filter((f) => f.hp); while (this.foes.length < 4) this.spawn();
  }
  draw(s: Surface) {
    s.px.set(this.arena.px); const { me } = this, kick = this.shake > 0 ? 2 : 0;
    for (const f of this.foes) { s.disc(f.x + 2, f.y + 3, 5, mix(floorA, INK, 0.5)); const w = Math.sin(this.t * 6 + f.x) > 0 ? 1 : 0; s.disc(f.x, f.y, 5.5, INK); s.disc(f.x, f.y, 4.6, foe); s.rect(f.x - 4, f.y + 2, 8, 2, foeDark); s.rect(f.x - 3, f.y - 2 + w, 2, 2, INK); s.rect(f.x + 1, f.y - 2 + w, 2, 2, INK); }
    for (const b of this.bits) s.rect(b.x, b.y, 2, 2, b.color); for (const b of this.shots) { s.line(b.x, b.y, b.x - b.vx * 0.04, b.y - b.vy * 0.04, shot, 2); s.rect(b.x - 1, b.y - 1, 3, 3, WHITE); }
    s.disc(me.x + 3, me.y + 4, 8, mix(floorA, INK, 0.5)); const cx = Math.cos(this.angle), cy = Math.sin(this.angle); s.line(me.x + cx * 4, me.y + cy * 4, me.x + cx * (14 - kick), me.y + cy * (14 - kick), INK, 6); s.line(me.x + cx * 5, me.y + cy * 5, me.x + cx * (13 - kick), me.y + cy * (13 - kick), steel, 4);
    s.disc(me.x, me.y, 9, INK); s.ball(me.x, me.y, 8, ball, ballDark, ballLight);
    s.rect(8, 8, 6 * String(this.score).length + 5, 11, INK); s.text(String(this.score), 11, 10, shot);
  }
}
export const skillball: SceneModule = { cells: [W, H], warm: 1.5, label: "A ball in an arena moves by firing its gun.", hint: "Press to shoot; the shot throws you the other way.", create: () => new SkillBall() };
