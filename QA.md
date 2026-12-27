# Coffeio local QA

## Reproduce the checks

Run these commands in the repository with Node.js 22 or newer.

    npm ci
    npx playwright install chromium webkit
    npm run qa:full

The full command runs ESLint, TypeScript, Next.js static export and Playwright in order. Playwright starts an isolated server for `out/` on 127.0.0.1 port 4398 and stops it after testing. This keeps the tests separate from any running preview. The desktop viewer test needs WebGL 2. The remaining tests intentionally disable WebGL 2 so image fallbacks get exercised even on machines with GPU support.

To reuse an existing production export or inspect a failure, use the commands below. Rebuild first whenever the site code changes.

    npm run qa
    npm run qa -- --project=phone
    npm run qa -- motion
    npx playwright show-report

The HTML report is in `playwright-report/`. Failed cases retain screenshots and traces under `test-results/`. Each browser test runs with isolated storage. No test places an order, dials a number or redeems a perk.

## Coverage

| Area | What the suite checks |
| --- | --- |
| Motion | Brew and all three drinks, forward and reverse opacity during both exchanges, visible notes and product bounds, scroll width, fixed links and pager bounds |
| Rotation | Headline clearance and preservation of Flat White across portrait, landscape and 600 × 500 |
| Accessibility | Keyboard scene changes, live preference changes, short reduced-motion layout, skip link, tab labels, quiz focus, automated axe scans in each quiz mode |
| Café | Dish links, image fallback, menu categories, Visit us, back to top, exact configured order, Swiggy, map and phone destinations |
| Quiz | Retake and daily bonus, score saving, scratch reveal, reload, local board clearing and blocked storage |
| 3D | Both canvases, arrow-key rotation, camera reset activation and layer control state in desktop Chromium |

The browser matrix covers desktop Chromium at 1366 × 768, touch Chromium at 360 × 640 and touch WebKit at 390 × 844. Rotation checks also use 568 × 320 and 844 × 390. These are browser viewports on a computer.

## Findings and fixes

- Rotation could move Flat White beyond the sticky section. Resizing now preserves the relative position inside the track. The animated text sits inside its responsive container so an earlier transform cannot hide the headline after rotation.
- Leaving reduced motion could show Brew with Mango still selected. The scene, announcement and controls now initialize together on each preference change.
- The opening arrow clipped at 360 pixels and compact landscape rules collided at 600 × 500. The tray uses shorter copy on narrow screens and the layouts have distinct breakpoints.
- The quiz menu jump left keyboard focus offscreen. A native link now takes focus to the selected menu section. Result and replay focus resolve after the new elements mount.
- Multiword menu names broke ARIA references. Tab values now use space-free IDs. WebKit also needed an explicit tab stop on the skip link.
- Mobile visitors now see the address and directions before the café photo. Both food viewers support arrow keys and display local images if WebGL is unavailable.
- The scratch reveal depended on a successful browser storage write. In restricted browsing the quiz keeps progress until reload and tells the visitor.

## Manual review and limits

Independent testers inspected scroll reversals, compact layouts, keyboard navigation, dish dragging, layer toggles, camera controls and image fallbacks. Visual review included 320, 360, 390, 500, 568, 600, 844 and 1366 pixel widths across the investigation. Recheck physical iOS and Android devices, screen readers and camera interaction on representative hardware before release. Automated accessibility scans cover detectable issues only.

Coffeio should confirm branding and product imagery, menu and contact details, third-party destinations, quiz sharing URL and any in-store perk terms. Local checks validate link targets only. External app handoff, checkout and redemption remain unverified.
