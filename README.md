# Vantage — Premium Web Agency Website

A production-ready, award-standard marketing site for a web design and development studio.
Built with Next.js App Router, TypeScript, Tailwind CSS v4, GSAP ScrollTrigger, Lenis and
Framer Motion.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint     # ESLint
npm run typecheck
```

---

## Before you launch — required changes

These are the only things standing between this repository and a real, honest live site.

| # | What | Where |
|---|------|-------|
| 1 | **Replace the placeholder testimonials.** They are illustrative examples with fictional names. Publishing invented testimonials as real client feedback is deceptive advertising. Use real, permissioned quotes or delete the section. | `src/data/testimonials.ts` |
| 2 | **Replace the placeholder client logos.** Same rule — only display clients you have permission to name. | `src/data/clients.ts` |
| 3 | **Replace the project results.** The metrics in `src/data/work.ts` are modelled on typical outcomes, not measured from real clients. Swap in your own analytics, or remove the figures. | `src/data/work.ts` |
| 4 | **Wire up form delivery.** Submissions are currently validated and logged server-side but do not reach an inbox. A Resend example is commented in place. | `src/app/api/contact/route.ts` |
| 5 | **Set your real brand, domain and contact details.** Everything (nav, footer, SEO, JSON-LD, sitemap) reads from one file. | `src/lib/site.ts` |
| 6 | **Set `NEXT_PUBLIC_SITE_URL`** to your production origin so canonical URLs, Open Graph and the sitemap resolve correctly. | `.env.local` |
| 7 | **Have the legal pages reviewed.** They are plain-language starting points, not legal advice, and each says so on the page. | `src/app/privacy`, `src/app/terms` |

```bash
# .env.local
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

---

## Architecture

```
src/
├── app/                        # Routes (App Router)
│   ├── layout.tsx              # Fonts, metadata, JSON-LD, chrome
│   ├── page.tsx                # Homepage — composes the 11 sections in order
│   ├── globals.css             # Design tokens (@theme), base layer, utilities
│   ├── work/, work/[slug]/     # Portfolio index + case studies (SSG)
│   ├── services/, about/
│   ├── investment/             # Pricing
│   ├── insights/, insights/[slug]/
│   ├── contact/, book/
│   ├── privacy/, terms/
│   ├── not-found.tsx           # 404
│   ├── api/contact/route.ts    # Form endpoint
│   ├── robots.ts, sitemap.ts   # Generated /robots.txt and /sitemap.xml
│   └── opengraph-image.tsx     # Social card, generated at build time
│
├── components/
│   ├── sections/               # The 11 homepage sections, one file each
│   ├── layout/                 # Navbar, Footer, PageHero, LegalDocument
│   ├── ui/                     # Button, GlassCard, Accordion, Marquee,
│   │                           # MacBook, SiteMockup, ProjectCard, Reveal…
│   ├── forms/                  # ContactForm, BookingForm, shared fields
│   └── providers/              # SmoothScroll (Lenis + GSAP ticker)
│
├── data/                       # All copy and content, typed
├── lib/                        # site config, seo, schema, gsap setup, utils
└── hooks/
```

Nothing is duplicated between pages: `Investment`, `Faq`, `Process`, `TrustedBy` and
`FinalCta` are the same components the homepage uses, re-composed on interior pages.

---

## Design system

Tokens live in one place — the `@theme` block in `src/app/globals.css`. Change a value there
and it propagates through every utility class.

| Token | Value | Use |
|-------|-------|-----|
| `--color-ink` | `#0B0F19` | Page background |
| `--color-ink-2/3/4` | Progressively lighter | Section bands, cards |
| `--color-accent` | `#FE7743` | The single accent. Used sparingly |
| `--color-bone` | `#FFFFFF` | Primary text |
| `--color-muted` | `#9AA4B8` | Secondary text |
| `--color-line` | `rgba(255,255,255,0.08)` | Hairlines |

Custom utilities: `glass`, `text-sheen`, `bg-grid`, `bg-noise`, `text-balance-tight`.

**Type:** Inter (body), Inter Tight (display), Instrument Serif (editorial italic accents).
**Easing:** everything premium uses `cubic-bezier(0.16, 1, 0.3, 1)`.

### The mockups are CSS, not screenshots

