// A hoodie on a turntable: the cloth is a flat picture wrapped round a cylinder, cell by cell.
import { INK, Surface, WHITE, dither, glyphDot, hex, mix, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, CX = 80;
const wall = hex("#23262d"), wallLow = hex("#343942"), floor = hex("#4b525c"), floorLight = hex("#6d7682"), rail = hex("#9aa5ad"), lamp = hex("#fff1c4");
const cloths = [["#d9402f", "#fdf6e3"], ["#1d2126", "#ffc93c"], ["#e8dfc8", "#d9402f"], ["#2f6f62", "#fdf6e3"], ["#3b56a8", "#ffd9a0"]].map((set) => set.map(hex));
class Showroom implements Actor {
  private turn = 0.3; private speed = 0.9; private which = 0; private next = 8; private swap = 0; private t = 0; private drag: number | null = null;
  point(x: number, _y: number, inside: boolean) { if (inside && this.drag !== null) this.speed = Math.max(-6, Math.min(6, this.speed + (x - this.drag) * 0.06)); this.drag = inside ? x : null; }
  press() { this.which = (this.which + 1) % cloths.length; this.swap = 1; this.speed = 7; this.next = 8; beep(400, 0.12, "triangle", 0.08, 800); }
  step(dt: number) { this.t += dt; this.turn += this.speed * dt; this.speed += (0.9 - this.speed) * dt * 1.1; this.swap = Math.max(0, this.swap - dt * 2.2); if ((this.next -= dt) < 0) this.press(); }
  /** The print, by angle round the body and height: chest lettering, a back badge, seams. */
  private print(angle: number, y: number, cloth: Color, ink: Color): Color {
    const a = ((angle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI, front = a * 21;
    if (Math.abs(a) < 1.25) { const gx = Math.floor(front + 18), letter = "BOSTAN"[Math.floor(gx / 6)]; if (y >= 40 && y < 47 && letter && glyphDot(letter, gx % 6, y - 40)) return ink; if (y > 54 && y < 67 && Math.abs(front) < 13 - (66 - y) * 0.35 && (y === 55 || Math.abs(Math.abs(front) - (12.4 - (66 - y) * 0.35)) < 1)) return mix(cloth, INK, 0.4); if (y < 38 && y > 30 && Math.abs(Math.abs(front) - 3) < 0.8) return WHITE; }
    const back = (a > 0 ? a - Math.PI : a + Math.PI) * 21, d = Math.hypot(back, (y - 47) * 1.05);
    if (d < 13 && (d > 11 || (Math.abs(back) < 7 && Math.abs(y - 47 - Math.abs(back) * 0.4) < 2) || (Math.abs(back) < 3 && y > 40 && y < 47))) return ink;
    return y > 68 ? mix(cloth, INK, (Math.floor(front) & 1) * 0.22 + 0.12) : cloth;
  }
  draw(s: Surface) {
    s.gradient(0, 0, W, 78, [wall, wallLow], 4); for (let x = 8; x < W; x += 24) s.rect(x, 0, 1, 78, wall); s.gradient(0, 78, W, 22, [floorLight, floor], 3);
    s.rect(8, 20, 34, 2, rail); s.rect(118, 20, 34, 2, rail); cloths.forEach(([cloth], i) => { const x = i < 3 ? 11 + i * 10 : 121 + (i - 3) * 14; s.rect(x + 3, 17, 1, 5, rail); s.rect(x, 22, 8, 24, cloth); s.rect(x + 6, 22, 2, 24, mix(cloth, INK, 0.35)); s.rect(x, 44, 8, 2, mix(cloth, INK, 0.25)); });
    for (const x of [52, 80, 108]) { s.rect(x - 4, 0, 8, 4, INK); s.rect(x - 2, 4, 4, 1, lamp); } for (let y = 5; y < 84; y++) for (let x = 0; x < W; x++) if (Math.abs(x - CX) < 9 + y * 0.42 && dither(x, y) < 0.18) s.set(x, y, mix(s.get(x, y), lamp, 0.45));
    for (let y = -7; y <= 7; y++) for (let x = -38; x <= 38; x++) if ((x / 38) ** 2 + (y / 7) ** 2 < 1) { s.set(CX + x, 86 + y, INK); s.set(CX + x, 84 + y, (x / 35) ** 2 + (y / 5.6) ** 2 < 1 ? floorLight : rail); } for (let i = 0; i < 10; i++) { const a = this.turn + (i / 10) * Math.PI * 2; if (Math.sin(a) > -0.2) s.rect(CX + Math.cos(a) * 34, 84 + Math.sin(a) * 5.3, 2, 1, lamp); }
    const [cloth, ink] = cloths[this.which], face = Math.cos(this.turn), wide = 0.72 + 0.28 * Math.abs(face), shadeOf = (color: Color, n: number, x: number, y: number) => mix(color, INK, Math.max(0, Math.floor((n * 0.62 + 0.06) * 5 + dither(x, y) * 0.9) / 5));
    // Sleeves swing round with the body: the one further away is drawn first.
    const sleeve = (side: number) => { const reach = side * face; for (let k = 0; k < 40; k++) { const sx = CX + reach * (19 + k * 0.17), sy = 31 + k, fat = 6.4 - k * 0.035; for (let q = -fat; q <= fat; q++) s.set(sx + q, sy, Math.abs(q) > fat - 1 ? INK : shadeOf(k > 36 ? mix(cloth, INK, 0.25) : cloth, Math.max(0, q / fat) * 0.8 + 0.12, sx + q, sy)); } };
    const first = Math.sin(this.turn) > 0 ? -1 : 1; sleeve(first); if (Math.abs(face) < 0.45) sleeve(-first);
    for (let y = 26; y < 73; y++) { const half = (y < 33 ? 13 + (y - 26) * 1.05 : 20 + (y > 68 ? -(y - 68) * 0.5 : 0)) * wide; for (let x = -half; x <= half; x++) { const u = x / half; const edge = Math.abs(x) > half - 1; s.set(CX + x, y, edge ? INK : shadeOf(this.print(Math.asin(u * 0.98) + this.turn, y, cloth, ink), Math.max(0, u) ** 1.6 + (u < -0.8 ? 0.25 : 0), CX + x, y)); } }
    if (Math.abs(face) >= 0.45) sleeve(-first);
    for (let y = 14; y < 32; y++) { const half = Math.sqrt(Math.max(0, 1 - ((y - 24) / 10) ** 2)) * 11 * (0.85 + 0.15 * Math.abs(face)); for (let x = -half; x <= half; x++) { const d = Math.hypot((x - Math.sin(-this.turn) * 5) / 6.4, (y - 24) / 6.6), hole = face > 0.15 && d < 1; s.set(CX + x, y, Math.abs(x) > half - 1 || (face > 0.15 && Math.abs(d - 1) < 0.13) ? INK : hole ? mix(cloth, INK, 0.72) : shadeOf(cloth, Math.max(0, x / half), CX + x, y)); } }
    if (this.swap) for (let y = 10; y < 78; y++) for (let x = CX - 34; x < CX + 34; x++) if (dither(x, y) < this.swap) s.set(x, y, mix(s.get(x, y), lamp, 0.75));
  }
}
export const showroom: SceneModule = { cells: [W, H], warm: 0.5, label: "A Bostan hoodie turns on a showroom stand.", hint: "Press for the next colour; sweep across it to spin it.", create: () => new Showroom() };
