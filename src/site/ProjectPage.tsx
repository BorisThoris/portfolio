import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { caseStudies } from "../content/caseStudies";
import { getSandbox } from "../content/sandboxes";
import { formatDate, formatDuration, humanize } from "../lib/format";
import { mediaRatio, projectClips } from "../lib/projectMedia";
import { getProjectAccess } from "../projectAccess";
import { getProjectDetails } from "../projectDetails";
import { projectStatus } from "../projectStatus";
import { getProjectTraction } from "../projectTraction";
import { getProject, type Project, type ProjectImage } from "../projects";
import { rooms } from "../pixel/scenes";
import { countedOn, DEMO, projectFigures, storeLinks } from "./figures";
import { Figures, firstDoor, Tags } from "./Home";
import { Icon } from "./Icon";
import { NotFound } from "./NotFound";
import { Picture } from "./Picture";
import { PixelImage } from "./PixelImage";
import { Sandbox } from "./Sandbox";
import { Footer, Header, Out } from "./Shell";

const toys: Record<string, ComponentType> = {
  helloword: lazy(() => import("../toys/DonutStudio").then((m) => ({ default: m.DonutStudio }))),
  "boris-rep": lazy(() => import("../toys/IntegerFitToy").then((m) => ({ default: m.IntegerFitToy }))),
  "weighted-draw-engine": lazy(() => import("../toys/WeightedDrawLab").then((m) => ({ default: m.WeightedDrawLab }))),
  "dynamic-damage": lazy(() => import("../toys/CrashSwitch").then((m) => ({ default: m.CrashSwitch }))),
};

export function ProjectPage() {
  const project = getProject(useParams().slug);
  return project ? <Content key={project.slug} project={project} /> : <NotFound />;
}

function gallery(images: ProjectImage[], native: boolean) {
  if (native) return images.filter((image, i) => i > 0 || images.length === 1);
  const order = ["desktop", "mobile", "full"];
  return images.filter((image) => order.includes(image.profile)).sort((a, b) => order.indexOf(a.profile) - order.indexOf(b.profile));
}

