import fs from "node:fs/promises";
import path from "node:path";
import { effectiveMedia } from "./lib/effective-media.mjs";
const root = path.resolve("dist");
const site = "https://boris-portfolio-git.pages.dev";
// Preload the two Latin fonts the first screen is set in, so text is laid out
// once: without them the fallback fonts wrap the hero differently and the page
// jumps when the real fonts arrive.
const fontPreloads = (await fs.readdir(path.join(root, "assets")))
  .filter((file) => /^(jersey-10-latin-400|onest-latin-wght)-normal-.*\.woff2$/.test(file))
  .map((file) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin />`)
  .join("");
const template = (await fs.readFile(path.join(root, "index.html"), "utf8"))
  .replace("</title>", `</title>${fontPreloads}`);
// The hand-picked best picture per project doubles as its link-preview image.
const covers = JSON.parse(await fs.readFile(path.resolve("src/project-covers.json"), "utf8"));
const projects = JSON.parse(await fs.readFile("src/project-data.json", "utf8"));
const access = JSON.parse(await fs.readFile("src/project-access.json", "utf8"));
const analysis = JSON.parse(
  await fs.readFile("src/repo-analysis.json", "utf8"),
);
const visible = projects.filter(
  (project) =>
    analysis.find((row) => row.slug === project.slug)?.showcaseTier !==
    "excluded",
);
const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
// Projects with a painted room need no picture before the first paint.
const painted = new Set([...(await fs.readFile("src/pixel/scenes/index.ts", "utf8")).match(/rooms[^{]*\{([\s\S]*?)\}/)[1].matchAll(/"?([a-z0-9-]+)"?\s*(?::|,)/g)].map((match) => match[1]));
const routes = [
  {
    route: "/",
    title: "Boris Bostandzhiev | Full-stack Engineer & Creative Developer",
    description:
      "Boris Bostandzhiev is a full-stack engineer in Sofia. See VoiceDrift on Steam, his games, music tools and mods, and his product work.",
  },
  {
    route: "/cv-print",
    title: "Résumé | Boris Bostandzhiev",
    description:
      "Professional experience, technical capabilities, and selected projects by Boris Bostandzhiev, full-stack engineer in Sofia.",
  },
  ...visible.map((project) => ({
    route: `/projects/${project.slug}`,
    title: `${project.title} | Boris Bostandzhiev`,
    description: project.description,
    project,
  })),
];
for (const { route, title, description, project } of routes) {
  const entry = access[project?.slug];
  const availability = entry ? `<section><h2>${escape(entry.label)}</h2><p>${escape(entry.status)}</p><p>Environment: ${escape(entry.environment)}</p><pre>${escape(entry.instructions)}</pre>${entry.downloadUrl ? `<p><a href="${escape(entry.downloadUrl)}">${escape(entry.downloadLabel || "Download")}</a></p>` : ""}</section>` : "";
  const cover = project ? covers[project.slug] : undefined;
  const image = cover ? `${site}${cover}` : entry?.kind === "web" && entry.images[0]?.path ? `${site}${entry.images[0].path}` : entry && entry.kind !== "web" ? `${site}${entry.images[0]?.path ?? "/social-preview-v6.png"}` : project?.screenshot
    ? `${site}${project.screenshot}`
    : `${site}/social-preview-v6.png`;
  let html = template.replace(
    /<title>.*?<\/title>/s,
    `<title>${escape(title)}</title>`,
  );
  html = html.replace(
    /<link data-project-preload[^>]*>/,
    !project ? (route === "/" ? template.match(/<link data-project-preload[^>]*>/)[0] : "")
      : painted.has(project.slug) ? ""
      : `<link rel="preload" as="image" href="/project-previews/${project.slug}-960.webp" fetchpriority="high" />`,
  );
  const setMeta = (attribute, name, content) => {
    const pattern = new RegExp(
      `<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*\\/?>`,
      "g",
    );
    html = html.replace(
      pattern,
      `<meta ${attribute}="${name}" content="${escape(content)}" />`,
    );
  };
  setMeta("name", "description", description);
  for (const prefix of ["og", "twitter"]) {
    const attr = prefix === "og" ? "property" : "name";
    setMeta(attr, `${prefix}:title`, title);
    setMeta(attr, `${prefix}:description`, description);
    setMeta(attr, `${prefix}:image`, image);
    setMeta(
      attr,
      `${prefix}:image:alt`,
      project
        ? entry?.transcriptUrl ? `${project.title}: captured console output` : entry && entry.kind !== "web" && !entry.images.length ? `${project.title}: capture unavailable` : `${project.title} screenshot`
        : "Pixel-art Sofia with the name Boris Bostandzhiev as rooftop letters",
    );
  }
  setMeta("property", "og:url", `${site}${route}`);
  setMeta("property", "og:image:secure_url", image);
  html = html.replace(
    /<meta property="og:image:(?:width|height|type)"[^>]*>/g,
    "",
  );
  html = html.replace(
    /<link rel="canonical"[^>]*>/,
    `<link rel="canonical" href="${site}${route}" />`,
  );
  const schema = project
    ? {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        description,
        url: `${site}${route}`,
        author: { "@type": "Person", name: "Boris Bostandzhiev" },
      }
    : {
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Boris Bostandzhiev",
        url: site,
        jobTitle: "Full-stack Engineer",
        sameAs: [
          "https://github.com/BorisThoris",
          "https://www.linkedin.com/in/boris-bostandzhiev/",
        ],
      };
  html = html.replace(
    /<script id="site-schema"[^>]*>[\s\S]*?<\/script>/,
    `<script id="site-schema" type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`,
  );
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript><main style="max-width:44rem;margin:4rem auto;padding:1rem 1.25rem;font:16px/1.6 system-ui,sans-serif;color:CanvasText;background:Canvas"><h1>${escape(project?.title ?? "Boris Bostandzhiev")}</h1><p>${escape(description)}</p>${availability}${project?.deploymentUrl && (!entry || entry.kind === "web") ? `<p><a href="${escape(project.deploymentUrl)}">Open live project</a></p>` : ""}<p>This portfolio uses JavaScript for interactive browsing.</p><a href="/">Portfolio</a> · <a href="mailto:borisbostandzhiev@yahoo.com">Contact Boris</a><ul>${visible.filter(p => access[p.slug]?.kind !== "archive").map((p) => `<li><a href="/projects/${p.slug}">${escape(p.title)}</a></li>`).join("")}</ul><details><summary>Historical archives</summary><ul>${visible.filter(p => access[p.slug]?.kind === "archive").map(p => `<li><a href="/projects/${p.slug}">${escape(p.title)}</a></li>`).join("")}</ul></details></main></noscript>`,
  );
  const directory = path.join(root, route);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "index.html"), html);
}
await fs.writeFile(
  path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(({ route }) => `<url><loc>${site}${route}</loc></url>`).join("")}</urlset>\n`,
);
await fs.writeFile(
  path.join(root, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`,
);
console.log(
  `Generated metadata and no-JavaScript fallback for ${routes.length} routes, sitemap.xml, and robots.txt.`,
);

