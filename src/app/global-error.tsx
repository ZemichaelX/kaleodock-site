"use client";

/**
 * The last resort: the root layout itself failed, so this page brings its own <html> and plain
 * styles (the site's CSS and fonts may not be there). Off-white on near-black, as the site's dark pages.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#101214", color: "#f4f1ea", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 480, padding: 24 }}>
          <h1 style={{ fontSize: 32, lineHeight: 1.1, margin: 0, fontWeight: 600 }}>Something broke.</h1>
          <p style={{ fontSize: 16, lineHeight: 1.55, color: "#c9c4ba", margin: "12px 0 24px" }}>
            Try again. If it keeps happening, write to <a href="mailto:support@kaleodock.com" style={{ color: "#f4f1ea" }}>support@kaleodock.com</a>.
          </p>
          <button type="button" onClick={reset} style={{ height: 44, padding: "0 20px", borderRadius: 12, border: 0, background: "#f4f1ea", color: "#101214", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
