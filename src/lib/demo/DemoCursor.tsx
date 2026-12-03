"use client";

/**
 * The scripted cursor's layer: covers the demo root, takes no pointer input,
 * and holds the arrow (moved and pressed with transforms) and the ripple ring.
 * Render it last inside the root, and only when motion isn't reduced.
 */
export function DemoCursor({ layerRef }: { layerRef: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={layerRef} className="demo-layer" aria-hidden>
      <span data-cursor-ripple className="demo-ripple">
        <span className="demo-ripple-ring" />
      </span>
      <div data-cursor-body className="demo-cursor" style={{ opacity: 0 }}>
        <span data-cursor-arrow className="demo-cursor-arrow">
          <svg width="22" height="22" viewBox="0 0 22 22">
            <path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13 19.4 L10 13 L16 13 Z" fill="#F6F3EC" stroke="#14171A" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </div>
  );
}
