import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { caseStudies } from "../content/caseStudies";
import { home, shipped } from "../content/home";
import { capabilityGroups, contactLinks, experiences } from "../content/profile";
import { formatDate } from "../lib/format";
import { getProjectAccess } from "../projectAccess";
import { projectStatus } from "../projectStatus";
import { tractionSummary } from "../projectTraction";
import { getProject, visibleProjects, type Project } from "../projects";
import { rooms } from "../pixel/scenes";
import { countedOn, DEMO, itch, projectFigures, steam, steamFigures, storeLinks, type Figure } from "./figures";
import { Hero } from "./Hero";
import { Picture } from "./Picture";
import { PixelImage } from "./PixelImage";
import { EMAIL, Footer, Header, Lift, Out } from "./Shell";

export function Home() {
  return (
    <>
      <Header />
      <main id="content" tabIndex={-1}>
        <Hero />
        <div className="building">
          <Lift />
          <div className="floors">
            <Projects />
            <Releases />
            <Problems />
            <Work />
            <Everything />
            <Contact />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export function Figures({ list }: { list: Figure[] }) {
  return <dl className="figures">{list.map((figure) => <div key={figure.label}><dt>{figure.url ? <a href={figure.url} target="_blank" rel="noreferrer">{figure.label}</a> : figure.label}</dt><dd>{figure.value}</dd></div>)}</dl>;
}

/** What a visitor can do with a project right away. */
export function firstDoor(project: Project) {
  const live = projectStatus(project).key === "live" ? project.deploymentUrl : undefined;
  const shop = storeLinks(project.slug)[0];
  if (shop?.shop === "Steam") return { href: shop.url, label: "Get it on Steam" };
  if (live) return { href: live, label: project.tags.some((tag) => /game|arcade|roguelite/i.test(tag)) ? "Play it" : "Open it" };
  if (shop) return { href: shop.url, label: "Get it on itch.io" };
  return null;
}

function Room({ slug }: { slug: string }) {
  const project = getProject(slug)!, scene = rooms[slug], door = firstDoor(project), figure = projectFigures(slug)[0];
  return (
    <article className={`room${scene.narrow ? " room--wide" : ""}`}>
      <Picture project={project} />
      <div className="room__sign">
        <h3><Link to={`/projects/${slug}`}>{project.title}</Link></h3>
        <p>{project.subtitle}</p>
        <div className="room__foot">
          {door ? <Out className="button button--small" href={door.href}>{door.label}</Out> : <Link className="button button--small" to={`/projects/${slug}`}>See it</Link>}
          {slug === "voicedrift" ? <Out className="button button--small" href={DEMO}>Free demo</Out> : null}
          {figure ? <span className="room__figure"><b>{figure.value}</b> {figure.label}</span> : null}
        </div>
      </div>
    </article>
  );
}
function Projects() {
  return (
    <section id="projects" className="floor" aria-labelledby="projects-title">
      <header className="floor__head"><h2 id="projects-title">Projects</h2><p>Real screenshots. The checkered button on each one swaps it for a pixel version that paints itself and answers when you press it.</p></header>
      <div className="rooms">{Object.keys(rooms).filter((slug) => getProject(slug)).map((slug) => <Room key={slug} slug={slug} />)}</div>
    </section>
  );
}

function Releases() {
  return (
    <section id="releases" className="floor" aria-labelledby="releases-title">
      <header className="floor__head"><h2 id="releases-title">Releases</h2><p>On Steam, itch.io and Nexus Mods. A job counts these numbers twice a day; the last count was on {formatDate(countedOn)}.</p></header>
      {steam.map((game) => (
        <article className="steam" key={game.key}>
          <Link className="steam__art" to={`/projects/${game.project}`}><PixelImage src="/native/voicedrift/cover.webp" alt={`${game.title} on Steam`} width={920} height={430} /></Link>
          <div>
            <h3>{game.title}</h3>
            <p>{getProject(game.project)?.description}</p>
            <p className="steam__price"><b>{game.price}</b>{game.discount ? <> <s>{game.fullPrice}</s> {game.discount}% off</> : null}</p>
            <div className="actions"><Out className="button button--main" href={game.url}>Steam page</Out>{game.demo ? <Out className="button" href={DEMO}>Free demo</Out> : null}</div>
            {game.latest ? <p className="quiet">Latest: {game.latest.title}, {formatDate(game.latest.date)}</p> : null}
          </div>
          <Figures list={steamFigures(game)} />
        </article>
      ))}
      <h3 className="shelf__title">On itch.io</h3>
      <ul className="shelf">
        {itch.map((item) => (
          <li key={item.key}><a href={item.url} target="_blank" rel="noreferrer">
            <PixelImage src={`/project-previews/${item.project}-480.webp`} alt="" width={16} height={10} />
            <strong>{item.title.replace(/\s*[🔮\[].*$/u, "")}</strong><span className="price">{item.price}</span>
          </a></li>
        ))}
      </ul>
      <div className="split">
        <div><h3>{tractionSummary.title}</h3><p>{tractionSummary.lede}</p><Figures list={tractionSummary.stats} /></div>
        <div>
          <h3>Lately</h3>
          <ol className="log">{shipped.map((item) => <li key={item.title}><time dateTime={item.date}>{formatDate(item.date)}</time><Link to={`/projects/${item.slug}`}>{item.title}</Link><span>{item.kind}</span></li>)}</ol>
        </div>
      </div>
    </section>
  );
}

function Problems() {
  return (
    <section id="problems" className="floor" aria-labelledby="problems-title">
      <header className="floor__head"><h2 id="problems-title">Problems solved</h2><p>{home.problemsIntro}</p></header>
      <div className="folds">
        {caseStudies.map((study) => (
          <details key={study.slug} id={study.slug} className="fold">
            <summary><span><strong>{study.title}</strong><small>{study.kicker}</small></span></summary>
            <div className="fold__body study">
              <h3>What was wrong</h3><p>{study.problem}</p>
              <h3>What I did</h3><p>{study.approach}</p>
              <h3>The hard part</h3><p>{study.hardPart}</p>
              <h3>How it ended</h3><p>{study.outcome}</p>
              <Tags list={study.tags} />
              {getProject(study.projectSlug) ? <p><Link to={`/projects/${study.projectSlug}`}>See {getProject(study.projectSlug)!.title}</Link></p> : null}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
export const Tags = ({ list }: { list: string[] }) => <ul className="tags" aria-label="Technologies">{list.map((tag) => <li key={tag}>{tag}</li>)}</ul>;

function Work() {
  return (
    <section id="work" className="floor" aria-labelledby="work-title">
      <header className="floor__head"><h2 id="work-title">Work</h2><p>{home.experienceIntro}</p></header>
      <div className="folds">
        {experiences.map((job, i) => (
          <details key={job.company} className="fold" open={i === 0}>
            <summary>
              <span className="job__logo" aria-hidden="true">{job.logos?.length ? <PixelImage src={job.logos[0]} alt="" width={1} height={1} /> : job.initials}</span>
              <span><strong>{job.company}</strong><small>{job.role}</small></span><small className="job__when">{job.tenure}</small>
            </summary>
            <div className="fold__body">
              <p>{job.summary}</p>
              <ul className="bullets">{job.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
              {job.detailSections?.map((part) => <div key={part.title}><h3>{part.title}</h3><ul className="bullets">{part.items.map((item) => <li key={item}>{item}</li>)}</ul></div>)}
              <Tags list={job.stack} />
              {job.company !== "Independent Products" && job.contextProjects?.length ? (
                <><h3>What the products were</h3><ul className="contexts">{job.contextProjects.map((item) => <li key={item.title}><strong>{item.title}</strong><p>{item.relationshipText}</p><p className="quiet">{item.summary} {item.sourceUrl ? <Out href={item.sourceUrl}>{item.sourceLabel}</Out> : null}</p></li>)}</ul></>
              ) : null}
            </div>
          </details>
        ))}
      </div>
      <dl className="skills">{capabilityGroups.map((group) => <div key={group.title}><dt>{group.title}</dt><dd>{group.purpose}<Tags list={[...group.primary, ...group.skills]} /></dd></div>)}</dl>
      <p><Link className="button" to="/cv-print">Résumé to print</Link></p>
    </section>
  );
}

const filters = [
  { key: "all", name: "All", fits: () => true },
  { key: "live", name: "Runs in the browser", fits: (p: Project) => projectStatus(p).key === "live" },
  { key: "release", name: "Released", fits: (p: Project) => storeLinks(p.slug).length > 0 || projectStatus(p).key === "release" },
  { key: "native", name: "Desktop, mobile and mods", fits: (p: Project) => getProjectAccess(p.slug)?.kind === "native" },
  { key: "archive", name: "Archive", fits: (p: Project) => projectStatus(p).key === "archive" },
];
// Rooms first, then the rest; the archive waits at the bottom.
const order = Object.keys(rooms);
const place = (project: Project) => (projectStatus(project).key === "archive" ? 1000 : 0) + (order.includes(project.slug) ? order.indexOf(project.slug) : 100);
const everything = [...visibleProjects].sort((a, b) => place(a) - place(b));
function Everything() {
  const [filter, setFilter] = useState("all"), [query, setQuery] = useState("");
  const words = useDeferredValue(query).toLowerCase().split(/\s+/).filter(Boolean);
  const list = everything.filter((project) => filters.find(({ key }) => key === filter)!.fits(project) && words.every((word) => `${project.title} ${project.subtitle} ${project.tags.join(" ")} ${project.slug}`.toLowerCase().includes(word)));
  return (
    <section id="everything" className="floor" aria-labelledby="everything-title">
      <header className="floor__head"><h2 id="everything-title">Everything</h2><p>All {visibleProjects.length} projects since 2018, unfinished ones too. A green light means the demo answered its last daily check.</p></header>
      <div className="search">
        <label htmlFor="find" className="hidden">Search projects</label>
        <input id="find" type="search" placeholder="Search by name or technology" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div role="group" aria-label="Show">{filters.map((item) => <button key={item.key} type="button" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.name}</button>)}</div>
      </div>
      <p className="hidden" role="status">{list.length} projects</p>
      {list.length ? (
        <ul className="windows">
          {list.map((project) => { const status = projectStatus(project); return (
            <li key={project.slug}><Link to={`/projects/${project.slug}`}>
              <PixelImage src={`/project-previews/${project.slug}-480.webp`} alt="" width={16} height={10} />
              <strong>{project.title}</strong><span className={`light light--${status.key}`}>{status.label}</span>
            </Link></li>
          ); })}
        </ul>
      ) : <p>Nothing here matches “{query}”. <button type="button" className="textual" onClick={() => { setQuery(""); setFilter("all"); }}>Show everything</button></p>}
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="floor floor--ground" aria-labelledby="contact-title">
      <header className="floor__head"><h2 id="contact-title">{home.contactTitle}</h2><p>{home.contactDescription}</p></header>
      <a className="mail" href={EMAIL}>borisbostandzhiev<wbr />@yahoo.com</a>
      <ul className="contact">{contactLinks.filter((link) => link.label !== "Email").map((link) => <li key={link.label}>{link.external ? <Out className="button" href={link.href}>{link.label}</Out> : link.href.startsWith("/") ? <Link className="button" to={link.href}>Résumé</Link> : <a className="button" href={link.href}>{link.label}</a>}</li>)}</ul>
    </section>
  );
}
