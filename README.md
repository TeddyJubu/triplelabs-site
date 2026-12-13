# Triple Labs site

Source for [triplelabs.dev](https://triplelabs.dev/): a single-page Vite + React 19 + TypeScript app.

## Commands

```bash
npm install        # install dependencies (Node 20.19+ or 22.12+)
npm run dev        # dev server with hot reload at http://localhost:5173
npm run build      # type-check, then build the static site into dist/
npm run preview    # serve the production build from dist/ at http://localhost:4173
npm run typecheck  # type-check only
npm run lint       # oxlint
```

`dist/` is a static site: host it on any static host (Cloudflare Pages, Netlify, Vercel, S3, nginx). `public/_redirects` sends the retired `/home-v2/` preview to `/` with a 301. `/v3/` is a temporary character study (noindex, not linked from the site): six takes on the hero bot on one page. The homepage (`data-hero-bot="troupe"` on `<html>` in `index.html`) has the whole cast wandering through the hero (`troupe.js`), talking in Playpen Sans, under a typed headline that rotates every 30 seconds (`TypedHeadline.tsx`); `/v3/hero/?bot=<id>` shows the homepage with just one of them. Without `data-hero-bot`, the hero falls back to the classic bot with its pen words and blur-in headline.

## Structure

- `index.html`: metadata, social cards, JSON-LD and the no-JS fallback.
- `src/App.tsx`: page composition, the brief/notice/system-example modals and the WebMCP tools.
- `src/components/`: one component per section (`Header`, `Hero`, `Ribbon`, `ServiceCards`, `Picker`, `SystemExamples` (hidden), `Process`, `Studio`, `People`, `FAQ`, `FinalCTA`, `Footer`, `QuestionsWidget`, `BriefModal`) plus the effects they use (`BlurText` with Motion, `TextLoop` with GSAP, `DitherVeil` with OGL/WebGL2, `CursorGrid` with canvas 2D).
- Interactive behaviour (the modals, Questions widget, getting-started tabs, FAQ accordion, header nav and mobile menu, copy button) comes from [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/react` and `@ui-sdk/core`, pinned to an exact beta); the site's own CSS styles every part.
- `src/components/hero-bot/`: the hero's fluffy three.js bot (`heroBot.js`) and the handwritten agent jobs and equations around it (`penWords.js`, drawn from Reenie Beanie outlines in `penGlyphs.js`). Both load after first paint; `public/images/hero-bot-poster.webp` shows until the bot is live and stays if WebGL is unavailable. A character is data laid over the classic bot (`CLASSIC` in `heroBot.js` lists every field: fur, outfit, mood, reactions, particles, idle habit and lines); `cast.js` holds the `/v3/` cast, drawn by `src/components/Cast.tsx`. Edit the `TASKS` and `MATHS` lists in `penWords.js` to change the words, and run `scripts/build-pen-glyphs.mjs` if they use characters not yet in `penGlyphs.js`.
- `src/content.ts`: services, FAQs, team, process steps and contact details.
- `src/lib/brief.ts`: brief validation and formatting. `src/lib/webmcp.ts`: tools registered with `document.modelContext` when the browser supports WebMCP.
- `src/styles/`: Tailwind v4 entry (`index.css`) and the site's hand-written CSS, split by area. Every serif reads the `--font-serif` token (Geist Serif Regular, with a metric-matched Times fallback). Geist Serif has no italic, so italic accents use Instrument Serif italic (`--font-wordmark`) at 1.06em. Keep Geist Serif at 16px or larger.
- `public/`: fonts (Geist Serif, Instrument Serif and IBM Plex Mono, all self-hosted), images, icons, licences and the web manifest.

## Project brief form

The brief modal validates on the client, shows a review step, then posts the enquiry to [FormSubmit](https://formsubmit.co/) at `hello@triplelabs.dev`. FormSubmit shows its own verification page and redirects back to `/?enquiry=submitted`. The review step also offers copying the brief and opening it as an email.

FormSubmit needs a one-time activation: the first submission sends a confirmation email to `hello@triplelabs.dev`, and enquiries are not delivered until someone clicks its activation link.
