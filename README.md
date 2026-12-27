# Voltura Places

**Save a place. Find it again.** A mobile-first location library for the trailhead, the quiet clearing, and where you parked. Freeware with MIT-licensed source. English and Swedish.

Save GPS positions on your device, then name them, choose a category or add a photo. **Save with details** can start from GPS, a photo’s embedded location or manually entered coordinates. Browse List, Map or Gallery and use Split on larger screens, open places or directions in Google Maps or Apple Maps, share a snapshot link, and import/export JSON backups. Optional account sync brings places and photos to your other devices when online. Signing in automatically adds device places to Private places, with safe retries; their device originals are cleared only after the account save is confirmed.

**New in 0.6.6** — Places checks saved route paths before offering to restore a backup. If another tab changes your library while you confirm **Replace**, the import stops so you can review the latest contents. You can also retry a failed draft save without retyping your edits. See the [full list of fixes](docs/verification.md).

- **Explore sample places.** Try eight illustrated examples, including a simulated walk, from Get started, the empty library or Settings. The sample never requests your location. Changes stay in memory and disappear on reload.
- **Record routes.** Save options → Track route records while Places is visible, including offline. Choose 5, 10 or 30 seconds in Preferences. Recording pauses when hidden; interrupted progress can be resumed, saved or discarded. Add a name, category, description or photo. Routes show duration, distance and separate map segments; navigation opens the start.
- **Follow saved routes.** Choose Follow route in route details or its action menu to see the saved path and your live position in fullscreen, with GPS accuracy, Re-centre and Show route controls. Following pauses while hidden and never saves or uploads your position. If you denied location access, allow it in your browser and choose Retry. Check path and photo availability before heading out. Downloaded paths work offline. Map backgrounds need internet. Estimates of remaining distance pause at ambiguous crossings and weak GPS fixes. There are no turn instructions or rerouting.
- **Share routes.** Signed-in users can publish a route and photo through a hosted link. Anyone with it can preview and save a copy. Links have no expiry; sharing again replaces your previous link, and you can revoke it. Saved recipient copies remain independent. Ordinary place links keep their existing photo-free format.
- **Private places and separate groups.** Choose a library before saving. Each group has its own places, photos and members; private places stay private. Copy a private place to a chosen group while keeping the original independent.
- **Display name.** In Settings → Account & sync, choose the name that appears to group members and on join requests. You can change or clear it later. Your sign-in methods stay available in Account settings.
- **Invite from inside the app.** In Settings → Groups, create a named group and share its four-digit code. The recipient signs in and enters it in their own app; the owner approves the request. Codes remain available until approved or cancelled. One account supports up to 20 groups, with up to 10 members each. Members can add, edit and delete shared places and photos.
- **Descriptions and personal status.** Add an optional description that follows the place when shared. Mark places as Want to visit or Visited; status belongs only to you, including in groups. Saving your current position marks it visited automatically. Add a place or route to several private collections. Combine category, type, status, collection, photo and radius filters. Choose compact rows or see photos and short notes alongside live distances.
- **List, Map, Gallery and Split.** Explore clustered place pins and route starts. Choose **Drop pin** on the map, tap a spot and select **Use this spot** to name and save it. Select a route to see its full path, or expand the map to fullscreen. Preferences offers Naturkartan terrain for Sweden, with contours, forests and wetlands; OpenStreetMap is the default. Saved places remain available offline; map backgrounds require internet and have no downloadable regions.
- **Search the map.** Choose Map search below the search field to look up Swedish place names through Lantmäteriet. See results on the map and compare approximate distances when your location is available. Save a result as a place or adjust its point on the map first. Map search requires an internet connection.
- **A readable interface.** Dark by default, with ten themes, Light and System modes, English/Swedish, 12 category colours and 49 icons, optional English/Swedish category names with a one-name fallback, large phone controls, and a desktop details pane.
- **Offline and recovery.** Saves commit locally before success. Signed-in changes sync when online. Settings → Backup offers device-storage retention and JSON backups, including route geometry in version 3 (versions 1 and 2 remain readable); browser data can still be cleared, so keep exports. Downloaded group copies remain readable after access ends. Backups are unencrypted. Even group backups contain your private visit statuses and collection names. Keep them somewhere safe.
- **Install from your browser.** Open Places first. iPhone Safari: menu beside the address bar → Share (or the visible Share button) → View More if needed → Add to Home Screen → Add, keeping Open as Web App enabled when shown. Android Chrome: More → Install and create shortcut → Install. No app store, paid map API or runtime AI service.

![Current dark Places interface with synthetic example places](site/assets/app-mobile.png)

App: https://places.voltura.se/ · About: https://voltura.se/places/

## Develop

```sh
npm ci
npm run setup
npm run dev
```

Node 24 LTS and npm 12. `npm run dev` runs the local API/built app with local D1 on port 5174. For visual review, run `npm run dev:ui` and always use http://127.0.0.1:5173/. It updates live with changes in this checkout and reuses an existing matching preview. If another app or checkout owns the port, startup reports a conflict instead of selecting a different port. Local sign-in needs explicit local configuration; no real email is sent by tests.

The local API runs with Wrangler’s optional database explorer disabled. Local D1 remains available.

Run `npm audit` after installing the locked dependencies. The [build dependency notes](docs/architecture.md#build-dependency-security) explain why Places pins the two packages Workbox uses to find files for offline use.

Run `npm run format` after editing source. `npm run check` enforces the shared formatting and style rules as well as types and module boundaries; CI runs the same check. See the [source-style policy](docs/architecture.md#source-style) for language-specific conventions.

```sh
npm run check
npm test
npm run build
npm run test:api
npm run test:auth
npm run test:browser
```

See [documentation](docs/README.md). Browser-local data can be cleared/evicted; account sync and exports provide recovery. Shared links and exports contain location data.

## Publish

`npm run publish` checks and publishes the exact clean-main commit through Sites. `npm run publish:promo -- --dry-run` reviews the one.com upload list without connecting. Public GitHub owns reviewed source; Sites keeps its deployment source mirror. The promo publisher cannot write outside `/places/`.

Sites is currently included with eligible OpenAI subscriptions during public beta, subject to usage limits and future policy. No additional services or credits are purchased by the scripts.
