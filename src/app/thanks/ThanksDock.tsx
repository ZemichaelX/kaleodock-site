import { DockFaceFluid } from "@/components/dock/DockFaceFluid";
import { SCENES } from "@/lib/scenes";
import { thumbSrc } from "@/lib/wallImages";

/**
 * The bottom of /thanks (Figma 641:46781 / 641:47006): the Scene keys and the dock as
 * they look on the Desktop Scene, so the page reads as the app's own desktop. A picture
 * only: nothing here is a control, so it is hidden from assistive tech and drawn on the
 * server, whole from the first frame (DockFaceFluid: one face per width band). Phones get
 * the hero's phone dock.
 */

/** The wallpaper behind the page (Thanks.tsx): the dock's tile shows it. */
const WALL = "four-petals-light" as const;

export function ThanksDock() {
  return (
    <div className="thx-bottom" aria-hidden>
      {/* Round 25: only the keys sit in the site's padded box; the dock row spans the page's
          own width, with no negative margins (no 100vw: a page with a classic scrollbar
          scrolled sideways by its width). */}
      <div className="site-wrap is-bleed flex w-full flex-col items-start">
        <div className="site-pill thx-keys thx-wide">
          <span className="thx-keys-desk">Desktop</span>
          {SCENES.map((s, i) => (
            <span key={s.id} className="thx-keys-n">
              {i + 1}
              <i style={{ background: s.accent }} />
            </span>
          ))}
          <span className="thx-keys-alt">Alt + key</span>
        </div>
      </div>

      {/* Round 25: the hero's own dock (DockFace) on the Desktop Scene, with this wallpaper in its tile. */}
      <div className="thx-dockrow">
        <DockFaceFluid scene="desktop" ink="dark" thumb={thumbSrc(WALL)} bottom={0} />
      </div>
    </div>
  );
}
