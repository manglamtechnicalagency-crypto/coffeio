# Coffeio, Bikaner — reference and asset register

**Brand facts.** [Coffeio](https://www.coffeio.in/) uses the spelling Coffeio and lists the JNV area in Bikaner with phone +91 9784560707. Its homepage links to [directions](https://maps.app.goo.gl/74DKu1WL9os9HvUL7) and [ordering](https://onelink.to/coffeioapp). These are outbound links, not an integrated checkout. Confirm destination behavior on mobile before going live. [District](https://www.district.in/dining/bikaner/coffeio-sadul-ganj) and the local business listing support the address. Opening hours vary across listings, so none are displayed.

**Product names.** The [Swiggy menu](https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347), [cold coffee selection](https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347?query=Cold+Coffee) and [food listing](https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347?query=Snacks) informed the featured drinks, burger and cheesecake. The site shows a selection, not the full menu. Check availability with the café before publication.

**Product and design references.** The following images are for research, not bundled with the site. They show the mood and menu treatment to use when planning an approved shoot.

- [Latte, cookies and Coffeio table sign — Swiggy](https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy%2Cf_auto%2Cq_auto/FOOD_CATALOG/IMAGES/CMS/2025/9/20/9ec65c70-d6e6-4c3a-936d-cfd5c0ece51d_a72f7000-8603-4361-8a89-24068ef8d400.JPG)
- [Blueberry cheesecake — Swiggy](https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy%2Cf_auto%2Cq_auto%2Cw_300%2Ch_300%2Cc_fit/FOOD_CATALOG/IMAGES/CMS/2025/9/19/d77c83d4-76bf-4b42-b7e5-a0e7b71e9610_ef30ed99-8c0c-4f88-ad3a-3e81fd5a1781.jpeg) — a visual reference for plating, not the Biscoff cheesecake.
- [Cold coffee menu — District](https://b.zmtcdn.com/data/menus/641/21306641/67bf2070fcbb65e7282376cbe8af5312.jpg) — pale blue, coral lettering and botanical detail.
- [Nachos — Zomato](https://b.zmtcdn.com/data/dish_photos/4fb/a4acee2deb78362d022f6c748c21e4fb.jpeg) — a reference for the food photography.
- [Manual brew menu — Zomato](https://b.zmtcdn.com/data/menus/641/21306641/413594bbf2798f93f0e738c8dea89393.jpg) — cream paper and a coral accent.
- [Coffeio homepage](https://www.coffeio.in/) — current brand imagery. The façade image is labeled with a generated-image filename; do not treat it as verified documentation of the premises.

**Pinterest.** The initial research used partial previews. A later review used all three local MP4s listed below. The site contains no source video, sampled frames, reference audio or laptop mockups.

- [Pin 1](https://pin.it/6PkLFSWrv): strawberry and kiwi themes, oversized lettering around a drink, suspended fruit and a color change. Adaptation: three different background colors and two words framing each drink.
- [Pin 2](https://pin.it/1PEYvUoxf): a bean above a glass in the poster description, then a latte with short flavor, origin and roast notes. Adaptation: handwritten ingredient labels placed around the drinks, without unverified origin or roast claims.
- [Pin 3](https://in.pinterest.com/pin/1114922451537812186/): flying coffee beans around a pack and typography in the visible preview. Adaptation: individual beans move at different speeds and rotate while the first two drinks change, then disappear for the matcha scene.

**Logo.** The header and footer share `public/images/coffeio-logo.webp`, sourced from the [original transparent PNG](https://static.wixstatic.com/media/05d887_4517b98a82ef4785b8dbfe61b5e6b249~mv2.png) on [Coffeio’s official site](https://www.coffeio.in/). The local copy removes transparent margins and scales the complete kangaroo, coffee bean and wordmark to 600 × 343 pixels.

**Included artwork.** The seven images listed below are generated concept artwork. Request approved transparent product cutouts or a shoot of the three drinks, burger and cheesecake. Shoot the drinks against a clean backdrop, keep ice, glass edges and foam intact, and match a warm side light across the set. Ask for a wide table or café image for the visit section. The website ships with locally hosted Bricolage Grotesque, DM Sans and Caveat font files and license texts under public/fonts.

## Motion references and original artwork

The three individual MP4s were sampled at 16 positions each outside the repository. The supplied cover JPEG was used only to review the composition. The clips were matched by their visible content.

| Local reference | Observed motion | Coffeio implementation |
| --- | --- | --- |
| 8a1d43fd018f3ced5fa2313da4bdf728_720w.mp4 | Pink, purple and green drink changes with suspended fruit and moving lettering | Separate text, drink, color and ingredient layers |
| f6ca7efc06cf610367574a316b13b3c0_720w.mp4 | Split bean, falling particles, brewing vessels, continuous stream and a finished cup | Two masks on bean.webp, falling grounds, one glass brewer and a stream into latte.webp |
| 0f39386b6bebd1306635c64aa912c62f_720w.mp4 | Coffee packaging, a rotating cup, near and distant beans and an order action | Individual bean paths, rotating drinks and a persistent café order link |

The glass and brass brewer is original inline SVG in components/brew-artwork.tsx. The grounds, stream and shadow use CSS. The liquid masks and foam enlargement reuse the existing drink cutouts. The mango pieces and tea leaves are original vectors in public/images/mango.svg and public/images/leaf.svg. These are visual interpretations. Confirm the brewing depiction and ingredient styling with the café.

## Artwork handoff

All entries below came from the supplied Next.js archive. No separate approved photography accompanied it.

| Files in public/images | Used for | Approval or replacement |
| --- | --- | --- |
| latte.webp, flat.webp, matcha.webp | Iced Latte, Flat White, Mango Matcha Latte | Supply approved 1000 × 1000 transparent cutouts. Recheck the arrows against the ice, milk, foam and fruit layers. |
| bean.webp | Floating beans | Approve the decorative cutout or provide a square transparent replacement. |
| burger.webp, cake.webp | Food and dessert shortcuts | Supply approved square cutouts with full edges. |
| table.webp | Visit section | Supply a landscape café photo cleared for website use. Check the crop at phone and desktop widths. |

Confirm the displayed menu selection, ingredient labels, address and phone with Coffeio. The order, directions, phone and menu link values were cross-checked against the supplied sources. Confirm the app handoff and map pin on customers' devices before launch. No order was placed.
