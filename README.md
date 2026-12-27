<div align="center">

<img src="public/images/coffeio-logo.webp" alt="Coffeio" width="180" />

# Coffeio — Bikaner in three sips.

An immersive, scroll-driven digital café experience built for Coffeio in JNV Colony, Bikaner.

[**View live website**](https://coffeio.pages.dev/) · [**Order online**](https://onelink.to/coffeioapp) · [**Manglam Technical Agency**](https://manglamtechnicalagency.com/)

<img src="public/images/og-image.jpg" alt="Coffeio — Bikaner in three sips, website cover" width="900" />

</div>

## Overview

Coffeio brings the café experience online through product-led storytelling, interactive 3D food models, an easy-to-explore menu, and playful customer engagement. The interface uses a cohesive editorial visual identity, with warm cream and coffee-brown colours, bold typography, handcrafted details, and responsive motion.

The application is a statically exported Next.js site hosted on Cloudflare Pages. Product visuals, fonts, and 3D geometry are self-hosted; the main experience does not depend on embedded videos or remote image services.

## Experience highlights

| Experience | Implementation |
| --- | --- |
| **Drinks stage** | Scroll-linked GSAP storytelling, scene navigation and three signature drinks: Iced Latte, Flat White and Mango Matcha Latte. |
| **Interactive 3D bites** | Three.js models of Spicy Paneer Burger and Biscoff Cheesecake, with orbit, layer exploration, reset controls, studio lighting, and WebP fallbacks. |
| **Menu** | Hot coffee, cold drinks, food and desserts, with links from featured dishes and quiz recommendations. |
| **Sip quiz** | Taste matching, a rotating daily trivia bank, scratch-card preview, points, streaks and a local-device leaderboard. |
| **Visit & order** | Café contact details, Google Maps directions and external ordering links. |

The scratch card is a promotional preview; visitors should confirm actual in-store offers with the café. Quiz progress and leaderboard scores are stored locally on the user's device rather than in a shared customer database.

## Technology stack

| Area | Technology |
| --- | --- |
| Framework | Next.js App Router · React · TypeScript |
| Styling & UI | Tailwind CSS · locally adapted shadcn/ui · Radix UI · Lucide |
| Motion & 3D | GSAP / ScrollTrigger · Three.js · WebGL |
| Assets | Self-hosted WebP images, SVG accents, local fonts, procedural models |
| Deployment | Cloudflare Pages · Next.js static export |

## Getting started

**Requirements:** Node.js 22 or later and npm.

```bash
git clone https://github.com/manglamtechnicalagency-crypto/coffeio.git
cd coffeio
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Build and quality checks

```bash
npm run lint
npm run typecheck
npm run build
```

The production build generates `out/`. To inspect the static export locally:

```bash
python -m http.server 4317 --bind 127.0.0.1 --directory out
```

Open [http://localhost:4317](http://localhost:4317). Check desktop and mobile layouts, keyboard navigation, reduced-motion behavior, 3D interactions and image fallbacks before releasing a change.

### Local QA

After `npm ci`, install the test browsers once and run the checks:

```bash
npx playwright install chromium webkit
npm run qa:full
```

This runs lint, TypeScript, the static export, and the Playwright browser suite. For a repeat run against the existing export use `npm run qa`. See [QA.md](QA.md) for test coverage, setup, and manual checks.

## Project structure

```text
coffeio/
├── app/
│   ├── layout.tsx          # Global metadata and local fonts
│   ├── page.tsx            # Home page and structured data
│   ├── globals.css         # Design tokens, layouts and motion styles
│   ├── not-found.tsx       # Branded 404
│   └── error.tsx           # Error boundary
├── components/
│   ├── cafe-page.tsx       # Page composition, menu and visit section
│   ├── drinks.tsx          # Interactive drink stage
│   ├── use-drink-motion.ts # ScrollTrigger animation logic
│   ├── burger-3d.tsx       # Interactive paneer burger model
│   ├── cheesecake-3d.tsx   # Interactive cheesecake model
│   └── cafe-quiz.tsx       # Quiz, daily scratch and local leaderboard
├── lib/
│   ├── menu.ts             # Menu, product data and cafe contact links
│   └── quiz.ts             # Questions, daily rotation and rank helpers
├── public/
│   ├── images/             # Product artwork and social share cover
│   ├── fonts/              # Font license files
│   └── _headers            # Security and caching rules
└── next.config.ts          # Static-export configuration
```

## Accessibility, SEO and performance

- Responsive layouts, keyboard-operable controls and reduced-motion support.
- Lazy-mounted 3D viewers and static product imagery when WebGL is unavailable.
- Semantic page structure, metadata, canonical URL, Open Graph and Twitter cards.
- `CafeOrCoffeeShop` structured data, sitemap, robots.txt, web manifest, branded 404 and error handling.
- Security headers defined in `public/_headers`.

These design features support a more accessible experience; a full formal compliance certification and physical-device performance benchmark are separate work.

## Deployment

Production: [coffeio.pages.dev](https://coffeio.pages.dev/)

Build the static output, then deploy through the authorized Cloudflare Pages project.

```bash
npm run build
npx wrangler pages deploy out --project-name=coffeio --branch=preview
```

Use a separate preview branch to test changes before releasing them to production. Verify build output, responsive behavior, navigation and browser errors before updating the live site. Never commit tokens or credentials to this repository.

## Maintenance notes

- Keep menu details and ordering destinations synchronized with the café's confirmed information.
- Delivery pricing, availability and offers may vary by platform and location; verify before displaying promotional claims.
- Preserve the original Coffeio visual system and the image fallback when editing the 3D experience.
- Review mobile touch targets, keyboard focus, and motion behavior with each significant update.

---

Designed and developed by [Manglam Technical Agency](https://manglamtechnicalagency.com/).  
Coffeio, Bikaner · Rajasthan, India.
