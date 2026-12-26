# Coffeio — Bikaner in three sips

A standalone café website concept built using Next.js App Router, TypeScript, Tailwind CSS, locally adapted shadcn/ui Button and Tabs components, Radix, GSAP ScrollTrigger, and Lucide. No video or remote image dependency.

## Run locally

Use Node.js 22 or later and npm. From this directory:
 
    npm ci
    npm run dev

Open http://localhost:3000. To check the project and build the static site, run

    npm run lint
    npm run typecheck
    npm run build

Serve the generated out/ folder with a static HTTP server. For example, with Python 3 installed, run the following command and open http://127.0.0.1:4317/

    python -m http.server 4317 --bind 127.0.0.1 --directory out

Serve the generated `out/` folder with a static HTTP server or deploy it to Cloudflare Pages (`npx wrangler pages deploy out --project-name=coffeio`).

## Reviewing the interaction

The native scroll track is 340svh on desktop and 265svh on phones and coarse pointers. One sticky viewport holds the opening story. ScrollTrigger reads the distance between the track height and the stage height. The four stop buttons, previous and next controls and opening drink choices use the same distances. Scroll to brew goes directly to the first finished drink.

| Stop | Target | Motion |
| --- | --- | --- |
| Brew | 0% | Hold through 6%, split the roasted bean, drop grounds into the brewer, then pour from 20–30%. |
| Iced Latte | 30% | Hold through 38%, then tilt away as the cup rises and blue passes through cream to apricot. |
| Flat White | 60% | Show the foam detail, return to the whole cup by 68% and exchange coffee beans for mango and leaves. |
| Mango Matcha Latte | 96% | Hold from 92% through the end of the track, then scroll straight into food. |

Use Left and Right with focus on the scene controls. With reduced motion the page starts on Iced Latte, skips the long track and swaps between drinks instantly. The fixed header provides direct access to the menu, café and ordering at every position.

The burger and cheesecake select the Food and Desserts tabs. Use Tab to reach the active category and the arrow keys to switch. Check the full menu, directions and phone links against the current café details before launch.

## Editing

- lib/menu.ts — menu items, drink notes, colors, scene stops, official links and contact.
- components/drinks.tsx — stage, selectors, arrows and accessible status.
- components/use-drink-motion.ts — scrubbed timeline, particle paths, liquid masks and reduced motion. Times are fractions of the entire track. Keep the holds in lib/menu.ts aligned with the timeline when retiming it.
- components/brew-artwork.tsx — bean seam, deterministic grounds, glass brewer and espresso stream.
- components/cafe-page.tsx — menu tabs, food links, visit details and secondary animations.
- app/globals.css — responsive typography, sticky stage and layouts.
- public/images — replace product WebPs with square transparent cutouts under the same filenames. Keep the original scale and rim position. Recheck the pour at 25%, the foam mask at 64%, the ingredient arrows and the opening seam. Use a landscape photograph for table.webp. The mango and tea leaf are separate SVGs.
- REFERENCES.md — image sources and decisions. The Codex brief is included alongside this file.

The site is deployed at https://coffeio.pages.dev with search indexing enabled, security headers in `public/_headers`, `robots.txt`, `sitemap.xml`, web manifest, Open Graph metadata, and `CafeOrCoffeeShop` JSON-LD. It does not include a backend, payment processing or an order form.

## Browser review

Serve the production export and check 320 × 568, 390 × 844, 768 × 1024, 1366 × 768 and 1440 × 900. Review the opening, grind, pour, stops, both exchanges and natural release into food in both directions. Check rapid reversals, resizing, reduced motion, Tab, Enter and arrow keys, the menu skip, the two food links, all four categories and back to top. Verify the link destinations without submitting an order. Confirm that out/ contains no reference media.
