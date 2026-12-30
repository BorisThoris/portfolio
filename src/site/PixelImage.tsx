// A picture that arrives in coarse, dithered cells and sharpens in steps once it is on screen.
import { useEffect, useRef, useState } from "react";
import { getSettings } from "../pixel/stage";
import { dither } from "../pixel/surface";

const STEPS = [64, 112, 200, 0];
const LEVELS = 9; // shades a channel in the first step
export function PixelImage({ src, alt, eager = false, width, height }: { src: string; alt: string; eager?: boolean; width?: number; height?: number }) {
  const holder = useRef<HTMLSpanElement>(null), image = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const timer = useRef(0);

  useEffect(() => { if (image.current?.complete && image.current.naturalWidth) setReady(true); }, []);
  useEffect(() => {
    const picture = image.current, screen = canvas.current;
    if (!ready || !picture || !screen || !STEPS[step]) return;
    const box = holder.current!.getBoundingClientRect(), across = STEPS[step], down = Math.max(1, Math.round((across * box.height) / Math.max(1, box.width)));
    screen.width = across; screen.height = down;
    const scale = Math.max(across / picture.naturalWidth, down / picture.naturalHeight), w = picture.naturalWidth * scale, h = picture.naturalHeight * scale;
    const context = screen.getContext("2d", { willReadFrequently: true })!;
    context.imageSmoothingQuality = "high";
    context.drawImage(picture, (across - w) / 2, 0, w, h);
    if (step) return;
    const cells = context.getImageData(0, 0, across, down), { data } = cells;
    for (let i = 0; i < data.length; i++) if ((i & 3) < 3) data[i] = (Math.min(LEVELS - 1, Math.floor((data[i] / 255) * (LEVELS - 1) + dither((i >> 2) % across, ((i >> 2) / across) | 0) * 0.8 + 0.1)) * 255) / (LEVELS - 1);
    context.putImageData(cells, 0, 0);
  }, [ready, step]);

  useEffect(() => {
    if (!ready) return;
    const last = STEPS.length - 1;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      if (getSettings().still) return setStep(last);
      timer.current = window.setInterval(() => setStep((now) => { if (now + 1 >= last) window.clearInterval(timer.current); return Math.min(last, now + 1); }), 130);
    }, { rootMargin: "0px 0px -8% 0px" });
    watch.observe(holder.current!);
    return () => { watch.disconnect(); window.clearInterval(timer.current); };
  }, [ready]);

  return (
    <span ref={holder} className="pixel-image" style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}>
      <img ref={image} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onLoad={() => setReady(true)} />
      <canvas ref={canvas} aria-hidden="true" hidden={!ready || !STEPS[step]} />
    </span>
  );
}