`src/components/ui/SiteMockup.tsx` renders seven complete fake websites in pure CSS, sized
entirely in `cqw` (container query width) units. This means they:

- scale from a 320px card to a full-screen zoom with no blurring,
- cost zero network requests and zero layout shift,
- and can have their internal layers pulled apart individually by GSAP — which is exactly
  what the hero's "UI elements separate" beat does, via `data-layer` attributes.

Add a variant by writing one function and registering it in the `variants` map.

---

## Motion

Exactly four sections are cinematic, as designed. Everything else uses a single calm
primitive (`<Reveal>`: one fade-and-rise, once) plus hover states.

| Section | Behaviour |
|---------|-----------|
| **1. Hero** | Pinned for 340vh. Copy retires, the laptop straightens and flies to the centre of the viewport, scales until the screen fills the frame, the hardware dissolves, then the website's own UI layers separate into planes before handing over. |
| **4. Why Businesses Choose Us** | Pinned for 440vh. Four cards take turns centre stage — each rises into focus, expands to reveal its detail, then recedes. The ambient light drifts and a step rail fills. |
| **7. Featured Case Study** | Pinned for 400vh. Three full-screen projects, each masked in with a clip-path wipe while its plate de-zooms and an oversized numeral counter-parallaxes. |
| **11. Final CTA** | Pinned for 260vh. A single light source blooms behind the headline; the lines rise out of their masks and everything settles rather than exiting. |

### How the hero zoom stays accurate

The laptop's target scale and offset are **measured**, not hard-coded:

1. On every `ScrollTrigger` refresh, all transforms are cleared and the screen's real layout
   geometry is read.
2. `transformOrigin` is set to the screen's centre so the zoom stays locked to it.
3. The tween reads `() => target.scale` / `() => target.dx` as functions, with
   `invalidateOnRefresh: true`.

So resizing the window, a late-loading font, or a route change all recompute correctly.
Mouse tilt lives on a separate nested element so it can never contaminate the measurement.

### Scroll + GSAP integration

Lenis drives the real document scroll (no transform wrapper), which is what keeps
`pin: true` reliable. It is stepped from the GSAP ticker so the two never fight over a frame:

```ts
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

---

## Accessibility

- **Reduced motion is a real branch, not a shortcut.** Every cinematic timeline is created
  inside a `gsap.matchMedia()` condition that requires
  `(prefers-reduced-motion: no-preference)`, so under reduced motion no element is ever
  hidden by JavaScript. Lenis is not initialised at all, and native scrolling is used.
  The same is true with JavaScript disabled.
- Below `1024px` the pinned sections render as ordinary, fully-expanded vertical layouts.
- Skip-to-content link, visible `:focus-visible` rings, semantic landmarks and headings.
- Accordion uses `aria-expanded` / `aria-controls` with a labelled region.
- Mobile drawer traps page scroll, closes on `Escape` and on route change.
- Every decorative layer — glows, grids, glare, mockups, numerals — is `aria-hidden`.
- Icons are `aria-hidden` with text labels alongside; forms use real `<label>` elements and
  checkboxes rather than styled `div`s.

---

## SEO

- Per-page metadata through one helper (`src/lib/seo.ts`): title template, description,
  keywords, canonical URL, Open Graph and Twitter cards.
- JSON-LD: `ProfessionalService`, `WebSite`, `FAQPage`, `OfferCatalog`, `BreadcrumbList`
  and `Article` — all built in `src/lib/schema.ts` from the same data the pages render.
- `/robots.txt` and `/sitemap.xml` generated from the route and content lists, so adding a
  project or article updates the sitemap automatically.
- Generated Open Graph image at `/opengraph-image`.
- All 27 routes prerender as static HTML except the form endpoint.

---

## Performance

- Static generation everywhere; ~103 kB shared first-load JS.
- Zero image files — the mockups, logo, icon and OG card are all vector or CSS.
- `next/font` self-hosts the three families with `display: swap` and no layout shift.
- `optimizePackageImports` for `lucide-react` and `framer-motion`.
- Animation is confined to `transform`, `opacity` and `clip-path`, with `will-change` set
  only on elements that are actually animated.
- Security headers set in `next.config.mjs`.

Run Lighthouse against `npm run build && npm start`, not `npm run dev` — dev mode ships
unminified React and dev-only tooling.
