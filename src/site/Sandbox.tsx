import { useEffect, useRef, useState } from "react";
import { START_EVENT, type Sandbox as SandboxData } from "../content/sandboxes";
import { PixelImage } from "./PixelImage";
import { Out } from "./Shell";

/** A live build inside the page. Nothing loads until the visitor asks, and only one runs at a time. */
export function Sandbox({ sandbox, resting }: { sandbox: SandboxData; resting: boolean }) {
  const [run, setRun] = useState(0), [loaded, setLoaded] = useState(false);
  const shell = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), playing = run > 0;
  useEffect(() => { if (run) window.dispatchEvent(new CustomEvent(START_EVENT, { detail: sandbox.slug })); }, [run, sandbox.slug]);
  useEffect(() => {
    const other = (event: Event) => { if ((event as CustomEvent<string>).detail !== sandbox.slug) setRun(0); };
    window.addEventListener(START_EVENT, other);
    return () => window.removeEventListener(START_EVENT, other);
  }, [sandbox.slug]);
  const start = () => { setLoaded(false); setRun((now) => now + 1); };
  const verb = sandbox.shelf === "apps" ? "Open" : "Play";
  return (
    <section className="sandbox" id="play" aria-labelledby="sandbox-title">
      <h2 id="sandbox-title">{verb} it here</h2>
      <p>{sandbox.dare}</p>
      <div className="sandbox__screen" ref={shell} data-playing={playing || undefined}>
        {playing ? (
          <>
            <iframe key={run} ref={frame} src={sandbox.frameUrl ?? sandbox.url} title={`${sandbox.name}, the live build`} allow="autoplay; fullscreen; gamepad; clipboard-write" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={() => { setLoaded(true); frame.current?.focus(); }} />
            {!loaded ? <p className="sandbox__wait" role="status">Loading {sandbox.name}…</p> : null}
          </>
        ) : (
          <div className="sandbox__poster">
            <PixelImage src={`/project-previews/${sandbox.slug}-960.webp`} alt="" />
            {resting ? <p className="sandbox__wait">The demo did not answer its last daily check, so it is not loaded here.</p> : <button type="button" className="button button--main" onClick={start}>{verb} {sandbox.name}</button>}
          </div>
        )}
      </div>
      <div className="sandbox__bar">
        <ul aria-label="Controls">{sandbox.controls.map((control) => <li key={control}>{control}</li>)}{sandbox.bootSeconds > 5 ? <li>Takes about {sandbox.bootSeconds} seconds to load</li> : null}</ul>
        <div className="actions">
          {playing ? <><button type="button" className="button button--small" onClick={start}>Restart</button><button type="button" className="button button--small" onClick={() => shell.current?.requestFullscreen?.().catch(() => window.open(sandbox.url, "_blank", "noopener"))}>Full screen</button><button type="button" className="button button--small" onClick={() => setRun(0)}>Stop</button></> : null}
          <Out className="button button--small" href={sandbox.url}>Open in a new tab</Out>
        </div>
      </div>
    </section>
  );
}
