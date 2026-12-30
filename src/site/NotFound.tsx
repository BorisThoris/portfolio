import { Link } from "react-router-dom";
import { PixelView } from "../pixel/PixelView";
import { rooms } from "../pixel/scenes";
import { Footer, Header } from "./Shell";

export function NotFound() {
  return (
    <>
      <Header />
      <main id="content" tabIndex={-1} className="project">
        <header className="project__head"><h1>No room with that number</h1><p className="project__subtitle">The address is wrong, or the project moved. Someone is already down in the cellar looking for it.</p>
          <div className="actions"><Link className="button button--main" to="/">Back to the roof</Link><Link className="button" to="/#everything">All projects</Link></div></header>
        <div className="project__stage"><PixelView scene={rooms["threejs-gem-dungeon-editor"]} /></div>
      </main>
      <Footer />
    </>
  );
}
