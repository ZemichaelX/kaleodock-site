import { Edit16Regular, Pause16Filled, Search20Regular, WeatherPartlyCloudyDay20Regular } from "@fluentui/react-icons";
import { StartGlyph } from "@/components/icons";
import { TrayBattery, TrayVolume, TrayWifi } from "@/components/trayIcons";
import { SCENES } from "@/lib/scenes";
import { thumbSrc } from "@/lib/wallImages";

/**
 * The bottom of /thanks (Figma 641:46781 / 641:47006): the Scene keys and the dock as
 * they look on the Desktop Scene, so the page reads as the app's own desktop. A picture
 * only: nothing here is a control, so it is hidden from assistive tech and drawn on the
 * server, whole from the first frame. Phones get the short dock.
 */

/** "all": every width; "wide": from 768; "lg": from 1024 (now playing and the tray from 1280). */
const APPS = [
  { id: "chrome", show: "all" },
  { id: "vscode", show: "wide" },
  { id: "spotify", show: "all" },
  { id: "discord", show: "all" },
  { id: "figma", show: "lg" },
  { id: "notion", show: "lg" },
] as const;

export function ThanksDock() {
  return (
    <div className="thx-bottom site-wrap is-bleed" aria-hidden>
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

      <div className="gc-surface thx-dock">
        <span className="thx-dock-i">
          <StartGlyph size={24} />
        </span>
        <span className="thx-dock-i thx-wide">
          <Search20Regular />
        </span>
        {APPS.map((a) => (
          <span key={a.id} className={`thx-dock-i ${a.show === "all" ? "" : `thx-${a.show}`}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG icons */}
            <img src={`/icons/${a.id}.svg`} alt="" width={28} height={28} draggable={false} />
          </span>
        ))}
        <span className="thx-dock-div" />
        <span className="thx-chip thx-wide">
          <svg width="28" height="28" viewBox="0 0 28 28" className="thx-ring">
            <circle cx="14" cy="14" r="12.5" />
            <circle cx="14" cy="14" r="12.5" pathLength="100" strokeDasharray="28 100" transform="rotate(-90 14 14)" />
          </svg>
          <span className="thx-chip-big">18:24</span>
        </span>
        <span className="thx-chip thx-xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- the small album art */}
          <img src="/painted/hero/low-tide-study.webp" alt="" width={28} height={28} className="thx-art" draggable={false} />
          <span className="thx-np">
            <b>Low Tide Study</b>
            <span>Mara Ilse</span>
          </span>
          <Pause16Filled />
        </span>
        <span className="thx-chip thx-wide">
          <WeatherPartlyCloudyDay20Regular />
          <span className="thx-chip-big">64&deg;</span>
        </span>
        <span className="thx-tray thx-xl">
          <TrayWifi />
          <TrayVolume />
          <TrayBattery />
          <span className="thx-clock">
            <b>21:27</b>
            <span>Sat 5 Dec</span>
          </span>
        </span>
        <span className="thx-dock-div thx-wide" />
        {/* eslint-disable-next-line @next/next/no-img-element -- the wallpaper swatch */}
        <img src={thumbSrc("four-petals-light")} alt="" width={34} height={22} className="thx-wthumb" draggable={false} />
        <span className="thx-edit">
          <Edit16Regular />
          <span className="thx-wide">Edit</span>
        </span>
      </div>
    </div>
  );
}
