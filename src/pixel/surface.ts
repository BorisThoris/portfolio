// A small picture the code owns pixel by pixel. Nothing here is smoothed: every shape is
// painted as whole cells, and soft light is made with an ordered dither.

/** A colour packed the way ImageData wants it (0xAABBGGRR on little-endian machines). */
export type Color = number;

export function hex(value: string): Color {
  const n = parseInt(value.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}
export function mix(a: Color, b: Color, t: number): Color {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  const r = (a & 255) + ((b & 255) - (a & 255)) * k;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k;
  const l = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * k;
  return ((255 << 24) | ((l & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
}
export const INK = hex("#0b1418");
export const WHITE = hex("#fdf6e3");

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 0..1 threshold of the 4x4 ordered dither at a cell. */
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** Repeatable noise, so a picture is the same on every visit. */
export function random(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 5 x 7 capitals, digits and signs; five column bytes each, low bit on top.
const GLYPHS: Record<string, string> = {
  "!": "00005f0000", "%": "2313086462", "&": "3649562050", "'": "0008070300", "(": "001c224100", ")": "0041221c00",
  "+": "08083e0808", ",": "0080703000", "-": "0808080808", ".": "0000606000", "/": "2010080402", ":": "0000140000", "?": "0201590906",
  $: "242a7f2a12", "#": "147f147f14", "=": "1414141414", ">": "0041221408", "<": "0008142241",
  "0": "3e5149453e", "1": "00427f4000", "2": "7249494946", "3": "2141494d33", "4": "1814127f10",
  "5": "2745454539", "6": "3c4a494931", "7": "4121110907", "8": "3649494936", "9": "464949291e",
  A: "7c1211127c", B: "7f49494936", C: "3e41414122", D: "7f4141413e", E: "7f49494941", F: "7f09090901", G: "3e41415173",
  H: "7f0808087f", I: "00417f4100", J: "2040413f01", K: "7f08142241", L: "7f40404040", M: "7f021c027f", N: "7f0408107f",
  O: "3e4141413e", P: "7f09090906", Q: "3e4151215e", R: "7f09192946", S: "2649494932", T: "03017f0103", U: "3f4040403f",
  V: "1f2040201f", W: "3f4038403f", X: "6314081463", Y: "0304780403", Z: "6159494d43",
};
/** Is this dot of a letter lit? x 0..4, y 0..6. */
export function glyphDot(letter: string, x: number, y: number) {
  const code = GLYPHS[letter];
  return Boolean(code && (parseInt(code.slice(x * 2, x * 2 + 2), 16) >> y) & 1);
}
export const textWidth = (text: string, scale = 1) => (text.length * 6 - 1) * scale;

export type Sprite = { w: number; h: number; px: Uint32Array };
/** Text art to sprite: one letter a cell, "." is see-through. */
export function sprite(rows: string[], colors: Record<string, string>): Sprite {
  const w = Math.max(...rows.map((row) => row.length));
  const px = new Uint32Array(w * rows.length);
  const table = Object.fromEntries(Object.entries(colors).map(([key, value]) => [key, hex(value)]));
  rows.forEach((row, y) => [...row].forEach((cell, x) => { px[y * w + x] = table[cell] ?? 0; }));
  return { w, h: rows.length, px };
}

export class Surface {
  readonly image: ImageData;
  readonly px: Uint32Array;
  constructor(readonly w: number, readonly h: number) {
    this.image = new ImageData(w, h);
    this.px = new Uint32Array(this.image.data.buffer);
  }
  clear(color: Color) { this.px.fill(color); }
  set(x: number, y: number, color: Color) {
    x |= 0; y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = color;
  }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[(y | 0) * this.w + (x | 0)] : 0; }
  rect(x: number, y: number, w: number, h: number, color: Color) {
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w)), y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) if (x1 > x0) this.px.fill(color, yy * this.w + x0, yy * this.w + x1);
  }
  frame(x: number, y: number, w: number, h: number, color: Color) {
    this.rect(x, y, w, 1, color); this.rect(x, y + h - 1, w, 1, color);
    this.rect(x, y, 1, h, color); this.rect(x + w - 1, y, 1, h, color);
  }
  line(x0: number, y0: number, x1: number, y1: number, color: Color, thick = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const off = (thick - 1) / 2;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps, y = y0 + ((y1 - y0) * i) / steps;
      if (thick === 1) this.set(Math.round(x), Math.round(y), color); else this.rect(x - off, y - off, thick, thick, color);
    }
  }
  disc(cx: number, cy: number, r: number, color: Color) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.set(x, y, color);
  }
  ring(cx: number, cy: number, r: number, color: Color, thick = 1) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d > r - thick) this.set(x, y, color);
    }
  }
  /** A ball lit from the upper left in three flat tones with a glint. */
  ball(cx: number, cy: number, r: number, base: Color, dark: Color, light: Color) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x - cx) / r, dy = (y - cy) / r, d = dx * dx + dy * dy;
      if (d > 1) continue;
      const lit = -dx * 0.6 - dy * 0.75 + (1 - d) * 0.35;
      this.set(x, y, lit > 0.55 ? light : lit < -0.12 ? dark : base);
    }
    this.set(cx - r * 0.45, cy - r * 0.5, WHITE);
  }
  /** Vertical blend between colours, stepped with the dither. */
  gradient(x: number, y: number, w: number, h: number, colors: Color[], bands = 4) {
    const steps = (colors.length - 1) * bands;
    const ramp = Array.from({ length: steps + 1 }, (_, i) => mix(colors[Math.min(colors.length - 2, (i / bands) | 0)], colors[Math.min(colors.length - 1, ((i / bands) | 0) + 1)], i === steps ? 1 : (i % bands) / bands));
    const x0 = Math.max(0, x | 0), x1 = Math.min(this.w, (x + w) | 0);
    for (let yy = Math.max(0, y | 0); yy < Math.min(this.h, y + h); yy++) {
      const at = ((yy - y) / h) * steps, low = Math.min(steps - 1, at | 0), part = at - low;
      for (let xx = x0; xx < x1; xx++) this.px[yy * this.w + xx] = ramp[part > dither(xx, yy) ? low + 1 : low];
    }
  }
  /** A pool of light: cells near the lamp move toward its colour, thinning out by dither. */
  light(cx: number, cy: number, r: number, color: Color, strength = 0.5) {
    for (let y = Math.max(0, (cy - r) | 0); y < Math.min(this.h, cy + r); y++) for (let x = Math.max(0, (cx - r) | 0); x < Math.min(this.w, cx + r); x++) {
      const fall = 1 - Math.hypot(x - cx, y - cy) / r;
      if (fall <= 0) continue;
      const level = Math.floor(fall * 4 + dither(x, y)) / 4;
      if (level > 0) { const at = y * this.w + x; this.px[at] = mix(this.px[at], color, level * strength); }
    }
  }
  text(text: string, x: number, y: number, color: Color, scale = 1, shadow?: Color) {
    if (shadow !== undefined) this.text(text, x + scale, y + scale, shadow, scale);
    [...text.toUpperCase()].forEach((letter, i) => {
      for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 8; gy++)
        if (glyphDot(letter, gx, gy)) this.rect(x + (i * 6 + gx) * scale, y + gy * scale, scale, scale, color);
    });
  }
  sprite(art: Sprite, x: number, y: number, scale = 1, flip = false) {
    for (let sy = 0; sy < art.h; sy++) for (let sx = 0; sx < art.w; sx++) {
      const color = art.px[sy * art.w + (flip ? art.w - 1 - sx : sx)];
      if (color) { if (scale === 1) this.set(Math.round(x) + sx, Math.round(y) + sy, color); else this.rect(Math.round(x) + sx * scale, Math.round(y) + sy * scale, scale, scale, color); }
    }
  }
}