function Content({ project }: { project: Project }) {
  const { slug } = project, access = getProjectAccess(slug), details = getProjectDetails(slug), status = projectStatus(project), native = Boolean(access && access.kind !== "web");
  const scene = rooms[slug], Toy = toys[slug], sandbox = getSandbox(slug), door = firstDoor(project), shops = storeLinks(slug).filter((shop) => shop.url !== door?.href);
  const figures = projectFigures(slug), links = (getProjectTraction(slug)?.links ?? []).filter((link) => link.url !== door?.href && !shops.some((shop) => shop.url === link.url));
  const clips = projectClips(slug), shots = gallery(details?.images ?? [], native), artwork = details?.artwork ?? [];
  const studies = caseStudies.filter((study) => study.projectSlug === slug), repository = access ? access.sourceUrl : details?.links?.repository;
  const run = access?.instructions || details?.runtime?.runCommand;
  const facts: [string, ReactNode][] = [
    ["Status", <span className={`light light--${status.key}`}>{status.label}</span>],
    ["Kind", access?.label ?? "Web application"],
    ["Runs on", access?.environment ?? details?.stack?.runtimeTargets?.join(", ")],
    ["Made with", [details?.stack?.framework, details?.stack?.language].filter(Boolean).join(", ")],
    ["Tested with", details?.stack?.testing?.join(", ")],
    ["Last change", formatDate(details?.git?.lastCommitDate)],
  ];
  const doors = Object.keys(rooms).filter((other) => getProject(other)), at = doors.indexOf(slug);
  const next = Array.from({ length: 4 }, (_, i) => getProject(doors[(at + 1 + i) % doors.length])!);
  return (
    <>
      <Header />
      <main id="content" tabIndex={-1} className="project">
        <p><Link className="back" to="/#everything"><Icon name="back" />All projects</Link></p>
        <header className="project__head">
          <h1>{project.title}</h1>
          <p className="project__subtitle">{project.subtitle}</p>
          <div className="actions">
            {door ? <Out className="button button--main" href={door.href}>{door.label}</Out> : null}
            {slug === "voicedrift" ? <Out className="button" href={DEMO}>Free demo</Out> : null}
            {shops.map((shop) => <Out className="button" key={shop.url} href={shop.url}>{storeLinks(slug).length > 2 ? shop.title.split(/ [-–—] /)[0] : shop.shop}{shop.price && shop.price !== "Free" ? `, ${shop.price}` : ""}</Out>)}
            {access?.downloadUrl ? <a className="button" href={access.downloadUrl} download>{access.downloadLabel ?? "Download"}<Icon name="down" /></a> : null}
            {repository ? <Out className="button" href={repository}>Source</Out> : null}
          </div>
        </header>
        <div className="project__stage">{scene ? <Picture project={project} eager /> : <PixelImage src={`/project-previews/${slug}-960.webp`} alt={`${project.title}: its main view`} eager />}</div>
        <div className="project__body">
          <div>
            <p className="project__lead">{project.description}</p>
            <Tags list={project.tags} />
            {figures.length ? <><h2>In numbers</h2><Figures list={figures} /><p className="quiet">Last count on {formatDate(countedOn)}.</p></> : null}
            {links.length ? <><h2>Where to find it</h2><ul className="links">{links.map((link) => <li key={link.url}><Out href={link.url}>{link.label}</Out></li>)}</ul></> : null}
          </div>
          <dl className="facts">{facts.filter(([, value]) => value).map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
        </div>
        {sandbox ? <Sandbox sandbox={sandbox} resting={status.key !== "live"} /> : null}
        {Toy ? <Suspense fallback={<p role="status">Loading…</p>}><Toy /></Suspense> : null}
        {clips.length ? (
          <section id="watch" aria-labelledby="watch-title"><h2 id="watch-title">Watch</h2>
            <ul className="clips">{clips.map((clip) => (
              <li key={clip.url} style={clip.kind === "video" ? { flexGrow: mediaRatio(clip), flexBasis: `${mediaRatio(clip) * 15}rem` } : undefined}>
                {clip.kind === "video" ? <video controls preload="none" playsInline poster={clip.poster} src={clip.url} style={{ aspectRatio: mediaRatio(clip) }} aria-label={clip.title} /> : null}
                {clip.kind === "video" ? <p>{clip.title}{clip.duration ? <span className="quiet"> {formatDuration(clip.duration)}</span> : null}</p> : <Out className="button" href={clip.url}>{clip.title}{clip.kind === "youtube" ? " on YouTube" : ""}</Out>}
              </li>
            ))}</ul>
          </section>
        ) : null}
        {studies.map((study) => (
          <section className="study" key={study.slug} aria-labelledby={study.slug}>
            <h2 id={study.slug}>{study.title}</h2>
            <h3>What was wrong</h3><p>{study.problem}</p><h3>What I did</h3><p>{study.approach}</p><h3>The hard part</h3><p>{study.hardPart}</p><h3>How it ended</h3><p>{study.outcome}</p>
          </section>
        ))}
        {access || run ? (
          <section className="access" aria-labelledby="access-title"><h2 id="access-title">Running it</h2>
            {access?.status ? <p>{access.status}</p> : null}
            {run ? (/\n|npm|node |dotnet|python/.test(run) ? <pre tabIndex={0}><code>{run}</code></pre> : <p>{run}</p>) : null}
            {access?.transcriptUrl ? <p><a href={access.transcriptUrl}>Read the captured console output</a></p> : null}
            {access?.transcriptUrl && access.captureNote ? <p className="quiet">{access.captureNote}</p> : null}
            {access?.creditsUrl ? <p><a href={access.creditsUrl}>Artwork credits and licences</a></p> : null}
            {access?.sourceStatus ? <p className="quiet">{access.sourceStatus}</p> : null}
          </section>
        ) : null}
        {shots.length ? (
          <section aria-labelledby="shots-title"><h2 id="shots-title">Screenshots</h2>
            {access?.captureNote && !access.transcriptUrl ? <p className="quiet">{access.captureNote}</p> : null}
            <ul className="shots">{shots.map((shot) => { const name = shot.caption ?? humanize(shot.profile); return <li key={shot.path} className={shot.profile === "mobile" || (shot.width && shot.height && shot.height > shot.width) ? "is-tall" : undefined}><a href={shot.path} target="_blank" rel="noreferrer"><img src={shot.path} alt={`${project.title}: ${name}`} loading="lazy" decoding="async" width={shot.width} height={shot.height} /><span>{name}</span></a></li>; })}</ul>
          </section>
        ) : null}
        {artwork.length ? (
          <section id="artwork" aria-labelledby="artwork-title"><h2 id="artwork-title">Posters and artwork</h2>
            <ul className="shots">{artwork.map((art) => <li key={art.id} className={art.orientation === "portrait" ? "is-tall" : undefined}><a href={art.url} target="_blank" rel="noreferrer"><img src={art.url} alt={art.title ?? `${project.title} ${art.role ?? "artwork"}`} loading="lazy" decoding="async" width={art.width} height={art.height} /><span>{art.title ?? humanize(art.role ?? "Artwork")}</span></a></li>)}</ul>
          </section>
        ) : null}
        <nav aria-labelledby="next-title"><h2 id="next-title">Next doors</h2>
          <ul className="windows windows--four">{next.map((other) => <li key={other.slug}><Link to={`/projects/${other.slug}`}><PixelImage src={`/project-previews/${other.slug}-480.webp`} alt="" width={16} height={10} /><strong>{other.title}</strong></Link></li>)}</ul>
        </nav>
      </main>
      <Footer />
    </>
  );
}
