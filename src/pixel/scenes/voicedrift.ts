// A plain voice goes in on the left, someone else comes out on the right. A press swaps the
// face; the same 441 pixels fly to their new places on springs. Below, the desktop pet.
import { INK, WHITE, Surface, hex, mix, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const CELL = 21, SHEET = 8;
type Voice = { at: number; name: string; color: Color; wave: (p: number) => number; note: number };
const voices: Voice[] = [
  { at: 34, name: "DARK KNIGHT", color: hex("#a066e8"), wave: (p) => Math.sign(Math.sin(p)) * 0.7 + Math.sin(p * 0.5) * 0.3, note: 70 },
  { at: 5, name: "ROBOT", color: hex("#5bb4ff"), wave: (p) => Math.sign(Math.sin(p)) * 0.9, note: 160 },
  { at: 12, name: "GHOST", color: hex("#e8f2ee"), wave: (p) => Math.sin(p) * Math.sin(p * 0.13) * 0.9, note: 520 },
  { at: 17, name: "CHIPMUNK", color: hex("#d79a5e"), wave: (p) => Math.sin(p * 2.6) * 0.75, note: 880 },
  { at: 4, name: "MONSTER", color: hex("#ffc93c"), wave: (p) => Math.sin(p * 0.42) + Math.sin(p * 3) * 0.12, note: 55 },
  { at: 7, name: "ALIEN", color: hex("#8fe35a"), wave: (p) => Math.sin(p + Math.sin(p * 3) * 1.6) * 0.8, note: 330 },
  { at: 24, name: "DRAGON", color: hex("#4cc24a"), wave: (p) => ((p / Math.PI) % 2) - 1, note: 90 },
  { at: 6, name: "RADIO", color: hex("#7fe0c4"), wave: (p) => Math.round(Math.sin(p) * 3) / 3.4, note: 240 },
];
let faces: Uint32Array | null = null;
const waiting = new Set<() => void>();
function loadFaces() {
  if (faces) return;
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    faces = new Uint32Array(context.getImageData(0, 0, image.width, image.height).data.buffer);
    waiting.forEach((tell) => tell()); waiting.clear();
  };
  image.src = "/pixel/voicedrift-faces.png";
}
const facePixel = (index: number, x: number, y: number) => {
  const color = faces?.[((((index / SHEET) | 0) * CELL + y) * SHEET * CELL) + (index % SHEET) * CELL + x] ?? 0;
  return color >>> 24 > 127 ? color : 0;
};

const wall = hex("#15272e"), wallLow = hex("#1d363e"), grid = hex("#24434c"), desk = hex("#0f1b20"), rim = hex("#4d6a70"), metal = hex("#2b4249"), plain = hex("#7fd6a8"), bar = hex("#24505f"), barLight = hex("#3a7384");

