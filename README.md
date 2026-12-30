# Portfolio

Git-backed portfolio for Boris Bostandzhiev's projects, published at https://boris-portfolio-git.pages.dev/ from the `master` branch.

## Browser demos and native projects

`src/project-access.json` records each project's runtime, verified availability, setup instructions, and media provenance. It is curated separately from generated repository metadata. Native pages use only actual application captures or clearly labelled CLI transcripts in `public/native`; unavailable captures use an explicit placeholder. The browser build, launch and capture helpers skip native applications and empty historical archives.

Downloadable examples include the Java application and the Unity Recorder Windows player. Private project source is not included in public downloads. Larger native builds are not advertised as public downloads until a download host exists. Newly recovered browser apps remain marked locally verified until a public deployment URL is available.

After changing the catalog or native media, run `npm run build` and `npm run check`. Keep screenshots, transcript labels and runtime instructions faithful to the original application. Do not substitute a web recreation for native verification.

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4110/`.

## Local Project Launcher

The portfolio can build and serve the curated project list from `src/project-data.json`.

```bash
npm run projects:status
npm run projects:build
```

Run the portfolio against local build outputs:

```bash
npm run dev:builds
```

Run the portfolio in live mode:

```bash
npm run dev:live
```

`dev:live` probes each project's assigned local URL first. If an app is already running there, the portfolio embeds that live server. If not, it builds the project if needed and serves the local build output on the same port. The portfolio itself runs at `http://127.0.0.1:4110/`.

Start every project with its live dev/server command:

```bash
npm run projects:dev
```

`projects:dev` starts each project from its `runCommand`, writes the runtime status as live, and reuses the portfolio dev server if it is already running.

Each project has a stable port in `src/project-data.json`; avoid starting multiple apps on the same port.

## Design

The page is a building in Sofia, painted pixel by pixel in the browser: the roof at
the visitor's own hour, a lift, and a floor for each part of the portfolio. The
rules are in [docs/DESIGN.md](docs/DESIGN.md).

- `src/pixel/`: the engine (`surface.ts` paints, `stage.ts` keeps the clock, sky and
  sound, `PixelView.tsx` puts a scene on the page) and `scenes/`, one file a picture.
- `src/site/`: the pages and `site.css`. `src/toys/`: working ports on four project pages.
- `src/content/`: the copy. Everything a project says about itself comes through the
  meta sync (below), never by hand.

## Project media

Each repo publishes its own trailers, posters and wallpapers next to its
screenshots and describes them in `project.meta.json`; the portfolio's project
page shows whatever arrives: the trailer in the billboard, a Watch rail, a
Posters & wallpapers rail with downloads, the screenshots and the fact sheet.
The convention and the commands are in [scripts/meta/README.md](scripts/meta/README.md).

The GTA San Andreas page uses the published Personal Fleet Nexus action cut and
its release screenshots. SkillBall, Terraria Depth and marketCheck use verified
screenshots without generated montage films.

## Repo Analysis And Ranking

The home page gives eleven projects a room of their own (`src/pixel/scenes/index.ts`) and lists every visible project on the Everything floor. Ranking metadata lives in `src/repo-analysis.json`; local run/build metadata stays in `src/project-data.json`.

Scan every directory under `C:\Users\Gaming PC\Desktop\Repos` and compare it against the curated scoring:

```bash
npm run repos:analyze
npm run repos:analyze -- --json
```

Scoring uses this weighting:

- Demoability: 35%
- Actual depth/features: 25%
- Visual/demo polish: 15%
- Uniqueness/portfolio value: 15%
- Maintainability/docs/tests: 10%

Duplicate families are kept out of the visible portfolio instead of deleted. For example, `BBeats` is the canonical music-app entry over `MusicalAppReactConcept*`, and `skyfall` is the canonical Skyfall entry over `firstNodeProject*`.

The analyzer scans the main `Desktop/Repos` directory plus any absolute local repository paths registered in `src/project-data.json`, so projects such as `VYB-Chess` remain part of the inventory even when they live elsewhere.

