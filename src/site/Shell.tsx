import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { change, useSettings, type Sky } from "../pixel/stage";
import { formatDate } from "../lib/format";
import { Icon } from "./Icon";

export const EMAIL = "mailto:borisbostandzhiev@yahoo.com";
export const floors = [
  { id: "roof", name: "Roof" },
  { id: "projects", name: "Projects" },
  { id: "releases", name: "Releases" },
  { id: "problems", name: "Problems" },
  { id: "work", name: "Work" },
  { id: "everything", name: "Everything" },
  { id: "contact", name: "Contact" },
] as const;

const skies: Sky[] = ["auto", "day", "dusk", "night"];
const skyNames: Record<Sky, string> = { auto: "your own time", day: "day", dusk: "dusk", night: "night" };
function Switches() {
  const { still, sound, sky } = useSettings();
  const next = skies[(skies.indexOf(sky) + 1) % skies.length];
  return (
    <div className="switches" role="group" aria-label="How the page behaves">
      <button type="button" onClick={() => change({ sky: next })} aria-label={`Sky: ${skyNames[sky]}. Change to ${skyNames[next]}`} title={`Sky: ${skyNames[sky]}`}><Icon name={sky} /></button>
      <button type="button" onClick={() => change({ still: !still })} aria-pressed={still} aria-label="Hold all motion" title={still ? "Let it move" : "Hold all motion"}><Icon name={still ? "play" : "pause"} /></button>
      <button type="button" onClick={() => change({ sound: !sound })} aria-pressed={sound} aria-label="Sound" title={sound ? "Sound is on" : "Sound is off"}><Icon name={sound ? "sound" : "mute"} /></button>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const links = floors.slice(1);
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  return (
    <header className="header">
      <a className="skip" href="#content">Skip to content</a>
      <Link className="header__name" to="/#roof">Boris Bostandzhiev</Link>
      <button type="button" className="header__menu" aria-expanded={open} aria-controls="site-nav" aria-label="Menu" onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} /></button>
      <nav id="site-nav" aria-label="Site" data-open={open || undefined}>
        {links.map((floor) => <Link key={floor.id} to={`/#${floor.id}`} onClick={() => setOpen(false)}>{floor.name}</Link>)}
        <Link to="/cv-print" onClick={() => setOpen(false)}>Résumé</Link>
      </nav>
      <Switches />
    </header>
  );
}

/** The lift beside the page: the cab stands where you are, the buttons take you there. */
export function Lift() {
  const cab = useRef<HTMLDivElement>(null), shaft = useRef<HTMLElement>(null);
  const [here, setHere] = useState(0);
  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const stops = floors.slice(1).map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? 0), eye = window.innerHeight * 0.4;
      let at = 0;
      for (let i = 0; i < stops.length; i++) if (stops[i] <= eye) at = i + Math.min(1, i + 1 < stops.length ? (eye - stops[i]) / Math.max(1, stops[i + 1] - stops[i]) : 0);
      if (window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 4) at = stops.length - 1;
      const buttons = shaft.current?.querySelectorAll<HTMLElement>("a");
      if (!buttons?.length || !cab.current) return;
      const low = Math.floor(at), from = buttons[low].offsetTop, to = buttons[Math.min(buttons.length - 1, low + 1)].offsetTop;
      cab.current.style.transform = `translateY(${Math.round((from + (to - from) * (at - low)) / 3) * 3}px)`;
      setHere(Math.round(at));
    };
    const ask = () => { frame ||= requestAnimationFrame(place); };
    place();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, []);
  return (
    <div className="shaft">
      <nav ref={shaft} className="lift" aria-label="Floors">
        <div ref={cab} className="lift__cab" aria-hidden="true"><span className="lift__face" /></div>
        {floors.slice(1).map((floor, i) => (
          <Link key={floor.id} to={`/#${floor.id}`} aria-current={here === i ? "true" : undefined}><span className="lift__number" aria-hidden="true">{floors.length - 2 - i || "G"}</span><span className="lift__name">{floor.name}</span></Link>
        ))}
      </nav>
    </div>
  );
}

const commit = __BUILD_COMMIT__;
export function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} Boris Bostandzhiev, Sofia</span>
      <span>Built <time dateTime={__BUILD_TIME__}>{formatDate(__BUILD_TIME__)}</time>{commit ? <> from <a href={`https://github.com/BorisThoris/portfolio/commit/${commit}`} target="_blank" rel="noreferrer">{commit.slice(0, 7)}</a></> : null}</span>
    </footer>
  );
}

export function Out({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noreferrer">{children}<Icon name="out" /></a>;
}