class VoiceDrift implements Actor {
  private t = 0; private which = 0; private next = 6; private hop = 0;
  private pet = 30; private way = 1;
  private at = new Float32Array(CELL * CELL * 2); private speed = new Float32Array(CELL * CELL * 2); private color = new Uint32Array(CELL * CELL);
  constructor(private w: number, private h: number) { loadFaces(); if (faces) this.wear(); else waiting.add(() => this.wear()); }
  private get zoom() { return this.w > 250 ? 3 : 2; }
  private wear() { for (let i = 0; i < this.color.length; i++) this.color[i] = facePixel(voices[this.which].at, i % CELL, (i / CELL) | 0); }
  press() {
    this.which = (this.which + 1) % voices.length; this.next = 7; this.hop = 1;
    for (let i = 0; i < this.speed.length; i += 2) { const x = (i / 2) % CELL - 10, y = ((i / 2 / CELL) | 0) - 10; this.speed[i] += (x * 14 - y * 26) * (0.7 + Math.random() * 0.6); this.speed[i + 1] += (y * 14 + x * 26) * (0.7 + Math.random() * 0.6); }
    this.wear();
    const { note } = voices[this.which]; beep(note, 0.16, "sawtooth", 0.05); beep(note * 1.5, 0.22, "square", 0.02);
  }
  step(dt: number) {
    this.t += dt; if ((this.next -= dt) < 0) this.press();
    const drag = Math.exp(-7 * dt);
    for (let i = 0; i < this.at.length; i++) { this.speed[i] = (this.speed[i] - this.at[i] * 160 * dt) * drag; this.at[i] += this.speed[i] * dt; }
    this.pet += this.way * 13 * dt; if (this.pet > this.w - 40) this.way = -1; if (this.pet < 14) this.way = 1;
    this.hop = Math.max(0, this.hop - dt * 1.8);
  }
  draw(s: Surface) {
    const { w, h, zoom } = this, voice = voices[this.which], cy = Math.round(h * 0.42), cx = w >> 1, r = Math.round(CELL * zoom * 0.5) + 9;
    const loud = Math.max(0, Math.sin(this.t * 2.1)) * (0.55 + 0.45 * Math.sin(this.t * 11)) * 0.9 + 0.1;
    s.gradient(0, 0, w, h - 14, [wall, wallLow], 3);
    for (let x = cx % 12; x < w; x += 12) s.rect(x, 0, 1, h - 14, grid); for (let y = cy % 12; y < h - 14; y += 12) s.rect(0, y, w, 1, grid);
    for (let x = 6; x < cx - r - 2; x++) { const y = Math.sin(x * 0.19 - this.t * 13) * 12 * loud * (0.7 + 0.3 * Math.sin(x * 0.05)); s.rect(x, cy + Math.min(0, y), 1, Math.abs(y) + 1, plain); }
    for (let x = cx + r + 3; x < w - 6; x++) { const y = voice.wave((x - cx) * 0.21 - this.t * 13) * 15 * loud; s.rect(x, cy + Math.min(0, y), 1, Math.abs(y) + 1, voice.color); s.set(x, cy + y, WHITE); }
    s.light(cx, cy, r * 1.9, voice.color, 0.3 + loud * 0.25);
    s.disc(cx, cy, r + 2, INK); s.disc(cx, cy, r, rim); s.disc(cx + 1, cy + 1, r - 2, metal); s.disc(cx, cy, r - 5, desk);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 - Math.PI / 2; s.rect(cx + Math.cos(a) * (r - 2.5) - 0.5, cy + Math.sin(a) * (r - 2.5) - 0.5, 2, 2, i / 28 < loud ? voice.color : desk); }
    const x0 = cx - Math.round(CELL * zoom * 0.5), y0 = cy - Math.round(CELL * zoom * 0.5), talk = loud > 0.5 ? 1 : 0;
    for (let i = 0; i < this.color.length; i++) if (this.color[i]) { const gy = (i / CELL) | 0; s.rect(x0 + ((i % CELL) + this.at[i * 2]) * zoom, y0 + (gy + this.at[i * 2 + 1]) * zoom + (gy > 13 ? talk : 0), zoom, zoom, this.color[i]); }
    const label = voice.name, lw = label.length * 6 + 9, ly = cy + r + 5; s.rect(cx - lw / 2, ly, lw, 11, INK); s.text(label, Math.round(cx - lw / 2) + 5, ly + 2, voice.color);
    // The taskbar, and the pet that walks on it.
    s.rect(0, h - 14, w, 14, bar); s.rect(0, h - 14, w, 1, barLight); s.rect(4, h - 10, 6, 6, plain); s.rect(14, h - 10, 22, 6, barLight); s.rect(40, h - 10, 22, 6, mix(bar, INK, 0.3)); s.rect(w - 26, h - 10, 20, 6, mix(bar, INK, 0.3));
    const px = Math.round(this.pet), leg = Math.sin(this.t * 9) > 0 ? 1 : 0, py = h - 14 - 24 - Math.round(Math.sin(this.hop * Math.PI) * 12);
    s.rect(px + 6, py + 20, 3, 4 - leg, INK); s.rect(px + 12, py + 20, 3, 3 + leg, INK);
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const color = facePixel(voice.at, this.way > 0 ? x : CELL - 1 - x, y); if (color) s.set(px + x, py + y + leg, color); }
  }
}
export const voicedrift: SceneModule = {
  cells: [336, 128], narrow: [168, 128], warm: 0.4,
  label: "A voice goes into VoiceDrift and comes out as someone else.", hint: "Press to change the voice.",
  create: (w, h) => new VoiceDrift(w, h),
};