## Preview Build

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4110
```

## Capture Project Screenshots

The portfolio owns the screenshot pipeline. `scripts/project-capture.config.mjs` is the required registry: every project slug has its own route, readiness selector, optional timing overrides, and declarative setup actions for non-default demo states. For example, BBeats opens its editor and creates a starter pattern, while the ThreeJS editor loads its breakable-room component, hides the player overlay, waits for the rendered canvas, and uses a fresh browser per profile to avoid WebGL-context exhaustion. Adding a project without a capture target—or adding an invalid action—makes the command fail instead of silently skipping it.

One command walks that registry and refreshes every project in both states (`images:refresh` remains an alias):

```bash
npm run images:walk
```

For each project, Playwright generates four exact, named profiles:

| Profile | Output | Purpose |
| --- | --- | --- |
| `card` | 1600x900 | Portfolio and printable-CV cards |
| `desktop` | 1440x900 | Desktop review |
| `mobile` | 430x932 | Responsive review |
| `full` | 1440px wide, full page | Long-page archive |

Each profile is written under both `public/project-shots/<project>/stable/` and `public/project-shots/<project>/latest/`:

- `stable` captures the configured public deployment;
- `latest` builds the current local repository and serves static output on an isolated ephemeral port, so an unrelated process cannot be mistaken for the project;
- `--reuse-live` is available only when you deliberately want to trust the configured local dev server;
- remotely managed projects use their public deployment for both states and say so in the manifest.

The resulting structure is stable and URL-safe:

```text
public/project-shots/
  capture-manifest.json
  <project-slug>/
    stable/{card,desktop,mobile,full}.jpg
    latest/{card,desktop,mobile,full}.jpg
```

Useful focused commands:

```bash
npm run images:refresh -- --project vyb-chess
npm run images:routes
npm run images:stable
npm run images:latest -- --project skyfall --profiles card,mobile
npm run images:latest -- --no-build
npm run images:latest -- --project skyfall --reuse-live
npm run images:check
```

`public/project-shots/capture-manifest.json` records the project-specific capture route, setup actions, resolved URL, source URL, capture time, exact dimensions, file size, SHA-256, console errors, and—for local latest captures—the branch, Git SHA, and dirty state. `npm run images:check` validates the route/action contract as well as the files. The command exits non-zero on incomplete states; use `--allow-partial` only for an intentional best-effort refresh. Run `npm run capture -- --help` for the complete CLI contract.

## Cloudflare Pages

Use the Git-backed Cloudflare Pages project for the canonical public portfolio URL.

- Project name: `boris-portfolio-git`
- Public URL: `https://boris-portfolio-git.pages.dev/`
- Production branch: `master`
- Root directory: `.`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION=22.16.0`

The earlier direct-upload Pages project is no longer the canonical link. The build generates static HTML for direct links such as `/projects/skyfall`. Public launch actions use `deploymentUrl` from `src/project-data.json`; unpublished projects clearly indicate that no live demo is available.


## Portfolio release verification

```bash
npm ci
npm run build
npx playwright install chromium
npm run check
```

`npm run check` serves the build itself and opens it like a visitor: five screen sizes and skies, every project page on a phone and a desktop, accessibility, every room by keyboard, held motion, links into the page, and the cost of a frame. To use the installed Chrome and the GPU, set `BROWSER_CHANNEL=chrome` and `BROWSER_ARGS`. `.github/workflows/verify.yml` runs the same checks by hand.

`npm run social:home` films the link-preview picture from the built roof.

## Numbers

`.github/workflows/numbers.yml` counts twice a day: Nexus Mods, YouTube and Reddit into `src/project-traction.json`, Steam and itch.io into `src/project-stores.json`, and which demos answer into `src/project-health.json`. `src/stores.config.json` says which listing belongs to which project. A counter that fails keeps its last figure and turns the job red. itch.io views and downloads need the secret `ITCH_API_KEY`.

Project previews are generated before dev/build into the ignored `public/project-previews/` directory. The cache is keyed by each original image's content. The production build generates static HTML metadata for every known route, a sitemap, robots.txt, and a real 404 page. Cloudflare's native file routing serves these pages; do not add a catch-all rewrite to `/index.html`, which would override their metadata.

See [the improvement audit](docs/PORTFOLIO-AUDIT.md) for the shipped changes and remaining content opportunities.
