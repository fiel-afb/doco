# claude-like — reading theme for the Doco document canvas

A stylesheet that makes a Doco document read like a Claude.ai text artifact:
serif title/headings (Domine, OFL), 16px/1.5 body, a 620px left-aligned column,
no card border/shadow, TOC hidden, code blocks without a frame (language chip
always visible, copy button on hover), subtle inline-code background.

Wired into the build: `src/index.css` imports `claude-like.css` (the theme lives under `src/` because the Docker build only copies `src/` and `public/`), and the font is
served from `public/fonts/domine.woff2` (`@font-face` lives in the stylesheet).
Measurements were taken from a real artifact in Claude.ai (column ~600px, title
~36-38px, h2 ~24px, body 16/24). Claude's own typefaces are proprietary; Domine was
picked by a glyph-shape comparison against them among ~40 OFL serifs, and Inter
(already in Doco) was the closest sans among ~50.

Selectors target `.doco-document-canvas`, `.ProseMirror`, `.code-block`,
`textarea.doco-document-title`, `.toc-aside` as of `main` @ 02da642.

## Files

- `claude-like.css` — the overlay
- `/public/fonts/domine.woff2` — Domine, latin subset (Google Fonts build)
- `/public/fonts/OFL-Domine.txt` — SIL Open Font License 1.1 (must accompany the font)
