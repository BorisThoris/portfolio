import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "@fontsource/jersey-10/latin-400.css";
import "@fontsource-variable/onest";
import "./site/site.css";
import { applySky } from "./pixel/stage";
import { Home } from "./site/Home";
import { NotFound } from "./site/NotFound";
import { RouteEffects } from "./site/RouteEffects";

const ProjectPage = lazy(() => import("./site/ProjectPage").then((module) => ({ default: module.ProjectPage })));
const CvPage = lazy(() => import("./site/CvPage").then((module) => ({ default: module.CvPage })));

class Net extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="project"><h1>This page did not load</h1><p>The connection dropped, or the site was updated a moment ago.</p>
        <div className="actions"><button type="button" className="button button--main" onClick={() => window.location.reload()}>Load it again</button><a className="button" href="/">Back to the start</a></div></main>
    );
  }
}

applySky();
window.setInterval(applySky, 60_000);
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Net>
      <BrowserRouter>
        <Suspense fallback={<main className="project" role="status">Loading…</main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/cv-print" element={<CvPage />} />
            <Route path="/projects/voxshift" element={<Navigate to="/projects/voicedrift" replace />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <RouteEffects />
        </Suspense>
      </BrowserRouter>
    </Net>
  </React.StrictMode>,
);
