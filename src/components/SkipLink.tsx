"use client";

/**
 * KD-012: the first thing a keyboard reaches on every page: straight past the top menu to the
 * page's own content (#main). Hidden until it has focus. It moves focus itself.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="skip-link"
      // Its own click: the home page's in-page link handler (DeferredSection) takes "#" links in
      // the capture phase, and focus stayed on this link.
      data-own-click
      onClick={(e) => {
        const main = document.getElementById("main");
        if (!main) return;
        e.preventDefault();
        e.stopPropagation();
        main.focus();
      }}
    >
      Skip to content
    </a>
  );
}