// Every known route has its own HTML. Cloudflare can therefore serve a real
// HTTP 404 for unknown URLs while React renders the matching recovery screen.
await fs.writeFile(
  path.join(root, "404.html"),
  template
    .replace(/<link data-project-preload[^>]*>/, "")
    .replace(
      /<title>.*?<\/title>/s,
      "<title>Page not found | Boris Bostandzhiev</title>",
    )
    .replace(
      "</head>",
      '<meta name="robots" content="noindex, follow" /></head>',
    )
    .replace(
      /<noscript>[\s\S]*?<\/noscript>/,
      '<noscript><h1>Page not found</h1><p><a href="/">Return to the portfolio</a></p></noscript>',
    ),
);

// A public inventory of the exact effective media exposed by the React UI.
const media = effectiveMedia(
  JSON.parse(await fs.readFile("src/project-details.json", "utf8")),
  JSON.parse(await fs.readFile("src/project-media-overrides.json", "utf8")),
  access);
await fs.writeFile(path.join(root, "project-media.json"), JSON.stringify(Object.fromEntries(
  Object.entries(media).map(([slug, details]) => [slug,
    [...(details.trailers ?? []), ...(details.videos ?? [])]
      .filter((clip, index, clips) => clips.findIndex(other => other.url === clip.url) === index)
  ]).filter(([, clips]) => clips.length)
), null, 2));
