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

`dist/` is a static site: host it on any static host (Cloudflare Pages, Netlify, Vercel, S3, nginx). The app has two pages: `/` and `/home-v2/`, the same homepage set in Geist Serif instead of Lora (noindex, not linked from the site).

## Structure

- `index.html`: metadata, social cards, JSON-LD and the no-JS fallback.
- `home-v2/index.html` and `src/home-v2.tsx`: the `/home-v2/` entry. It renders the same app, adds the `home-v2` class to `<html>` and loads `src/styles/home-v2.css`, which points the `--font-serif` token at Geist Serif.
- `src/App.tsx`: page composition, the brief/notice/system-example modals and the WebMCP tools.
- `src/components/`: one component per section (`Header`, `Hero`, `Ribbon`, `ServiceCards`, `Picker`, `SystemExamples` (hidden), `Process`, `Studio`, `People`, `FAQ`, `FinalCTA`, `Footer`, `QuestionsWidget`, `BriefModal`) plus the effects they use (`BlurText` with Motion, `TextLoop` with GSAP, `DitherVeil` with OGL/WebGL2, `CursorGrid` with canvas 2D).
- Interactive behaviour (the modals, Questions widget, getting-started tabs, FAQ accordion, header nav and mobile menu, copy button) comes from [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/react` and `@ui-sdk/core`, pinned to an exact beta); the site's own CSS styles every part.
- `src/content.ts`: services, FAQs, team, process steps and contact details.
- `src/lib/brief.ts`: brief validation and formatting. `src/lib/webmcp.ts`: tools registered with `document.modelContext` when the browser supports WebMCP.
- `src/styles/`: Tailwind v4 entry (`index.css`) and the site's hand-written CSS, split by area.
- `public/`: fonts (Lora, IBM Plex Mono, Instrument Serif and, for `/home-v2/`, Geist Serif, all self-hosted), images, icons, licences and the web manifest.

## Project brief form

The brief modal validates on the client, shows a review step, then posts the enquiry to [FormSubmit](https://formsubmit.co/) at `hello@triplelabs.dev`. FormSubmit shows its own verification page and redirects back to `/?enquiry=submitted`. The review step also offers copying the brief and opening it as an email.

FormSubmit needs a one-time activation: the first submission sends a confirmation email to `hello@triplelabs.dev`, and enquiries are not delivered until someone clicks its activation link.
