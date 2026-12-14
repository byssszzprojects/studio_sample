# MORROW — photography studio

An editorial, image-first website for **MORROW**, a small photography studio in Lisbon.
Built as a single-page React application with a warm-paper art direction, custom motion,
and optional WebGL scenes.

> All photographs are free stock from [Unsplash](https://unsplash.com). No imagery is
> borrowed from the reference sites that inspired the layout.

---

## Quick start

```bash
npm install
npm run dev      # http://127.0.0.1:5173
```

Production build and preview:

```bash
npm run build
npm run preview  # http://127.0.0.1:4173
```

Requires Node 18+.

### Sample content guard

`npm run build` runs `scripts/publish-guard.mjs`. It stops the build while any
`"sample": true` flag or `[TODO: ...]` string is left in `src/content`.

A demo build is allowed with the environment variable `ALLOW_SAMPLE=1`:

```bash
ALLOW_SAMPLE=1 npm run build
```

The guard prints the value it received, for example
`publish-guard: ALLOW_SAMPLE="1" -> accepted`, so the build log shows what the
CI runner passed. Only `1` opens the gate. Spaces around the value are ignored.
Any other value (`true`, `yes`, `0`), an empty value, or no variable keeps the
build blocked.

On Cloudflare the variable must exist **when the build runs**, not only at
runtime. Add it to the build configuration (see below), then start a new build.

---

## Deploy to Cloudflare

Worker with static assets, or Pages:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Build variable | `ALLOW_SAMPLE` = `1` (demo only) |

- Pages: **Settings → Variables and secrets**, then choose the **Production**
target. These variables are used by the build.
- Workers Builds: **Settings → Build → Build variables and secrets**. Runtime
variables under **Settings → Variables and Secrets** are not given to the build.
- A variable change does not rebuild the site. Trigger a new build.

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | React 18 + Vite 5, ES modules |
| Routing | React Router 6, lazy-loaded pages |
| Styling | Tailwind CSS 3 with tokens in `tailwind.config.js` |
| Smooth scroll | Lenis (`lerp: 0.1`) driven by the GSAP ticker |
| Motion | GSAP + ScrollTrigger + CustomEase, Framer Motion for route fades |
| WebGL | Three.js via `@react-three/fiber`, custom GLSL in `src/shaders` |
| Type | Inter Tight, Inter, Cormorant Garamond, JetBrains Mono |

---

## Pages

| Route | Page | Notes |
| --- | --- | --- |
| `/` | Home | Rack-focus viewfinder hero + infinite “In Motion” strip |
| `/works` | Works index | Numbered list / grid toggle, hover preview, filter pill |
| `/selected` | Selected | Large serif index, hover preview, click-to-expand cover |
| `/work/:slug` | Project | Inverse stage hero, stacked images, lightbox, prev/next |
| `/journal` | Journal | Scroll-driven 3D page-turn cover, entries |
| `/about` | About | Split-line display headline, roster, oversized signature |
| `/contact` | Contact | Display headline, email, address, availability |
| `/film` | Film | Curved B&W film strip (WebGL) with a static fallback |
| `*` | Not found | Editorial 404 |

---

## Structure

```
src/
├─ components/        Shared UI (Header, Footer, HeroViewfinder, MotionStrip,
│                     CursorPreview, SmartImage, FilterPill, Preloader, …)
├─ context/           SmoothScrollProvider (Lenis + GSAP), FilterProvider
├─ data/              projects.js, journal.js, site.js — all editable content
├─ lib/               motion.js, images.js, webgl.js, media queries, scroll state
├─ pages/             One file per route
├─ shaders/           GLSL for grain, film strip, hover distortion, glitch
├─ webgl/             Canvas texture helpers
├─ App.jsx            Routes + AnimatePresence
└─ index.css          Tokens, typography, hero/strip/page-turn CSS
```

### Design tokens

```
paper   #F3F2F0    panel #FFFFFF    fill  #EBEBEB
ink     #111319    muted #8A8A8A    accent #F73326
line    1px dotted ink
```

Radii: images `0`, buttons `4px`, pills/tags/circles `9999px`.
Accent is used only for the floating filter pill, the Works row hover, the Selected
headline, and the 150 ms hero focus-lock flash.

---

## Swapping in your own photographs

Every image is referenced by an id (or a direct URL) in `src/data`:

- `src/data/projects.js` — 12 projects (`cover`, `images[]`), `heroPortraits`,
  `homeStrip`, and `filmFrames`.
- `src/data/journal.js` — journal cover and entry images.
- `src/data/site.js` — studio details, navigation, clients.

### Option A — keep Unsplash

Replace the `id` with the id from any Unsplash photo URL:

```
https://images.unsplash.com/photo-1534528741775-53994a69daeb?…
                                     └────── this part ──────┘
```

`src/lib/images.js` builds responsive `srcset` URLs, a 32 px LQIP, and a Picsum
fallback automatically.

### Option B — use local files

Drop files into `public/photos/` and use a path as the id:

```js
{
  slug: 'my-project',
  cover: '/photos/cover-01.jpg',
  images: [{ id: '/photos/frame-01.jpg', alt: '…', ratio: '4/5' }],
}
```

Direct paths and full `https://` URLs bypass the Unsplash transform (and its
`srcset`), so make sure the file is already the right size and format. WebP/AVIF is
recommended. `SmartImage` still handles lazy loading, the aspect ratio box, and
fade-in.

### Alt text

Every image entry has an `alt` string. Keep them descriptive — they are used by
screen readers and are required for the Lighthouse accessibility score.

---

## Disabling WebGL

Three fallbacks are built in:

1. **Runtime query string** — open any page with `?webgl=off`:

   ```
   http://127.0.0.1:5173/film?webgl=off
   ```

2. **Code switch** — set `WEBGL_OVERRIDE = false` in `src/lib/webgl.js`.

3. **Automatic** — WebGL is disabled automatically when the browser has no context,
   when `prefers-reduced-motion: reduce` is set, or when the device reports
   `hardwareConcurrency <= 4` / `deviceMemory <= 4`.

When disabled, the Film page renders `FilmFallback` (a horizontal strip of static
frames), and the Works/Selected hover previews use the static `SmartImage` instead
of the shader plane. The rest of the site is unaffected.

---

## Motion and accessibility

- UI transitions use `cubic-bezier(0.65, 0, 0.35, 1)` at 0.3–0.5 s; reveals use
  GSAP `power4.out` at 0.8–1.2 s.
- `prefers-reduced-motion: reduce` disables Lenis, the preloader, the hero pin,
  the strip auto-slide and skew, the journal page-turn, and WebGL distortion.
- The hero is keyboard accessible: portraits are buttons, and focusing one locks
  the viewfinder on it.
- The lightbox traps scroll, closes on `Escape`, and supports arrow keys.
- A “Skip to content” link is the first focusable element.

---

## Performance notes

- Pages are lazy-loaded; Home is the only eager route.
- `three`/`@react-three/fiber`/`drei` and `gsap`/`framer-motion` are split into
  separate chunks, so the initial route does not download WebGL code.
- The film canvas caps DPR at 2, pauses its render loop when offscreen
  (`IntersectionObserver`), and disposes textures/geometries on unmount.
- Images use `srcset`, `sizes`, lazy loading, and a blurred low-res placeholder.
- The strip runs on a single GSAP ticker and writes transforms directly to the DOM.

Measured with Lighthouse 13 (desktop preset, production preview):

| Category | Score |
| --- | --- |
| Performance | **96** |
| Accessibility | 96 |
| Best practices | 100 |
| SEO | 92 → 100 after adding `public/robots.txt` |

The remaining accessibility deduction is the deliberately muted `#8A8A8A`
metadata colour, which is part of the art direction and sits at 3.08:1 on paper.

---

## Content and credits

- Studio, people, clients, cities and project notes are fictional placeholder
  content written for this build.
- Photographs: placeholder free stock from Pexels, downloaded locally (never
  hotlinked) and licensed for commercial use. See the credit table at the end of
  this file and `public/images/CREDITS.json`.
- Fonts: Google Fonts (Inter Tight, Inter, Cormorant Garamond, JetBrains Mono),
  preloaded with `display=swap`.

---

## Photograph credits

Replace all placeholder photos with the studio’s own work before launch.

All photographs are downloaded into `public/images/wall` and `public/images/hero` (AVIF + WebP at 800 / 1200 / 1600 px) by `npm run photos`. The same list lives in `public/images/CREDITS.json`.

| File | Photographer | Source | Original | Licence |
| --- | --- | --- | --- | --- |
| portrait-01 | Alexander Krivitskiy | Pexels | https://www.pexels.com/photo/grayscale-photo-of-a-beautiful-woman-6500631/ | Pexels License — free for commercial use, no attribution required |
| portrait-02 | Alexander Krivitskiy | Pexels | https://www.pexels.com/photo/grayscale-photo-of-a-woman-14862030/ | Pexels License — free for commercial use, no attribution required |
| portrait-03 | Delia Rayma | Pexels | https://www.pexels.com/photo/grayscale-photograph-of-a-woman-7699983/ | Pexels License — free for commercial use, no attribution required |
| portrait-04 | Anna Holodna | Pexels | https://www.pexels.com/photo/black-and-white-photo-of-a-young-woman-taking-a-picture-with-a-film-camera-25149741/ | Pexels License — free for commercial use, no attribution required |
| portrait-05 | Mert Coşkun | Pexels | https://www.pexels.com/photo/woman-holding-retro-camcorder-17928403/ | Pexels License — free for commercial use, no attribution required |
| portrait-06 | Valeria Boltneva | Pexels | https://www.pexels.com/photo/woman-with-camera-in-black-and-white-27517594/ | Pexels License — free for commercial use, no attribution required |
| portrait-07 | Hatice Baran | Pexels | https://www.pexels.com/photo/a-woman-is-sitting-under-a-tree-with-her-eyes-closed-28355033/ | Pexels License — free for commercial use, no attribution required |
| portrait-08 | Nataliya Vaitkevich | Pexels | https://www.pexels.com/photo/grayscale-photography-of-a-woman-in-collared-shirt-looking-at-the-camera-4456725/ | Pexels License — free for commercial use, no attribution required |
| fashion-09 | Esra Saltürk | Pexels | https://www.pexels.com/photo/fashion-model-in-red-suit-holding-magazine-outdoors-38290948/ | Pexels License — free for commercial use, no attribution required |
| fashion-10 | Esra Saltürk | Pexels | https://www.pexels.com/photo/stylish-woman-posing-with-fashion-magazine-38290951/ | Pexels License — free for commercial use, no attribution required |
| fashion-11 | DAVID  BARAHONA | Pexels | https://www.pexels.com/photo/moody-portrait-of-woman-posing-in-black-dress-34921744/ | Pexels License — free for commercial use, no attribution required |
| fashion-12 | Matheus Bertelli | Pexels | https://www.pexels.com/photo/stylish-woman-in-studio-with-red-lighting-33714925/ | Pexels License — free for commercial use, no attribution required |
| street-13 | cottonbro studio | Pexels | https://www.pexels.com/photo/gray-scale-photo-of-man-taking-a-photo-3692623/ | Pexels License — free for commercial use, no attribution required |
| street-14 | cottonbro studio | Pexels | https://www.pexels.com/photo/photo-of-man-taking-a-picture-3692618/ | Pexels License — free for commercial use, no attribution required |
| street-15 | WeStarMoney  Rec | Pexels | https://www.pexels.com/photo/film-roll-picture-of-a-sidewalk-and-city-street-10485783/ | Pexels License — free for commercial use, no attribution required |
| architecture-16 | Bruno Thethe | Pexels | https://www.pexels.com/photo/architect-architectural-design-architecture-design-2747599/ | Pexels License — free for commercial use, no attribution required |
| architecture-17 | Laura Tancredi | Pexels | https://www.pexels.com/photo/white-geometric-details-of-contemporary-building-in-daylight-7078411/ | Pexels License — free for commercial use, no attribution required |
| architecture-18 | Costa Karabelas | Pexels | https://www.pexels.com/photo/a-close-up-of-a-building-with-geometric-lines-17729218/ | Pexels License — free for commercial use, no attribution required |
| travel-19 | Cody Whear | Pexels | https://www.pexels.com/photo/film-photo-of-a-rocky-shore-24259690/ | Pexels License — free for commercial use, no attribution required |
| travel-20 | Bejenaru Cristian | Pexels | https://www.pexels.com/photo/film-photograph-of-the-beach-and-cliff-16659665/ | Pexels License — free for commercial use, no attribution required |
| travel-21 | Chris Black | Pexels | https://www.pexels.com/photo/hills-over-beach-on-sea-shore-17253259/ | Pexels License — free for commercial use, no attribution required |
| still-22 | Scarlett M | Pexels | https://www.pexels.com/photo/elegant-still-life-with-pumpkin-and-mushrooms-40213475/ | Pexels License — free for commercial use, no attribution required |
| still-23 | Valentin Ivantsov | Pexels | https://www.pexels.com/photo/abstract-red-wine-glass-art-with-stripes-34589779/ | Pexels License — free for commercial use, no attribution required |
| still-24 | Mikhail Nilov | Pexels | https://www.pexels.com/photo/block-and-spheres-on-a-brown-surface-7828275/ | Pexels License — free for commercial use, no attribution required |
| print-01 | Lucas D'Jesus | Pexels | https://www.pexels.com/photo/man-with-black-curly-hair-posing-in-photo-studio-11156392/ | Pexels License — free for commercial use, no attribution required |
| print-02 | Matheus Bertelli | Pexels | https://www.pexels.com/photo/model-posing-in-professional-photo-studio-setup-29708251/ | Pexels License — free for commercial use, no attribution required |
| print-03 | Roland DRz | Pexels | https://www.pexels.com/photo/portrait-of-beautiful-woman-14257415/ | Pexels License — free for commercial use, no attribution required |
| print-04 | Jonathan Borba | Pexels | https://www.pexels.com/photo/studio-shot-of-a-young-couple-embracing-20029576/ | Pexels License — free for commercial use, no attribution required |
| print-05 | Nataliya Vaitkevich | Pexels | https://www.pexels.com/photo/woman-in-black-red-and-white-floral-robe-sitting-on-chair-4772202/ | Pexels License — free for commercial use, no attribution required |
| print-06 | Eyüpcan Timur | Pexels | https://www.pexels.com/photo/a-woman-reading-a-book-in-a-black-and-white-photo-27236833/ | Pexels License — free for commercial use, no attribution required |
| print-07 | Luis  Erives | Pexels | https://www.pexels.com/photo/model-in-underwear-26274788/ | Pexels License — free for commercial use, no attribution required |
