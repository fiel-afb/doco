# claude-like — reading theme for the Doco document canvas

A CSS overlay that makes a Doco document read like a Claude.ai text artifact:
serif title/headings (Domine, OFL), 16px/1.5 body, a 620px left-aligned column,
no card border/shadow, TOC hidden, code blocks without a frame (language chip
always visible, copy button on hover), subtle inline-code background.

It is a **pure CSS overlay**: nothing in the app is modified. Measurements were
taken from a real artifact in Claude.ai (column ~600px, title ~36–38px, h2 ~24px,
body 16/24). Claude's own typefaces are proprietary; Domine was picked by a
glyph-shape comparison against them among ~40 OFL serifs, and Inter (already in
Doco) was the closest sans among ~50.

## Use (self-hosted, no rebuild)

1. Serve `fonts/domine.woff2` from the frontend (or inline it as a `data:` URL).
2. Add before `</head>` of the frontend `index.html`:

```html
<style>
@font-face{font-family:"Domine";font-weight:400 700;src:url(/assets/domine.woff2) format("woff2");font-display:swap}
/* contents of claude-like.css */
</style>
```

The frontend container is `read_only`; mount the edited `index.html` over
`/srv/index.html` (see `docker-compose.yml`). The browser caches `index.html`:
hard-reload once.

Selectors target `.doco-document-canvas`, `.ProseMirror`, `.code-block`,
`textarea.doco-document-title`, `.toc-aside` as of `main` @ 02da642.

## Files

- `claude-like.css` — the overlay
- `fonts/domine.woff2` — Domine, latin subset (Google Fonts build)
- `fonts/OFL.txt` — SIL Open Font License 1.1 (must accompany the font)
