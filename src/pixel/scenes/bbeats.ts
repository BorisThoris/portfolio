import { INK, Surface, hex, mix } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, X0 = 27, Y0 = 42, STEP = 8, ROW = 9;
const bg = hex("#101a22"), panel = hex("#1a2933"), off = hex("#263a46"), off2 = hex("#30495a"), text = hex("#a9c3c4"), head = hex("#fdf6e3");
const tracks = [
  { name: "KIK", color: hex("#ff6b4a"), beats: "x...x...x...x.x.", play: () => beep(150, 0.16, "sine", 0.22, 42) },
  { name: "SNR", color: hex("#ffc93c"), beats: "....x.......x...", play: () => { beep(230, 0.08, "triangle", 0.12, 120); beep(1900, 0.05, "square", 0.012); } },
  { name: "HAT", color: hex("#7fe0c4"), beats: "x.xxx.x.x.xxx.xx", play: () => beep(7200, 0.025, "square", 0.012) },
  { name: "BAS", color: hex("#5bb4ff"), beats: "x..x..x.x..x..x.", play: (i: number) => beep([55, 55, 65, 82][(i >> 2) & 3], 0.2, "sawtooth", 0.06) },
  { name: "KEY", color: hex("#d08bff"), beats: "..x...x.x..x....", play: (i: number) => beep([440, 523, 659, 784, 587][i % 5], 0.22, "square", 0.028) },
];

class BBeats implements Actor {
  private clock = 0; private at = -1; private t = 0; private grid = tracks.map((track) => [...track.beats].map((beat) => beat === "x"));
  private flash = tracks.map(() => 0); private bars = new Float32Array(26); private ink = 0;
  press(x: number, y: number) {
    const column = Math.floor((x - X0) / STEP), row = Math.floor((y - Y0) / ROW);
    if (column >= 0 && column < 16 && row >= 0 && row < 5) { this.grid[row][column] = !this.grid[row][column]; if (this.grid[row][column]) tracks[row].play(column); } else { this.ink = 1; this.grid = this.grid.map((line) => line.map((on) => (Math.random() < 0.2 ? !on : on))); }
  }
  step(dt: number) {
    this.t += dt; this.clock += dt; this.ink = Math.max(0, this.ink - dt * 3);
    if (this.clock > 0.125) { this.clock %= 0.125; this.at = (this.at + 1) % 16; this.grid.forEach((line, i) => { if (line[this.at]) { this.flash[i] = 1; tracks[i].play(this.at); for (let b = 0; b < this.bars.length; b++) this.bars[b] = Math.max(this.bars[b], Math.exp(-(((b - i * 5.4 - 2) / 3) ** 2)) * (0.65 + 0.35 * Math.sin(b * 3 + this.at * 5))); } }); }
    this.flash = this.flash.map((f) => Math.max(0, f - dt * 5)); this.bars.forEach((v, i) => { this.bars[i] = v * Math.exp(-4.5 * dt); });
  }
  draw(s: Surface) {
    s.clear(bg); s.rect(3, 3, W - 6, 33, panel); s.rect(3, 38, W - 6, 51, panel);
    for (let i = 0; i < 26; i++) { const top = Math.round(this.bars[i] * 13), color = tracks[Math.min(4, (i / 5.4) | 0)].color; for (let k = 0; k < 13; k++) s.rect(6 + i * 5.7, 32 - k * 2, 4, 1, k < top ? (k > 10 ? head : color) : off); }
    tracks.forEach((track, row) => {
      const y = Y0 + row * ROW; s.text(track.name, 6, y, mix(text, track.color, 0.3 + this.flash[row] * 0.7));
      for (let i = 0; i < 16; i++) { const x = X0 + i * STEP, now = i === this.at, on = this.grid[row][i]; s.rect(x, y, 7, 7, INK); s.rect(x, y, 6, 6, on ? (now ? head : track.color) : now ? off2 : (i >> 2) & 1 ? off : mix(off, bg, 0.35)); if (on && !now) { s.rect(x, y, 6, 1, mix(track.color, head, 0.5)); s.rect(x, y + 5, 6, 1, mix(track.color, INK, 0.35)); } if (on && now) s.light(x + 3, y + 3, 9, track.color, 0.5); }
    });
    s.rect(X0 + Math.max(0, this.at) * STEP, 40, 6, 1, head); if (this.ink) s.frame(3, 38, W - 6, 51, head);
    s.rect(6, 92, 5, 5, hex("#7fe0c4")); s.text("120 BPM", 16, 91, text); s.text(`${1 + ((this.t / 2) | 0) % 8}.${1 + (Math.max(0, this.at) >> 2)}`, 134, 91, head);
  }
}
export const bbeats: SceneModule = { cells: [W, H], warm: 1.3, label: "A sixteen-step beat runs in BBeats.", hint: "Press a step to switch it on or off.", create: () => new BBeats() };
