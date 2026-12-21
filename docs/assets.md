# Asset provenance

The current social cards use Save a place. Find it again. and Spara en plats. Hitta tillbaka. Both combine the product mark, terrain strokes, localized text and a capture of the working app.

`public/flags/gb.svg` and `se.svg` are local vector drawings of the UK and Swedish flags for English/Svenska selection, following Music's country choices. They require no external image service or font support.

The Places pin/check SVG is original project artwork, with a dark forest surface and mint gradient matching the app’s default theme. PNG app icons are deterministically rendered from it with resvg during build.

`scripts/branding.mjs` generates normal 192/512 icons, dedicated opaque safe-zone maskable icons, 152/167/180 Apple touch icons, small PNG/ICO favicons and a Windows tile icon. `assets/branding/apple-startup-devices.json` starts from an independent copy of Air's device catalogue, expanded with older Pro/Max and Mini sizes verified against Playwright's device descriptors: 16 iPhone/iPad screen/DPR combinations, both orientations and both system appearances (64 startup PNGs). Air is not imported or modified by the build.

Apple touch icons use opaque square backgrounds for iOS corner masking. Startup images show only the Places mark and name. Android's installed launch presentation uses the manifest icon/background. Startup images and social cards are excluded from Workbox precaching to avoid downloading every device variant on updates.

English/Swedish 1200×630 social cards are generated locally from project vector artwork, the matching localized mobile screenshot and the checked-in Inter font. Inter was obtained from the Google Fonts repository (`ofl/inter/Inter[opsz,wght].ttf`); its SIL Open Font License is retained beside it. The font is a build input, not a browser font download. The promo publisher allows only the two localized, content-hashed social image names inside `/places/assets/`.

The panoramic forest in `site/assets/forest.webp` and eight illustrative photographs in `src/client/examples/` were generated for this design. The images show the lake, trail, café, jetty, parking, chanterelles, lookout and lunch stop. They are illustrative scenes. The in-memory library includes synthetic names, coordinates, dates, status and collection choices, and an illustrative path around Källtorpssjön. It provides no directions. The original contour drawing in `src/client/terrain.svg` supplies both the app and promo. The app tints the landscape and contours to the active theme and precaches them with the examples.

The promo shows the running application with this synthetic library. With the shared Vite preview running, use `node scripts/capture-promo.mjs` to refresh all 50 localized captures, or pass `--app-only` or `--themes-only` to refresh one set. The script checks the checkout and uses isolated browser profiles. The development entry at `/review/` supplies a temporary IndexedDB, local preferences and a signed-out session with no account writes. The capture hides only its development notice and native scrollbar. The production sample entry uses a separate in-memory library and disables live position access, account actions and real library changes.

Chromium captures the 390×844 List, Gallery, filters and follow screens and the 1366×850 Split view in both languages. WebKit captures all ten themes in both color modes and languages at 402×874 and 3× density. Each file in `site/assets/themes/` is a 1206×2622 WebP, matching the [iPhone 17 Pro display resolution](https://support.apple.com/en-us/125090). The captures use browser emulation and a signed-out eight-place library. OpenStreetMap provides background tiles in map images, with visible attribution and a credit on the promo. The supporting images show the product as rendered without device-specific UI edits.

The app uses system fonts and Lucide icons (ISC license). React, Better Auth, Zod and Workbox use their respective open-source licenses; bundled third-party license comments are retained by the build. No paid image, map, font or AI generation service is required.

# Photo test fixture

`tests/fixtures/photo.jpg` is a generated solid teal rectangle, with no personal imagery or location metadata.

`photo-gps.jpg` adds synthetic EXIF GPS (59.5, 18.25) to that rectangle to verify metadata parsing. It is not a real photograph or captured user position.

# Other build inputs and credits

Startup PNGs and the English and Swedish social cards use lossless truecolour compression. The encoder removes an alpha channel only when all pixels are opaque and keeps the smaller encoding. The branding regression compares decoded RGBA pixels and dimensions against the original artwork for all 66 images. The promo and app reuse the same social-card bytes.

`src/client/foundation/sweden-boundary.json` contains Sweden from Natural Earth 1:10m Admin 0 Countries, obtained from the [official data repository](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson). Natural Earth data is [public domain](https://www.naturalearthdata.com/about/terms-of-use/). It selects map coverage locally. The Swedish terrain background is served by Naturkartan. OpenStreetMap tiles retain their attribution.

## Previous captures

The 21 December 2026 capture set replaces the November mobile, desktop and theme images. Those earlier screenshots used a simulated three-member group. Its name, Family / Familjen, was sample content. The sharing feature is called Groups / Grupper.
