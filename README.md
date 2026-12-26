# Coffeio — Bikaner in three sips

A scroll-driven café website built with Next.js App Router, TypeScript, Tailwind CSS, locally adapted shadcn/ui Button and Tabs (Radix), GSAP ScrollTrigger, Three.js interactive 3D food viewers, and Lucide icons. All fonts, images, and 3D assets are self-hosted with zero video or remote image dependencies.

## Run locally

Use Node.js 22 or later and npm:

    npm ci
    npm run dev

Open http://localhost:3000. To check types, lint, and build the static export:

    npm run lint
    npm run typecheck
    npm run build

Serve the generated `out/` folder with a static HTTP server (e.g. `python -m http.server 4317 --bind 127.0.0.1 --directory out`) or deploy to Cloudflare Pages (`npx wrangler pages deploy out --project-name=coffeio`).

## Features

- **Scroll-driven Drinks Stage (`#drinks`):** 340svh desktop / 265svh mobile track with inertial scrub (`scrub: 0.65`), split-bean dripper pour, Iced Latte → Flat White → Mango Matcha Latte transitions, hand-drawn ink-arrow stroke reveals, scene dots/arrows, keyboard navigation, and reduced-motion support.
- **Interactive 3D Bites (`#bites`):** Deferred-mount Three.js full-PBR viewers for **Spicy Paneer Burger** (`components/burger-3d.tsx`) and **Biscoff Cheesecake** (`components/cheesecake-3d.tsx`) featuring procedural `RoomEnvironment` studio reflections, soft inter-layer shadows, tangent-space normal/roughness maps, 360° orbit drag (`touch-action: pan-y` on mobile), `Explode layers` toggle, reset camera button, and automatic WebP fallback.
- **Menu Showcase (`#menu`):** Categorized tabs (`Hot coffee`, `Cold drinks`, `Food`, `Desserts`) linked from the 3D dishes and quiz matches.
- **Sip Quiz (`#quiz`):** 4-tab interactive hub (`components/cafe-quiz.tsx`, `lib/quiz.ts`):
  - **Find your sip** — 3-tap personality matcher with sharing and menu jump.
  - **Daily trivia** — 24-question bank rotating 3 non-repeating questions per day in 8-day cycles with shuffled options, daily points cap, and streak tracking.
  - **Daily scratch** — responsive HiDPI HTML5 `<canvas>` scratch-off card + accessible reveal button with rotating perk codes.
  - **Leaderboard** — private local-device top 5 scoreboard, Café Rank tiers (`First Sipper` → `Barista Boss`), and friend-challenge sharing.
- **Visit & SEO (`#visit`):** Bikaner JNV Colony address, Google Maps directions, phone link, `public/_headers` security/cache rules, `robots.txt`, `sitemap.xml`, web manifest, Open Graph/Twitter cards, `CafeOrCoffeeShop` JSON-LD, branded `404` (`app/not-found.tsx`), and error boundary (`app/error.tsx`).

## Project structure

- `app/layout.tsx` — global metadata, `next/font/local` fonts (`app/fonts/`), `no-js` progressive enhancement flag.
- `app/page.tsx` — homepage-only canonical, Open Graph, Twitter, and JSON-LD.
- `app/globals.css` — responsive design tokens, sticky stage, quiz, 3D viewer, and reduced-motion rules.
- `lib/menu.ts` — café contact details, drinks, scene stops, food cards, and menu categories.
- `lib/quiz.ts` — mood matcher, 24-question trivia bank, daily rotation, option shuffle, perk cards, and rank helpers.
- `components/drinks.tsx` & `components/use-drink-motion.ts` — hero scroll stage and GSAP timeline.
- `components/burger-3d.tsx` & `components/cheesecake-3d.tsx` — procedural Three.js PBR food models.
- `components/cafe-quiz.tsx` — interactive 4-tab quiz, scratch card, and local leaderboard.
- `components/cafe-page.tsx` — page layout, deferred 3D wrapper, reveal animations, menu tabs, and visit section.
- `public/images` — WebP cutouts, SVG accents, and OG image. `public/fonts` — SIL OFL font license texts.
