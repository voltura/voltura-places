# 0.6.6 — Bug fixes, 27 December 2026

These 200 cases come from source review and automated checks against 0.6.5. Some share a fix. The list includes accessibility and browser compatibility issues. It does not represent 200 independent reproductions. Browser checks use emulated devices and simulated locations. Regression coverage includes a stale Replace confirmation, a damaged path cache, a mismatched export summary, coordinate validation and shared route handling.

## Installation, preferences and browser events

1. A normal tab entering element fullscreen discarded the installation offer.
2. An installed minimal UI or window-controls-overlay window could show installation instructions.
3. An already consumed browser prompt could replace a new offer when dispatched again.
4. A rejected userChoice went unhandled while prompt() was unresolved.
5. Embedded iOS web views with a Safari marker could receive Safari menu instructions.
6. Android in-app browsers without a WebView marker could receive Chrome menu steps.
7. Desktop shells with a Chrome marker, including Electron, advertised a missing browser install menu.
8. Separately branded Chromium browsers such as Yandex Browser were treated as Google Chrome.
9. A timed-out reporting request that failed to settle blocked every future report.
10. A delayed storage event could override an unsaved reporting opt-out.
11. Page suspension could leave an activity request in flight across a cached navigation.
12. Restoring a frozen page ignored preference changes from other tabs.
13. Removing the optional compact-row setting during a concurrent preference merge could leave compact rows enabled.
14. A width change before the browsing listener attached left the wrong layout active.
15. A disposed update watcher could still start a network check.
16. Returning from browser history could leave an update undetected until the next polling interval.
17. A failed activation message hid the retry button.
18. An update check finishing after monitor replacement could overwrite the new monitor’s notice.
19. Disconnecting during an update check incorrectly reported a server outage.
20. The map chooser copied small coordinates in scientific notation.

## Library, collections and photos

21. Place details copied tiny coordinates in exponent form, which manual entry rejects.
22. The visit selector presented account changes and edit conflicts as device storage failures.
23. A route with a custom category had no spoken route type in details.
24. A list row with a route icon did not expose its record type to screen readers.
25. The distance from the user had no spoken distinction from the length of the route.
26. Route action buttons were labeled Edit place.
27. The row actions control did not expose its dialog behavior.
28. Missing IntersectionObserver disabled the paginated list including its manual button.
29. A queued visibility callback could add an extra batch after disconnect.
30. Split selection could be outside the scrolling pane while still within the window bounds.
31. Thumbnails crashed in browsers without visibility observation.
32. A broken thumbnail could cover the category fallback with a broken-image icon.
33. A failed full image decode left a fullscreen action for a broken image.
34. The asynchronously loaded photo failure was silent for screen readers.
35. Photo selection errors stayed in the previous language after a preference change.
36. Reading a photo without GPS provided no live status to an assistive reader.
37. The bilingual category input inherited the interface language instead of the selected name language.
38. The one-name fallback instruction was disconnected from category input.
39. Pinch zoom could collapse the category editor by treating the zoomed viewport as keyboard space.
40. The category editor could fail to open without ResizeObserver.
41. A newly added collection vanished from the picker when deselected.
42. Choosing a collection moved it to another position while navigating the list.
43. Closing the collection sheet mid-save hid failures and discarded the pending selection.
44. Editing a rejected collection left the old error attached to the corrected name.
45. Long pasted collection names were silently truncated and could target a different existing collection.
46. Imported category ID all collided with the All filter.
47. Ordinary spaced searches failed across line breaks in notes.
48. Searching a name followed by a category missed records without descriptions because the index inserted two spaces.
49. Removing an active filter by keyboard left focus on the document.
50. Keyboard activation of Clear search dropped focus when the button disappeared.
51. A conflict displayed a category’s fallback name instead of its selected translation.
52. Repeated Keep both actions had no record context.
53. The library result count changed silently as a query was entered.
54. The filter button’s active dot was hidden from assistive readers.
55. Applying unrelated filters could overwrite another tab’s compact-row change.
56. A removed or recased collection could be reapplied from a stale filter sheet.
57. The nearby filter’s GPS instructions were not associated with the distance selector.

## Location review and map search

58. A blocked geolocation property could throw before acquisition error handling ran.
59. A position with a string timestamp could pass the freshness check and produce the wrong capture time.
60. A missing position object threw instead of being rejected by the fix validator.
61. A permission-listener cleanup exception interrupted GPS watch and timer cleanup.
62. Denial while waiting for the first fix could appear as a timeout.
63. A transient provider error during a denial retry masked permission refusal at the deadline.
64. A throwing permission listener prevented the fallback recovery poll from starting.
65. A backward clock adjustment admitted fixes beyond the review deadline.
66. An expired review still announced a successful search with no usable reading.
67. Returning from a suspended tab could leave stale review controls enabled.
68. A confirm click in the interval before the expiry timer ran could silently do nothing.
69. Distance sorting in map search had no deadline while the permission prompt was open.
70. A second provider callback could change a completed distance-sort result.
71. Unavailable GPS support was misreported as a failed map search location reading.
72. A rejected map query was reported as a general service outage.
73. The search input lacked an association with its validation error and stayed unfocused after rejection.
74. Retry submitted the previous query even after the visible query changed.
75. Rate-limited map searches lacked the retry action offered after temporary failures.
76. Duplicate result identifiers could select the wrong pin and location to save.
77. Search result pins activated on modified key combinations and during text composition.
78. A search pin close to the map edge was only partially visible when selected.
79. The search and point-picker canvases used an accessible name on a generic element that cannot be named.
80. The search map could not initialize in the absence of ResizeObserver.
81. The map search result list did not announce the number of matches.
82. The fixed Add and Adjust actions did not identify which search result they would affect.

## Background GPS, following and recording previews

83. A restricted Permissions API getter could break library startup.
84. A failed permission listener registration prevented already granted background distance updates.
85. Permission listener removal errors could leak the library visibility listener.
86. The background distance poll kept requesting GPS after a silent permission revocation.
87. A cached navigation could restore a stale library position before the next poll.
88. A queued list-focus callback could put an older position back into the list after cleanup.
89. Route following kept accepting callbacks from a watch after permission denial.
90. Returning to a denied follow session requested GPS again without explicit Retry.
91. A synchronous wake-lock release failure interrupted follow cleanup.
92. A failed watch setup left the screen wake lock held.
93. A future-dated fix extended the follow marker’s lifetime beyond fifteen seconds.
94. Wheel input at a zoom limit paused automatic centering without changing zoom.
95. Box zoom did not pause centering and the next reading undid the user’s chosen view.
96. Changing language panned the follow map without a new fix.
97. An offline follow map lacked a finite maximum zoom without a tile layer.
98. A follow map failed to mount without resize observation.
99. The live map’s instructions were attached to an unnamed generic container.
100.  A restored connection did not recover a failed follow path until manual retry.
101.  A path downloaded in another tab left the open follow view showing a failure.
102.  Concurrent GPS and route download failures exposed indistinguishable Retry actions.
103.  The route progress meter announced two distances without saying which was the total.
104.  Wheel or touch gestures on the static map preview could trigger browsing behavior.
105.  At the map zoom limit wheel input could hide the save controls without changing the map.
106.  Box zoom skipped the library’s normal map-browsing behavior.
107.  Repeated keyboard events could open a place or cluster more than once.
108.  Modified shortcuts could activate route endpoints.
109.  The library map could fail completely without a ResizeObserver.
110.  The library map keyboard instructions were attached to a generic container with no naming role.
111.  A selected path that failed offline stayed absent after reconnecting until the map moved.
112.  Storage used by another route download was missing from an active recording’s capacity estimate.
113.  Failure to read the route quota could display an invented free-space estimate.
114.  An older map snapshot remained visible after reading the latest recorded points failed.
115.  A draft read failure was misidentified as a failed map module download.
116.  A failed recording preview could not be retried while recording was paused.

## Backup, restore and offline files

117. Replace could discard intervening edits after confirmation without checking the reviewed snapshot in the write transaction.
118. The import dialog offered a restore when a referenced route path was missing.
119. An unexpected or duplicate path attachment reached confirmation despite an invalid manifest.
120. A path with invalid JSON or an invalid segment structure passed file selection.
121. A path filed under the wrong content ID appeared restorable.
122. Inconsistent route summaries reached confirmation even when the path contradicted them.
123. An oversized set of route attachments reached confirmation before the device quota check.
124. A large restore compared every path with every route, blocking the interface unnecessarily.
125. Superseded imports continued computing path digests after a workspace change.
126. Export could produce a file that failed restore because its route summary disagreed with the saved path.
127. An export could exceed the file picker’s restore size limit, including from indentation alone.
128. Backups made on the same day requested identical filenames.
129. An exception while starting the download leaked the in-memory backup URL.
130. Large downloads could lose their object URL after only one second.
131. The export notice claimed the backup was saved before the browser finished downloading.
132. Export showed an attachment or storage error when the session needed renewal.
133. Export hid local attachment capacity problems behind a generic failure.
134. Dismissed backup reads still decoded the entire file.
135. A file selection could reappear after resetting the current workspace.
136. An unreadable backup was reported as malformed content.
137. A valid backup over its photo budget was reported as corrupt.
138. A failed JPEG pixel decode during import was reported as a device write failure.
139. The import sheet could be dismissed while its write was pending.
140. Switching import modes kept the previous mode’s error visible.
141. Transfer errors stayed in the old language after a language change.
142. Import guidance omitted routes from the supported contents.
143. A malformed cached path could reach the map renderer without shape validation.
144. Valid geometry stored under the wrong ID could display a different route.
145. Importing a correct backup could not repair damaged route bytes with an existing ID.
146. Route responses for an account that had already changed were left downloading.
147. A stream cancellation failure could mask the original route download error.
148. Invalid route response shapes could surface as unrelated schema exceptions.
149. A denied route download was reported as a missing file.
150. Storage totals ignored attachment changes broadcast from another tab.
151. Device storage read failures were silent to screen readers.
152. The offline download action could continue after access was revoked.
153. Returning to a details view could show stale offline availability when tab notifications were unavailable.
154. The offline panel advised checking the connection for quota and session failures.
155. Offline availability changes lacked live feedback.

## Editing and draft recovery

156. Manual entry rejected the typographic minus sign used in the coordinate guidance.
157. A rejected coordinate pair left keyboard focus on Save.
158. The editor failed to identify which coordinate was invalid to assistive technology.
159. A legacy draft with only one coordinate could hide manual entry.
160. Invalid draft accuracy values could trap a draft behind unrelated coordinate errors.
161. A saved comparison base for a different record could be used during draft recovery.
162. Automatic location refinement could restart over an explicitly recaptured fix with the same coordinates and accuracy.
163. A transient draft write failure blocked an update with no direct retry.
164. A missing category showed the generic label instead of the customized fallback category.
165. A restricted location getter could crash the editor’s location button.
166. A previous GPS error remained visible after opening and cancelling a new review.
167. GPS updates could modify a draft behind a discard or delete confirmation.
168. The Cancel action remained enabled while photo processing blocked it.
169. A cancelled pointer gesture could select the entire suggested name on a later release.
170. Editor errors stayed in the previous interface language.
171. A collection recased in another tab could appear unchecked or be impossible to deselect.
172. The collection length or count error was disconnected from its input.

## Public usage statistics and promo pages

173. The activity panel claimed history began with the current release even when no history date was available.
174. An unavailable refresh could leave the previous history date next to blank metrics.
175. A history start later than the report time was displayed as valid.
176. The 30-day total could be displayed below a shorter activity window.
177. An impossible personal average could be displayed for an empty account base or above all cloud places combined.
178. A visible page could show yesterday’s Today count after Stockholm midnight.
179. Resuming a sleeping device relied on a timer that can pause during sleep, leaving stale figures.
180. A statistics fetch that ignored abort could block all later refreshes.
181. Subsequent refreshes left the usage region marked idle during network activity.
182. The explanation conflated 31-day retention with the rolling 30-day metric and omitted the route exclusion.
183. Switching promo languages lost valid percent-encoded section anchors.
184. A page restored from browser history could display the previous theme after a change in another tab.
185. A deferred close event could clear a newly reopened zoom image.
186. Zooming an unavailable screenshot left the visitor in an empty dialog.
187. A browser without element animation support switched the tour image but kept the old zoom target.
188. Screen readers could not tell the light and dark screenshots of a theme apart.
189. Changing a tour selection silently replaced the preview outside the reader’s current focus.

## Shared routes

190. A new shared link left the previous preview download running.
191. An empty photo field passed the route snapshot schema when no photo was referenced.
192. The shared preview ran nested validation before checking the total route point budget.
193. A cancelled save of an already stored snapshot could report success.
194. An incoming route and an outgoing link could display each other’s errors.
195. A closed or replaced preview could finish saving a stale selection without visible feedback.
196. A route without a photo was advertised as publishing a photo.
197. A shared route photo was marked decorative in the incoming preview.
198. A link rate limit was described as a sync failure and encouraged immediate retries.
199. A concurrent route edit failed without explaining that the saved version needed review.
200. A failed destination save hid library capacity and group-access errors.

# 0.6.5 — Development dependency updates, 27 December 2026

The eight open Dependabot alerts on `a962289` affected development tools. Each package below had one copy in `package-lock.json`. The update keeps the existing Vite minor version and the two Workbox overrides. ESLint already allows the patched cross-spawn version.

| Dependabot alerts | Package     | Previous | Updated |
| ----------------- | ----------- | -------- | ------- |
| #14               | vite        | 8.3.6    | 8.3.8   |
| #7, #10, #11      | cross-spawn | 7.0.6    | 7.1.2   |
| #4, #17           | glob        | 14.0.2   | 14.0.9  |
| #5, #8            | minimatch   | 11.0.1   | 11.0.28 |

`npm audit` also flagged both semver branches and the copy of ws used by Miniflare. The lockfile now resolves semver 6.3.2 and 7.8.6. Wrangler 4.171.0 and the Worker test harness share Miniflare 5.20261201.0-beta with ws 8.23.1. The updated audit reported zero vulnerabilities.

The dependency tests check the locked glob and minimatch versions, Workbox file inclusion and exclusion, rejection of excessive pattern expansion, and matching at both ends of a numeric range. They avoid relying on the matcher's internal storage layout.

SHA-256 of `package-lock.json` changed from `bfcd12ae955a33e7cf42bbe2dcd91fbc20661051fa9b4aa6206db6a0e948a403` to `88edc6d89399f76451449e09a7d22915ca43d60e597cf12e02038392e3a66337`.

# 0.6.4 — Bug fixes, 27 December 2026

These 100 entries describe the failure cases addressed in this release. Related symptoms are grouped. The list includes findings from source review as well as reproduced failures. Automated checks cover the release as a whole. Individual entries do not imply separate end-to-end reproductions or physical-device testing.

## Route recording and following

1. A fix queued just before Stop or Hide could move across a segment boundary.
2. Waiting for pending writes inflated the final recording time.
3. A backwards GPS timestamp could join locations across a clock discontinuity.
4. Synchronous browser errors during permission queries, wake lock requests or GPS cleanup could prevent recording or strand a watch or lock.
5. Hiding and returning could restart GPS after permission denial.
6. Starting in a hidden tab reported waiting instead of paused.
7. Unsupported GPS or recording APIs produced storage errors.
8. At the recording limit, a failed final checkpoint went unreported and a full draft could resume.
9. Preparing a draft permanently allocated a path before Save and saving did not verify the path against the current draft.
10. A delayed editor autosave could outlive a successful route save.
11. Discarding a recovered recording left its matching editor draft.
12. A locked or read-only recovery sheet could trap the user.
13. Swedish recordings defaulted to an English name.
14. Short routes showed zero minutes.
15. Stopped drafts still instructed the user to stop recording.
16. A late older GPS fix displaced a newer position while following.

## Sharing, backup and storage

17. Clipboard refusal lost the fallback URL behind a false success notice.
18. A new shared link could leave the previous sheet open or accept a stale route response.
19. Finishing a route save could close a newer incoming route.
20. A failed revocation left an error after a successful retry.
21. Shared route categories ignored the chosen language.
22. Route sharing and failed route links incorrectly referred to places.
23. Read-only copies offered public link changes that could never succeed.
24. A changed server revision could publish a route the sender had not reviewed.
25. Failed snapshot imports could leave retained geometry at capacity or allocate a fresh photo on each retry.
26. Corrupt UTF-8 bytes could silently alter imported text.
27. Corrupt path data produced a storage error during restore.
28. Import summaries used plural labels for single records.
29. Distinct identical guest records could collapse and lose personal visits.
30. A stable group copy of the opposite kind counted as a duplicate.
31. Different stable source IDs with equal content could be treated as legacy duplicates.
32. A deleted copied category could be replaced by an unrelated namesake.
33. The storage panel missed downloads in the current tab.
34. An older storage read could replace newer totals.
35. Private library counts could disappear during a failed group-menu refresh.

## Browsing and controls

36. Direct Save could bypass the collection picker membership limit.
37. Collection filter options collapsed repeated internal spaces.
38. Deleting the last sample collection membership left a phantom filter.
39. System theme changes left the sample library in the old theme.
40. Clear filters in the sheet left search and category active.
41. Changing radius could leave an obsolete GPS request blocking results.
42. The signed-in Gallery heading counted records without photos.
43. An empty Gallery lost its heading and onboarding actions.
44. Gallery suggested adding photos while the filter excluded them.
45. A fullscreen selection could leave the previous split preview highlighted.
46. A group visit conflict could carry the name of an unrelated private place.
47. A pinned result shifted keyboard focus to an old row after Show more.
48. Repeated row map actions lacked accessible record context.
49. Single-result filter descriptions used plural nouns.
50. Cache read failures left stale Saved or indefinite Working states.
51. Archived group copies offered downloads after access ended.
52. An outside drag could consume the next keyboard activation.
53. Outside dismissal of save bar preferences lost focus.
54. Arrow Up from the open Save options trigger selected the first action.
55. The dock selector lacked arrow-key opening and attributed its open menu to the header.
56. Restoring a read-only save bar sent focus to a disabled control.
57. The desktop-only save bar shortcut appeared on wide touch devices.
58. Canceling Drop pin could try to restore focus to a removed button.
59. A global update could interrupt a route or category editor and lose unfinished changes.
60. Tooltips could retain stale text or remain visible for inert controls.
61. Forced-colors mode hid the keyboard outline on custom selectors.

## Maps and editing

62. Search pins lacked keyboard activation.
63. Resizing the picker shifted the crosshair location.
64. Adjusting a search result announced ordinary browsing instructions.
65. An obsolete distance sort could update a new map search.
66. Following advertised actions on noninteractive pins.
67. Follow zoom labels stayed in the previous language.
68. Browser shortcuts and disabled zoom buttons could pause automatic centering.
69. Rerendering the library reset a panned route view.
70. The start-only preview fit overrode the full supplied route path.
71. Keyboard selection from a cluster lost focus on the preview.
72. The map announced routes as places.
73. Route starts could disappear near the Mercator latitude limits or after panning across repeated world copies.
74. An isolated middle fix disappeared between two gaps.
75. A malformed matching draft could be overwritten on opening the editor.
76. A missing category showed Other but selected a different option.
77. The GPS reminder disappeared on a canceled retry and appeared for new pins.
78. A failed draft flush hid the update retry action.
79. Route deletion confirmation described deleting a place.
80. An externally deleted record left a nonworking Delete action.
81. Recovering a deleted route draft lost its route type.
82. Deletion and conflict errors misreported a busy sync as storage failure.
83. Removing a photo retained a failed replacement error.
84. Missing photo location suggested unavailable manual entry.
85. Photo storage failures looked like unreadable images.
86. A late one-shot GPS failure ignored the acquisition deadline.
87. Whitespace in one category translation hid the other fallback.
88. Reverting a preset rename could remove its built-in identity.
89. Category deletion omitted affected routes from the confirmation.

## Accounts and groups

90. Pasting a formatted six-digit code could truncate the last digit.
91. Sending or rejecting a code left keyboard focus outside the code field.
92. Screen readers missed the email and code instructions.
93. A connection retry still asked for an already verified code.
94. Requesting codes too quickly produced a connectivity error.
95. The email form accepted a reserved address that the server always rejects.
96. Linking an email used a sign-in label for confirmation.
97. The display name limit truncated decomposed Unicode before normalization.
98. Editing then restoring a saved profile name could disable a needed refresh retry.
99. A failed follow-up read made a successful group join request look unsuccessful.
100.  Approving or declining a request erased an unrelated invitation code being entered.

# 0.6.3 — Update dialog, 21 December 2026

On 0.6.2 the first-load tab could keep a stale prompt after the replacement worker activated, both locally and from a second tab. The browser regression uses two real clients and a replacement under the same scope. The delayed activation case holds the real update message for 30 seconds of browser time. Additional cases cover a slow first installation, a stalled worker and an offer disappearing before acceptance. The editor tests exercise draft restoration after a real replacement.

# 0.6.2 — Desktop save bar, 21 December 2026

The auto-hide browser scenarios cover the five-second desktop timer, an empty library, pointer and keyboard use, the shortcut, preference persistence, responsive layout and the existing phone scroll gestures. A local Gallery check uses an isolated test account and example photos in English and Swedish to inspect the full bar, the shortcut panel and the restore control next to place details. The phone checks use emulation.

# 0.6.1 — Account return and group discovery, 21 December 2026

Local browser tests exercise the Sites return URL, linked and unlinked identities, explicit registration, sign-in field validation, separate counts, and chevron alignment at 320, 390 and 1366 pixels. Synthetic worker tests exercise the real session, identity, membership and count queries, including deleted records and removed memberships. The visual pass uses isolated English Chromium and Swedish WebKit profiles. The provider chooser, real identities, inbox delivery and physical phones are outside these tests.

# Library, field use and promo review, 21 December 2026

The owner reviewed the app locally and approved publication of the app and both localized promotional pages. These results cover the 0.6.0 pre-release checks.

## Library performance

The table shows medians of three local Chromium runs using phone emulation and a synthetic guest library. The test populated the device store in the built app, searched for one match and cleared the search for each library size. These times include browser automation on the development PC. Clearing search measures when the initial 48 results are ready for interaction. The previous implementation restored every card.

| Places | Initial DOM elements | Search for one | Clear search |
| -----: | -------------------: | -------------: | -----------: |
|     50 |                1,324 |          21 ms |        50 ms |
|    500 |                1,324 |          33 ms |        38 ms |
|  2,000 |                1,324 |          44 ms |        57 ms |
|  5,000 |                1,324 |          25 ms |        42 ms |

At 5,000 places the earlier review measured 115,208 elements, 302 ms for search and 1,382 ms to clear it. Keyboard activation of Show more focused the first new place. Closing the next place's details restored focus to that card with no change in scroll position. More rows join the document as the user browses.

## Independent review and browser checks

Two independent code review passes and focused regressions covered attachment failures and obsolete pending uploads, private collections during mixed-version sync and restore, and ambiguous route progress. The production build passed 434 unit tests, 229 Worker/D1 checks, 70 route API and migration checks and the local authentication runtime test. Test accounts and email transport were local fixtures.

On Chromium, first visiting the sample after the service worker was installed worked offline in English and Swedish. All eight illustrative photos decoded, the simulated route rendered and reloading and returning kept the personal library empty. The production build reports 47 precache entries (1,848 KiB) including the sample photos, compared with about 1,200 KiB in the original review. Background map tiles still require a connection.

Chromium and WebKit checks covered light and dark palettes, themed motion, enlarged text, keyboard navigation and phone layouts. Pixel comparisons with and without the trees confirmed the landscape shows through the surrounding bar while the split button stays opaque. Both localized promo tours displayed all three previews and linked to the matching local sample at 320 and 390 CSS pixels in both engines. The 60-file promo manifest was confined to the Places directory. Automated axe scans reported no violations on 15 sampled surfaces.

The full browser run passed 419 of 422 cases. The WebKit Retro Wood check timed out after capturing both modes and its worker also timed out during teardown. It passed in isolation. After the following test setup fixes, both group cases and a new offline sample regression also passed. Together the runs cover 423 distinct scenarios.

Chromium timestamps the emulated location when configured. A run that spent 16 seconds on layout checks delivered a stale reading, and Save position waited as designed. Refreshing the simulated reading immediately before capture fixed the test without changing the app's 15-second freshness check. The access-revocation test waits for the intended group and initial sync before opening its editor.

A separate WebKit check of photo recovery passed in an isolated persistent profile. Playwright's private WebKit profile rejected even a standalone IndexedDB Blob write. The persistent-profile result does not establish support for storing photos in private browsing.

Physical phone checks remain open for walking with a locked screen, permission changes, GPS accuracy, battery use, reconnection, recovery and assistive technology. Simulated positions and browser emulation cannot establish field reliability. No live account, email delivery or deployment was tested.

# Map control alignment, 29 November 2026

A physical iPhone screenshot showed Sätt ut nål lower than Visa sparfältet. In the shared preview, Swedish iPhone emulation showed single-line labels in two 48px-high buttons at widths of 375px and 390px. At 320px with text enlarged to 175%, the buttons wrapped to equal heights. Swedish Chromium and WebKit phone tests cover alignment after scrolling, tapping the actions, focus after cancelling the picker and placement in fullscreen. Verification of the corrected layout on a physical iPhone is pending.

# Drop pin, 29 November 2026

Mobile Chromium verified the stored coordinates after tapping the picker and reloading, first use of the picker offline, and keyboard cancellation in a filtered fullscreen map. The empty map used a recent permitted location when available and showed Sweden with no GPS request otherwise. Signed-in tests covered private and group saves, loss of membership during picking, and browsing the retained read-only group. Swedish WebKit iPhone emulation verified saving a pin and seeing the confirmation over the fullscreen map. Physical iPhone behavior remains unverified.

The 35 focused browser scenarios, 404 unit tests, 219 authorization and data-integrity checks, 70 route API and migration checks, project checks and production build passed. The owner chose to keep the lower-left Drop pin button after reviewing its placement in the shared preview.

# Map search, 7 November 2026

- First iPhone location approval could appear to fail until Save position was tapped again. The app now waits for the native acquisition while the permission prompt is open and retries one initial native denial even if the browser's permission status stays stale. A second native denial still ends the request. The regression simulates the permission timing with GPS review on and off.

- Local tests use a simulated Ortnamn response to check query validation, concurrent throttling, provider failures and multiple placements. The SWEREF 99 TM conversion matches PROJ for the documented GeoJSON reference point. Browser tests cover empty libraries, linked pins and results, location denial and expiry, stale requests, and guest, private, writable-group and read-only-group behavior.
- The mobile Chromium test checks that result-pin tooltips use the theme, nearby and distant results show the preferred distance units, cancelling the picker retains selection, and confirming a map point passes the adjusted coordinates into the saved record with unknown GPS accuracy.
- The production portal confirmed the OrtnamnDirekt v2.2 subscription and the `ortnamn_direkt_read` scope. Bruno used the production Client Credentials grant and received HTTP 200 with a nonempty EPSG:3006 GeoJSON collection for `Slåboda`. The local browser preview uses sample results. An end-to-end search through the deployed Sites Worker and a physical phone check remain separate verification steps.

# Naturkartan map legend 0.3.0, 5 November 2026

All 35 map, recording and route-following browser scenarios passed. The new English desktop and Swedish phone cases cover opening and closing the fullscreen legend, keyboard focus, preserving the map position, control spacing, going offline and falling back to OpenStreetMap after terrain tile errors. The tests use emulated viewports and mocked tiles.

# Browser verification release 0.2.9, 5 November 2026

All 386 Playwright scenarios passed. Category appearance checks now include the seventh preset and the Route icon. Recovery checks verify the switch to Private places when group access ends during a backup import and the current retry messages when a transfer reaches capacity. The auto-hide scenario allows up to 60 seconds for its scroll, focus and screenshot sequence under suite load.

# Phone usability review 0.2.8, 5 November 2026

The five requested journeys were reviewed against the current implementation and the shared `npm run dev:ui` preview at `http://127.0.0.1:5173/`. Focused changes keep Done/Save outside the editor's scrolling body, distinguish discarding edits from deleting a saved place, expose active category/status filters and clearing, show complete group/save-destination names, confirm recording discard, keep Stop reachable with contextual location retries, and make Follow route the only primary route-details action. Empty libraries offer Track route directly. The owner's screenshot feedback also extended the existing themed sheet/menu scrollbar to the page. Installation, guest sign-in choice and transfer recovery were reviewed and retained.

Formatting, `npm run check`, all 401 unit/data tests, the integrated build, 218 workerd/D1 authorization/data-integrity checks and 70 route API/migration checks pass. The broad browser run passed 151 of 163 scenarios initially; twelve exposed stale group/transfer assertions and new editor test setup assumptions. Those twelve and 42 additional save/GPS/photo scenarios all pass in the corrected 54-scenario rerun. Separate Chromium/WebKit route checks cover recording/following, safe discard cancellation, failure/retry and retained drafts. English/Swedish, light/dark and the existing themes, 320–1920px layouts, doubled text, rotation, empty/populated libraries, cached/read-only groups, real two-account sharing and private visit-status boundaries are covered. Browser tests use isolated local accounts and synthetic locations; no production data or email is involved.

Editor checks in both engines cover narrow/landscape/desktop layouts and a simulated reduced visual viewport with an offset. Chromium additionally covers durable photo selection and offline photo recovery. This Windows WebKit runtime failed Blob/File storage in IndexedDB (`UnknownError: Error preparing Blob/File data to be stored in object store`), so WebKit editor checks expand the description instead; this does not establish working WebKit photo persistence. Physical iPhone keyboard, GPS/movement, installed-PWA wake lock, native photo capture and map-app handoff remain unverified. Full 80-character destination names intentionally increase dock height at doubled text while preserving access and measured page clearance.

Before/after screenshots and a review gallery are retained locally under ignored `output/playwright/`. They are actual browser captures of isolated synthetic content, including the solid teal photo fixture; they are not physical-device screenshots or published marketing assets.

Release validation caught alignment differences after styling the page scrollbar. The fixed save dock now follows the measured page width, and Show save bar follows the header’s measured content edge. The release rerun focuses on the affected browser flows. The interrupted full suite also found older category-appearance assertions that still count six preset categories after Route became the seventh.

# CSP startup follow-up 0.2.7, 3 November 2026

After 0.2.6 was published, its live health endpoint reported the reviewed commit and Cloudflare's injected script carried the response CSP nonce. A production browser check also exposed a caught Zod dynamic-code capability probe that emitted a `script-src` violation. Client startup now enables Zod's `jitless` mode before app schemas are constructed, without relaxing CSP or changing server configuration. The production-CSP map browser test now checks initial loading as well as map interactions. An independent review confirmed the bundled initialization order and equivalent validation of six valid/adverse inputs, with no blocked probe in an isolated CSP runtime. It found no remaining actionable issues.

Formatting, static checks, 401 unit/data tests, production build, 218 API authorization/data-integrity checks and 70 route API/migration checks pass. The browser run passed 22 map/promo scenarios; three map scenarios initially exposed a stale `All places` selector from before the current `All` label. After updating that fixture, all three pass along with the startup CSP case. These checks use browser emulation, not a physical iPhone.

# Theme release 0.2.6 validation, 3 November 2026

The four new app themes and the localized promo deck were reviewed before release. The first independent review found low-contrast browser-default placeholder text in several dark palettes; placeholders now use the theme's muted color, and the forty synthetic phone captures were refreshed. Chromium and WebKit checks cover the actual search-placeholder contrast for all four new themes in both modes. A separate pre-existing attribution regression fixture and the UI owner were updated to reflect the compact 24px credits introduced in 0.2.0. The corrected rotation/map case passes in both browser engines. A second independent review found no remaining actionable issues.

Formatting, the static checks, 401 unit/data tests, the production build, 218 API authorization/data-integrity checks, 70 route API/migration checks, and the authentication, usage-statistics and mail-relay runtime checks pass. Forty-seven appearance browser scenarios pass after the contrast fix. Five checked-in promo browser scenarios verify the dark default, localized captures, light/dark control, independent site mode, mobile keyboard scrolling, and the no-JavaScript fallback. Browser and iPhone-sized captures are emulated rather than physical-device checks.

# Promo theme showcase, 3 November 2026 (local, unpublished)

The English/Swedish promo pages display all ten app themes as an overlapping phone deck with localized captions and an independent Light/Dark control. Captures use the actual app with a mocked three-member group and four synthetic places, at the iPhone 17 Pro's 1206×2622 display dimensions. The owner approved the initial working deck and requested both modes. Formatting, the static check, eleven focused branding/publisher/installation tests and the integrated production build pass. Sixty-four Chromium/WebKit layout checks cover both languages, promo and deck color modes at 320, 390, 768 and 1280px, including 60% overlap, image decoding, independent toggles, keyboard scrolling and no page overflow. With JavaScript disabled, the dark deck remains and the inoperative mode control is hidden. The promo dry run lists 53 Places-only files, including forty content-hashed localized theme images. The older numeric 5175 browser cache was preserved; promo review uses localhost:5175. Browser emulation does not establish physical-iPhone appearance. No publication was performed.

# Golden God and Pink Panther themes, 3 November 2026 (local, unpublished)

Golden God and Pink Panther add light/dark palettes to the device-local theme selector, including localized names. Owner feedback strengthened Golden God's gold, added dark-mode metallic highlights and adjusted its background contrast; the owner approved both themes in the shared 5173 preview. Formatting, the static check, seven preference tests and the production build pass. Nineteen focused browser scenarios cover both themes in Chromium and WebKit, including contrast, touch/mouse actions, enlarged phone layouts, persistence, System mode, pre-app restoration and the capitalized English/Swedish theme names. Light/dark sample-place screenshots were visually inspected. These are browser/emulated checks, not physical-device validation. The existing bundle-size advisory remains.

# Burnt Orange theme and theme names, 3 November 2026 (local, unpublished)

Burnt Orange adds light/dark palettes to the device-local theme selector. Owner feedback made the dark palette more orange and softened its borders; the owner approved the revised preview. Theme names now capitalize each word in English and Swedish. Formatting, the static check, seven preference tests and the production build pass. Eleven focused browser scenarios cover the approved palette in Chromium and WebKit, including contrast, phone layouts, touch/mouse actions, persistence, System mode and pre-app restoration. Seven theme scenarios passed again after the naming change, including all localized option labels. Light/dark sample-place screenshots were inspected. These are browser/emulated checks, not physical-device validation. The existing bundle-size advisory remains.

# Blood Red theme, 3 November 2026 (local, unpublished)

Blood Red adds light/dark palettes and English/Swedish labels to the existing device-local theme selector. Formatting, the static check, seven preference tests and the production build pass. Eleven focused browser scenarios pass: light/dark contrast, selection and reload persistence; pre-app restoration; System mode and the Swedish label; Chromium/WebKit iPhone-sized touch and enlarged-text layouts; and touch/mouse action-hierarchy contrast across all themes. The iPhone regression fixture's GPS setting label was updated to match the current interface. The owner approved the shared 5173 preview; light/dark sample-place screenshots were also inspected. These are browser/emulated checks, not physical-device validation. The existing bundle-size advisory remains.

# Follow route release 0.2.5, 3 November 2026

Saved-route following is available in route details and the actions menu. Formatting, TypeScript, architecture/document checks, 400 unit/data tests and the production app/promo build pass. Five new location-lifecycle tests cover coarse/fresh fixes, 15-second expiry, permission errors/retry, missing/throwing APIs, hidden/visible transitions, cleanup, late callbacks and rejected/late wake locks.

All 22 focused browser checks pass in Chromium and WebKit on the shared 5173 preview, covering recording and seven following scenarios: full segmented geometry including intermediate bends and a contrasting outlined purple path; moving-position centring, manual zoom, Re-centre and Show route; stale/denied fixes and retry; list/menu/map entry and focus restoration; English/Swedish phone/desktop controls and resizing across the phone breakpoint; deletion during following; geometry failure/recovery and offline map warnings; a loop crossing the date line; and a route west of the date line with the current position east of it. Leaflet branding is absent while provider attribution remains. A separate visual check used actual OpenStreetMap tiles with simulated route geometry/GPS. The initial pale-path preview was strengthened after owner feedback; replacement screenshots use a distinct filename to avoid showing the older image. These are browser/emulated checks, not physical-phone GPS, screen-wake or background-behavior validation. Two independent review passes found and resolved one camera/path longitude-world mismatch; the second pass found no remaining actionable issues. The regression verifies that the path, endpoints and current position remain visible after the first fix and Show route. README and both localized promo pages describe following and its privacy/offline limits. The owner requested deployment and confirmed no further preview changes. Publication uses the exact validated clean-main commit through the independent Sites and Places-only promo publishers, with authorization, data-integrity and runtime checks repeated by the Sites release gate.

# Route recording 0.2.0, 3 November 2026

Formatting, TypeScript, architecture/document checks and the production app/promo build pass. All 384 unit/data tests pass, including route geometry validation, segmented distance, sampling, visibility/gaps, monotonic timing, cross-tab exclusion, changed-draft rejection, recovery cleanup, partitions, copies, combined capacity, backup v3 and offline snapshot saving/cancellation. The workerd/D1 suites pass 218 existing checks plus 70 route checks covering migration rowids/receipts, geometry limits/auth/origin, route-aware and legacy sync pagination, combined capacity, snapshots/photos, deduplication, replacement/revocation, source/account deletion, lost membership, owner revocation and rate limits.

Eight focused browser scenarios pass on the shared 5173 preview. Four cover Chromium and WebKit, each in English and Swedish: a dedicated modal recording view, inaccessible background controls, stable Stop-button position through accuracy changes and the first fix, one start marker, a growing path and latest-position marker while fullscreen, minimize without stopping, automatic active-recording recovery on reload, preservation of explicitly stopped drafts, route editing and successful save. Two verify anonymous route preview with Naturkartan, fragment-token removal, offline saving and selecting a route start to reveal its path. Two verify map-background preference persistence, independence from the navigation-app choice and fallback after terrain tile failures. GPS and clock inputs are simulated; map tiles are synthetic in these tests. A separate isolated Chromium preview used synthetic positions and actual OpenStreetMap tiles for visual inspection of the path and controls.

Rendered recording foreground/background values follow all six themes in Light and Dark; representative light/dark phone captures were inspected. Existing theme tokens also serve System mode. OpenStreetMap tiles retain their normal imagery.

Both localized social cards were regenerated, visually inspected and their pixel-regression expectation updated for the new copy. The promo dry run passed and lists only Places payloads under /places/.

Physical-phone GPS, installed-PWA foreground/wake-lock behavior and actual movement remain unverified. The build retains its bundle-size advisory.

# Initial GPS permission recovery, 3 November 2026

The owner reported a denied-location review immediately after choosing Allow on an iPhone, reproducible after closing and restarting the app. The acquisition now retains its grant listener through an initial denial, including briefly stale denied permission status, and automatically continues when permission becomes granted. Confirmed denial ends after a one-second grace period without another request; unavailable Permissions APIs permit one bounded retry. Revocation after a fix, cancellation, stale callbacks and the original one-minute limit retain their stop boundaries. Review still requires confirmation before persistence.

The full unit/data suite, formatting, the static check and the production build pass. Fourteen Chromium/WebKit browser scenarios cover initial denial before the grant, stale denied status, unavailable Permissions APIs, review on/off, two consecutive starts in the same browser context, confirmed refusal and a still-pending prompt. The restart scenarios wait for the saved editor to close before reloading. Permission events are simulated; these checks do not establish native iPhone or installed-PWA behavior. Physical-device confirmation remains required. Publication uses the exact validated clean-main commit through the Sites app publisher.

# Repeat group copies and last-card clearance, 3 November 2026

Group copies now retain a stable source-based destination identity and report Already in this group for a repeat. Unchanged legacy copies are recognized without removing existing duplicates. Focused persistence coverage checks concurrent copies, member-independent group identities, separate private partitions, independent source/destination edits, unavailable new source attachments, legacy matching, distinct capture times, cancellation, capacity and deletion markers. Existing source-staleness, photo, personal-status and account-integrity checks remain passing. The review correction preserves source edit timestamps and uses stable IDs for missing copied categories. Two isolated member/device workspaces copy an unseen custom-category place an hour apart, then exercise the browser foundation synchronization flow against a CAS transport fixture: both place and category acknowledgements converge with no pending edits or conflicts. Later copies also preserve renamed categories and category tombstones.

Auto-hidden save controls now reserve bottom space for the measured reveal pill rather than reducing clearance to zero. The last card can scroll entirely above it. Chromium and WebKit phone/desktop flows verify normal and doubled-text clearance, existing reveal/focus behavior, map attribution spacing and rubber-band scroll handling. A Swedish phone-sized view with synthetic records was visually inspected on the shared 5173 preview; the last card's menu remained clear of the pill and opened successfully. Browser emulation does not establish physical-iPhone behavior.

Formatting, TypeScript, architecture/document checks, the production build, 116 focused unit/data tests and five browser scenarios pass. The build retains its existing bundle-size advisory. Publication uses the standard exact-commit publisher.

# Release 0.1.30: ended group access and actionable sync feedback, 3 November 2026

The production warning was traced to a selected archived group while the private sync endpoint returned 200. The owner removed that old local copy and the live app showed Private places with Synced. A verified loss of the selected active group's membership now switches to Private places through the normal cancellation boundary, persists that selection and explains the change. Explicitly reopened recovery copies have an informational local-only status and separate private-sync confirmation. Unknown failures no longer request unspecified help; classified failures include visible causes/next steps and repeated manual failures receive explicit feedback. The malformed local-copy separator and affected form names/autofill are corrected.

All 338 unit/data tests and 218 real workerd/D1 authorization, CAS, retry and recovery checks pass. Eleven Chromium browser scenarios pass, including actual two-member removal, owned empty/populated deletion with workspace removal and reload, external deletion/removal fixtures, HTTP 401/403 photo failures, lost-request retry and English/Swedish manual progress/failure/offline feedback. Four isolated Chromium and four WebKit checks also pass on the shared 5173 preview. Rendered phone feedback was inspected. These are browser-engine checks, not physical-device verification.

HTML now issues fresh CSP script nonces for Cloudflare's injected browser check, keeps arbitrary inline execution blocked and skips HTML ETag reuse with no-store. Binary asset/HEAD/conditional caching behavior and API CSP remain covered by unit checks. Cloudflare's live nonce propagation and disappearance of the reported console error must be checked after publication; local checks do not establish them. The owner requested release publication with all local changes. Publication uses the exact validated clean-main commit and the independent Sites app publisher. The owner performed the old local-copy cleanup themselves.

# Members heading focus, 3 November 2026 (0.1.29)

The Members heading keeps its programmatic focus when opening participants, but no longer draws a focus rectangle. The CSS rule targets only that heading; interactive controls retain their focus indicators.

Formatting, the full static check and production build pass. The existing real two-member family browser scenario passes, including participant navigation, sharing, offline writes, member removal and private/group isolation. Isolated Chromium and WebKit checks on the shared 5173 preview confirm the heading remains focused with no outline and keyboard-focused buttons retain their outline. The participant screenshot was visually inspected. These checks use browser engines; physical-iPhone appearance remains unverified. Publication uses the Sites app publisher and the exact validated clean-main commit.

# Save-bar bottom bounce, 3 November 2026 (0.1.28)

The user reported the auto-hidden save bar reappearing and bouncing the list near its end on an iPhone 17 Pro Max. Scroll tracking now clamps both edges to the document's scroll range and rebases when that range changes. Returning from elastic overscroll and document-end clamping no longer count as upward browsing. The existing upward-scroll and explicit pill restoration remain available.

An isolated shared-preview check reproduced restoration with unbounded direction handling and kept the bar hidden after the fix through repeated simulated bottom bounces in Chromium and WebKit. The rendered final card and floating pill were visually inspected on the shared 5173 preview using isolated guest data. All four focused Chromium/WebKit phone/desktop browser scenarios pass, covering repeated bottom bounce, real upward restoration, pill activation, blocked hiding, map gestures and the final card at enlarged text. Formatting, the static check, all 337 unit/data tests and the production build pass. Browser checks simulate elastic scroll coordinates; they do not establish physical-iPhone or installed-PWA behavior. Physical-iPhone confirmation remains open. The owner requested production publication to test on the affected iPhone; the exact validated clean-main commit is published through the Sites app publisher.

# Release 0.1.27, 3 November 2026

This release includes all pending group confirmation, local-copy cleanup, member panel and compact phone library/count changes recorded below. The owner requested immediate publication of all local changes. The release supersedes the local/unpublished status of its included historical entries.

Formatting, TypeScript, architecture/document checks, all 337 unit/data tests, the production build, 218 isolated workerd/D1 authorization and integrity checks, and both authentication/statistics runtime suites pass. All ten focused browser scenarios pass, covering library layouts, Chromium/WebKit touch switching, real group sharing, offline saves, member removal and private/group isolation. The family sharing fixture was updated for the current help text, selector counts and scoped Settings heading. The Places-only promo dry run contains thirteen files. The shared 5173 preview remains available and its browser data was preserved. Physical-device and installed-PWA upgrade behavior remain unverified. Both publishers require the exact validated clean-main commit.

# Open shared places, 3 November 2026 (0.1.26)

Reproduced the button leaving Settings open when its group was already selected: the workspace switch correctly skips a redundant transition, which previously also skipped closing Settings. The action now explicitly closes Settings after selecting the group, without changing workspace-transition or persistence behavior.

Formatting, the full static check and all 335 unit/data tests pass. Eight focused Chromium interactions pass on the shared 5173 preview using isolated cached groups and unavailable API responses: current-group opening, switching groups and reopening at 390px/1280px in English, plus current/other-group opening in Swedish at 390px. The rendered result was visually inspected. This is browser emulation; physical-iPhone behavior remains unverified. The publication workflow also requires a production build and isolated authorization/integrity and authentication checks before deployment.

# Login and logout recovery, 3 November 2026 (0.1.25)

Production iPhone requests around 01:22 CET showed `POST /api/account/sign-out` rejected with 403 and `Origin: null`. The app's `no-referrer` response policy caused WebKit to null the Origin on the same-origin-mode POST. Responses now use `same-origin`; strict server origin validation remains intact. Failed pending logout no longer hides public sign-in providers, and new sign-in attempts finish pending logout before creating provider proofs. Settings includes a direct retry after account-discovery failure.

All 335 unit tests, 218 real workerd/D1 API checks, the authentication runtime suite, formatting, TypeScript, architecture/document checks and the production build pass. Five focused browser scenarios pass: actual Chromium/WebKit logout and reauthentication, failed pending logout recovery, failed discovery retry and the existing late-response sign-out regression. The WebKit scenario reproduces the old policy's null Origin/403 before verifying the corrected flow. Browser engines do not prove installed physical-iPhone behavior. The shared 5173 preview served successfully; opening it through the local browser tool was unavailable because Work settings disable local browser access. No device storage reset is required.

# Account sync status pill, 3 November 2026 (local, unpublished)

Account & sync now shows a non-interactive status pill beside the explanation on desktop and below it at 700px and narrower. Header and Settings share SyncStatusIcon and warning classification, retaining existing wording, decorative icons and syncing animation. Long statuses can wrap. Existing sync actions and success toasts are unchanged.

Formatting, TypeScript, architecture/document checks and the production build pass. Four Chromium scenarios (English/Swedish name and sync flows) and two WebKit sync scenarios pass. Sync checks cover desktop/phone placement, synced/syncing/warning/offline icon parity with the header, grouped actions, persistent status and three-second toast dismissal. The shared 5173 preview was inspected at desktop and phone sizes with isolated fixtures. Browser emulation does not establish physical-phone appearance. No publication is included.

# Account sync status placement, 3 November 2026 (local, unpublished)

The persistent sync status now sits directly below the automatic-sync explanation and above the action buttons, with a small shared gap. Deliberate-sync success still uses the three-second toast. Formatting, TypeScript, architecture/document checks, the production build and both English/Swedish manual-sync browser scenarios pass. The shared 5173 phone preview was inspected. No publication is included.

# Account layout feedback reversion, 3 November 2026 (local, unpublished)

Restored the original account-card padding, cloud icon and separate name/status lines. Sync now and Sign out are again grouped full-size outlined buttons, with no sign-out divider or reduced-weight utility treatment. All sync states and the sign-out explanation are visible again. The short automatic-sync paragraph, name-field clear/placeholder behavior, primary Save/Saving… action, inline errors and three-second success toasts are retained. Other responsive Settings actions retain their approved desktop/phone sizing.

Formatting, TypeScript, architecture/document checks and the production build pass. All four focused English/Swedish profile-name and manual-sync browser scenarios pass, including restored grouped-button styling, always-visible status, failure/offline states and toast timing. The shared 5173 preview was inspected in an isolated phone-sized fixture profile. Physical-phone validation and human feedback remain open. No publication is included.

# Responsive standalone Settings actions, 3 November 2026 (local, unpublished)

Family sharing now starts with the short sharing/private-places explanation in English and Swedish. The per-group members/places explanation appears when managing a group. Standalone actions in Settings stacks/forms, disclosures, installation guidance and the name-save row are content-width and left-aligned above 700px; phones retain the full available width and existing minimum action heights. Paired controls and selection lists keep their layouts.

Formatting, TypeScript, architecture/document checks and the production build pass. Four new Chromium/WebKit scenarios cover 390px Swedish and 1280px English layouts, left alignment, desktop content width, phone full width, at least 48px heights, the family-to-sign-in transition, Google/email actions, update checking and offline storage. Both existing English/Swedish profile scenarios also pass. The shared 5173 preview was inspected with isolated guest fixtures at desktop and phone widths; screenshots show the real rendered dialog. Physical-device checks and human feedback remain open. No publication is included.

# Compact account settings, 3 November 2026 (local, unpublished)

Account & sync now uses a compact identity row, a shorter name hint, primary Save/Saving… labels and a smaller manual-sync action. Clearing the name with the existing inline × changes only the draft; Save restores the first available sign-in-method label. That label appears as the empty input's placeholder. No separate Reset action is present. Name and deliberate-sync successes use the existing dialog-aware toast component for three seconds; routine synced status is hidden and pending/offline/failure feedback remains inline. Save errors remain visible until a successful retry. Sign out is separated by a divider and has utility styling. Only Make owner from the third icon group was added, using KeyRound.

Formatting, TypeScript, architecture/document checks and the production build pass. Nine focused browser scenarios pass: profile-name and manual-sync flows in English/Swedish on Chromium and WebKit, plus the Chromium sign-out/late-response regression. These verify length limits including emoji, busy labels, failed save/refresh/clear recovery, placeholder/default-name restoration, three-second toast dismissal, synchronization failures/offline and unchanged header dimensions. The shared 5173 preview was inspected in an isolated 390×844 profile using fixture account/API responses, with both normal and cleared-name screenshots. Physical-device validation and human feedback remain open. No publication is included.

# Second-group button icons, 2 November 2026 (local, unpublished)

Sync, sign-out, photo location, update checking, both update actions and Show save bar now have their approved leading icons. Use this position uses LocateFixed to match the existing current-location crosshair. Actions, pending labels and button hierarchy are unchanged. Third-group suggestions remain unimplemented.

Formatting, TypeScript, architecture/document checks and the production build pass. Twelve focused browser scenarios pass, covering English/Swedish profile and manual synchronization flows, GPS confirmation/retry, sign-out races, Chromium/WebKit phone/desktop save-bar restoration and phone update-dialog behavior in both engines. The Swedish mobile account screenshot was inspected. The shared 5173 preview remains available for human review. Browser emulation does not establish physical-phone appearance. No publication is included.

# Approved button icons and name-field controls, 2 November 2026 (local, unpublished)

The approved first-group icon additions are implemented, including Save name. The name field has a right-aligned accessible 48px clear control, restores input focus after clearing and keeps clearing local until Save. The input caps inserted values at 60 Unicode code points without splitting emoji; server name validation remains unchanged. Only the character-limit sentence was removed from the English/Swedish hint.

Formatting, TypeScript, architecture/document checks and the production build pass. Twelve focused Chromium scenarios pass: English/Swedish profile saving, refresh retry and clearing, keyboard/input length limits, draft/email recovery, six guest-transfer cases, shared-copy idempotency and import cancellation after access loss. The final profile scenarios also pass after adding the keyboard limit check. The full real two-account family scenario cannot reach its UI on the current interactive 5174 server because that server does not enable native test authentication; its configuration was preserved. Swedish and English mobile screenshots were inspected, and the shared 5173 preview remains available for review. These are emulated checks; physical-phone appearance and user feedback remain unverified. No publication is included. The second-group icons are proposals only.

# Join-group dropdown shortcut, 2 November 2026 (local, unpublished)

The shared top selector and bottom save destination now offer Join group with code… / Gå med i grupp med kod… below Create new group. Signed-in users also see the picker before joining their first group. The shortcut opens Family sharing, expands the existing join area and reveals its focused code input without changing the current library. Guests retain the existing sign-in requirement.

Formatting, TypeScript, architecture/document checks and the production build pass. All four focused family/dropdown browser scenarios pass: Chromium and WebKit cover placement, keyboard navigation and input focus from both entry points; the real local D1 two-account flow covers first-group entry, invalid-code feedback, pending approval and owner approval alongside existing sharing/offline/private-place checks. Guest sign-in is covered separately. Synthetic mobile screenshots were inspected; the shared 5173 preview is available for feedback. The original interactive API was restored after isolated testing. Physical-phone validation and user feedback remain open. No publication is included.

# Follow-up audit and lossless PNG compression, 2 November 2026

Regression fixtures reproduced a reimported guest place being removed by an old transfer receipt, a revoked session receiving a group roster, and a provider link minting a fresh session after the original was revoked. Other checks cover untouched editor saves during a concurrent edit, attachment request throttling, isolated versus consecutive server failures, and one base64 decode per imported attachment.

All 64 launch PNGs and both 1200×630 social cards were decoded independently before and after compression. Names, dimensions and RGBA pixels matched. The launch set changed from 2,430,234 to 1,584,458 bytes. The two social cards changed from 298,213 to 200,717 bytes. Their original decoded pixel manifests are checked by the branding tests.

# Focused offline and update checks, 2 November 2026

Two isolated Chromium profiles signed into the same fixture account edited one place offline. Both reconnect orders exposed both edits for conflict resolution. After selecting Keep both places, both profiles and the real local D1 backend retained both values through reload. A separate workerd fixture paused a sync request at its first body read, after authorization. Signing out or removing the writer from the group before resuming returned 401 or 403, respectively, and created neither a record nor a mutation receipt.

An iPhone-sized WebKit browser upgraded an unsaved editor from an archived 0.1.13 build to 0.1.22. A real waiting worker could activate without the old page reloading. Delaying the waiting callback reproduced the race on 0.1.22. A manual reopen preserved the draft. After the native controller-change fix, the same delayed-notification check automatically reloaded, restored the draft and saved its coordinates. A separate browser regression covers an unavailable map chunk with service workers blocked. These checks used browser profiles and local builds. Physical devices, iOS Home Screen suspension, and a physical two-device transfer were not exercised.

# 0.1.22 — Reliability audit and account display names, 2 November 2026

The release ledger enumerates 300 distinct correctness and performance fixes. It separates offline records and sync, app behavior, interface, browser infrastructure, photos and GPS, Worker authorization, and publication tooling. The optional account display name is separate from the fix count. Independent reviewers checked the implementation groups, and authors corrected their findings before re-review.

Node 24 checks include interrupted IndexedDB transactions, stale account and group operations, oversized photos and backups, GPS callback ordering, invitation replacement, session revocation, and concurrent writes at the 200,000-record history ceiling. The display-name fixtures exercise authorization, Unicode validation, duplicate names, save and clear, group and request labels, and the legacy fallback. Phone-width English and Swedish profile settings were inspected with synthetic accounts. Production verification uses public read-only endpoints. Physical phones, real GPS and delivery to a real mailbox were outside this run.

A local Node build generated branding assets in 5.94 seconds on a cold run and 0.11 seconds using the verified launch-image cache. In a separate fixture a damaged launch image was regenerated byte-for-byte. These measurements cover the branding stage only.

# 0.1.19 — Sync status and offline conflict recovery, 2 November 2026

Node 24.22.2 validation passed the repository checks, production build, 222 unit tests, 173 isolated workerd/D1 authorization and data-integrity checks, and the authentication and statistics fixtures. All 90 browser scenarios in the changed manual-sync, recovery, places and audit-regression suites passed, including offline conflicts after reload and keyboard access to conflict choices. Physical devices and installed-PWA upgrades were not tested.

# 0.1.18 — Application orchestration and source style, 2 November 2026

Release scope includes the application orchestration refactor and source-formatting policy recorded below. Node 24.22.2 release validation passes formatting, TypeScript, architecture/documentation checks, all 222 unit/data/style tests, the production build, 173 isolated workerd/D1 authorization/CAS/recovery checks, authentication/statistics fixtures and both focused browser account/workspace A → B → A regressions. The previous complete 279-flow browser run is recorded below; it was not repeated for this release. The Places-only promo dry run contains thirteen files and regenerates both localized code-statistics pages from the release source. Both publishers use the exact validated clean-main commit. The existing bundle-size advisory remains; physical-device and installed-PWA upgrade checks remain unperformed.

# Source formatting policy — 2 November 2026 (unpublished)

Pinned Oxfmt, ESLint/Babel/Stylistic, PHP Prettier and SQLite formatting now share `npm run format` / `npm run format:check`. The full check and both publication paths enforce style; AGENTS.md and the architecture owner document the commands, conventions and exclusions. Current source, scripts, tests and migrations were formatted while preserving the pre-existing application refactor work.

Node 24.22.2 validation passes the formatting/type/architecture/documentation check, all 222 unit/data/style tests, the integrated production build, 173 isolated workerd/D1 authorization/CAS/recovery checks, authentication and statistics fixtures, PHP syntax validation and the Places-only promo dry run. Style regressions cover violation rejection, fixing with equivalent compiled fixture behavior, TSX/class parsing, excluded generated/private paths and rejection of inline-disable bypasses. Formatting followed by check passes without another edit. The existing main-chunk size advisory remains. No UI behavior change, browser/device validation, commit or publication is included.

# Application orchestration refactor — 2 November 2026 (unpublished)

Application composition now has explicit session, workspace, synchronization, editing/GPS, backup/reconciliation, sharing/copying and browsing owners. JSON transport and schema-derived account contracts are independent of synchronization. Operation generations reject stale account/workspace responses and writes, including A → B → A transitions, selected-group access loss, destination membership changes and controller disposal. Existing foundation transaction/sync contracts, eager core features, optional chunks, server endpoints and persisted formats remain unchanged.

Node 24.22.2 validation passes formatting, TypeScript/import-boundary/documentation checks, all 218 unit/data tests, the production build, 173 isolated workerd/D1 authorization/CAS/recovery checks, authentication fixtures and statistics fixtures. The final complete browser run passes all 279 Chromium/WebKit flows with two workers and no retries. New coverage exercises transaction rollback and late sync rejection after generation changes; browser scenarios cover delayed backup reads across account/workspace A → B → A and GPS completion after switching away and back. The join-request polling fixture now waits for startup's existing Synced indicator before installing/advancing its clock, retaining its original five-second polling assertion. Broad verification identified and corrected preservation of Account settings after sign-out and clearing an import's busy state after access cancellation.

Settings and Add place were visually inspected on the existing shared 5173 preview using a separate synthetic browser session. Browser testing used isolated profiles and a temporary test-only 5174 API/database; interactive data was preserved and the original interactive API was restored afterward. Both the restored API health endpoint and shared preview identity endpoint return 200. The existing main-chunk size advisory remains. Physical-device and installed-PWA upgrade behavior are unverified. No publication is included.

# 0.1.17 — Refactor and recovery fixes, 2 November 2026

Release scope is the retained refactor and recovery work described below. Node 24.22.2 release validation passes formatting, TypeScript, architecture-boundary and documentation checks, all 213 unit/data tests, the production build, 173 isolated workerd/D1 authorization/CAS/recovery checks, authentication/statistics fixtures, and all 40 focused browser regressions. The Places-only promo dry run contains thirteen files. The standard publishers validate and publish the exact clean-main commit independently to Sites and the isolated one.com Places directory. No dependency or database migration changed. The existing main-chunk size advisory remains; physical-device and installed-PWA update checks remain unperformed.

# Refactor audit — 2 November 2026 (pre-release)

The retained refactor gives the category form ownership of its transient edits, separates preference parsing from appearance effects, and separates in-memory record transitions from IndexedDB transaction ownership. Workspace transaction options now name their cancellation, draft, import-reservation and personal-status behavior. Shared capacities, UTF-8 SHA-256/hex helpers, origin checks and bounded HTTP body parsing replace duplicate implementations. Account/provider code is strict TypeScript; unknown providers are rejected before property lookup. An import-boundary check uses the existing production parser and adds no dependency. Settings, group management and both editors are eager imports; the existing optional map and photo-GPS chunks remain unchanged.

Confirmed recovery fixes retain a live queued sync request when another view/request is cancelled, stop an in-progress photo import after known group access ends, and abort/drain failed IndexedDB transactions without losing the original error or existing records/drafts/photos. An empty optional group header resolves to private storage. Visit counts use the existing covering index without a migration. Short-phone details now satisfy the existing 375px map-preview assertion while retaining interactive target sizes. Appearance and ordinary editor behavior remain covered.

Validation uses actual Node 24.22.2: formatting, TypeScript/import-boundary/document checks, all 213 unit/data tests, the production build, 173 isolated workerd/D1 authorization/CAS/recovery checks, and real authentication/statistics fixtures pass. The final complete browser run passes all 276 flows with two workers and no retries. A multi-skin WebKit flow now has a 60-second total budget for its twelve palettes and seven screenshots; individual assertion timeouts are unchanged. Map-heading bounds are measured in one browser layout rather than across frames; the unchanged spacing assertion also passes five repeats per engine. No test assertion was removed or relaxed. Six isolated boundary fixtures verify direct, re-export, dynamic and React import rejection, and shared/type-only import acceptance.

Production interaction comparison against starting commit `801b11f1aa3ec72d057a6a885e870744570c8418`: Chrome at 390×844 with 4× CPU throttling, seven Settings/search samples and nine category-input samples per variant. The table reports median renderer TaskDuration CPU in milliseconds, not elapsed response time or physical-phone performance. Each fixture’s final category name was submitted and its saved value verified. Fixtures used isolated browser contexts and preserved the review tab's data.

| Places | Settings before → after | Search before → after | Category typing before → after |
| ------ | ----------------------- | --------------------- | ------------------------------ |
| 25     | 144.3 → 147.3           | 39.7 → 43.8           | 57.2 → 41.2                    |
| 100    | 239.1 → 247.2           | 52.5 → 52.8           | 74.8 → 38.8                    |
| 500    | 761.0 → 706.9           | 128.3 → 142.1         | 195.3 → 39.6                   |

Earlier alternating-order runs also reduce category-input CPU, while Settings/search vary; these observations support the local form-state change, not a general app speedup. Startup script plus module-preload bytes move from 542,465 to 543,681, or 163,286 to 163,769 bytes with the same gzip method (+483 compressed bytes, approximately 0.3%). The existing 500 kB main-chunk advisory remains; core feature deferral is not used to hide it.

Separate synthetic stress evidence: with 100,000 visit records plus one category, median in-memory capacity validation falls from 10.35 to 6.52 ms and single-record replacement from 9.46 to 3.33 ms. Fifteen samples each perform twenty operations; structured cloning is excluded and complete resulting workspaces are equal. This demonstrates reduced helper work/temporary arrays at capacity, not a typical library or complete IndexedDB save cost. No formal maintainability score or whole-app heap reduction was measured.

Database normalization and intentional aggregate/receipt duplication are documented in Data. No dependency, database version, persisted record format or migration changed. The shared 5173 preview and its API were restored after the browser suite; a fresh live Settings/Family sharing interaction retains the first selection without a loading dialog. Existing browser data remains intact. Physical phones, native GPS/camera/share flows and installed-PWA upgrades were not physically tested. The owner subsequently requested deployment of all changes and a new version; release validation is recorded above.

# 0.1.16 — Theme-colored photo fullscreen controls, 2 November 2026

Photo fullscreen enter/exit controls now use the selected theme's surface, text, border, elevation, hover and focus tokens instead of fixed navy/white colors. Type/documentation checks, a production build and both existing fullscreen browser flows (390px and 1440px) pass. The shared 5173 preview confirms surface/text/border colors match all six skins in light and dark modes; light metallic and dark forest phone-sized screenshots with a synthetic photo fixture were captured and visually reviewed. Browser emulation does not verify a physical phone. Exact clean-main release validation/publication uses the standard publisher.

# 0.1.15 — Descriptions and personal visit status, 2 November 2026

Optional descriptions follow places through shared links, group copies, drafts, account sync and backups. Personal status uses private visit records even for group places; current-position saves atomically mark only the saving person as visited. Status filtering shares the existing search row and applies to both List and Map. Following owner screenshot feedback, the detail label and selector sit on one row at 16px without a visible helper line; the personal-status explanation remains accessible to screen readers and on hover.

Type/documentation checks, all 187 unit/data tests, the production build and 172 real workerd/D1 authorization/CAS/recovery checks pass. Ten focused Chromium flows cover GPS saving/discard, manual coordinates, group-switch cancellation, live maps, description draft recovery, received shares, combined list/map filters and two real signed-in members retaining different statuses for the same group place after synchronization/reload. The two 390px/1280px layout flows pass again after the final font change, asserting both controls are 16px, vertically centered on one row, and do not enlarge the status block or search row. Swedish phone-sized screenshots with synthetic places were visually reviewed from the shared 5173 preview and shown to the owner. This is browser emulation, not physical-phone/GPS or installed-PWA upgrade verification. Checks ran with the environment's Node 26.13.0; the declared project toolchain remains Node 24. The existing bundle-size advisory remains. Migration 0009 was applied to the local development database. The owner approved publication for later phone testing; the standard publisher validates and deploys the exact clean-main source and applies the additive hosted migration before the Worker. A full browser-suite sweep was not performed.

# 0.1.14 — Group-to-group sharing and fullscreen photos, 2 November 2026

Share offers Share with a group and the separate Share link action. The destination picker lists other active groups, including a single available destination. Group copies preserve the original and carry category/photo data into an independent destination record. Existing place-menu copy shortcuts use the same picker and operation. Account/library changes and lost known membership cancel uncommitted copies; server authorization still gates synchronization.

Type/document checks, production build, 32 focused family/photo/transaction tests and 158 real workerd/D1 authorization/integrity checks pass. The focused Chromium browser flow verifies private copying, group-to-group copying, destination isolation, cancellation, duplicate-click protection, self-group exclusion and separate link sharing. Swedish mobile sheets with two destinations were captured and visually inspected on the shared 5173 preview; a 320px layout with doubled text has no horizontal overflow. These use synthetic places/groups and browser emulation; physical-device and native share-sheet behavior remain unverified. The owner approved the screenshots and requested concise interface text; the picker explanation was shortened in both languages, followed by type/document checks. The owner requested publication of all pending changes together, including fullscreen photos. Exact clean-main release validation and publication are recorded by the standard publisher. The existing bundle-size advisory remains.

# 0.1.13 — Automatic private transfers and category names, 2 November 2026

Sign-in automatically merges guest places into Private places, independent of the selected family group. Account-bound receipts prevent duplicate/cross-account imports; guest originals and matching drafts clear only after cloud acknowledgement. Failures retain recovery copies and offer Retry / Skip for now with a persistent session reminder. Category names support separate English/Swedish text, a flag/dropdown beside Name/Namn and fallback to the single supplied name. Nested translation comparisons preserve changes and conflicts through sync and backups. Swedish promo screenshots/social cards now use localized demo names.

Type/document checks, 177 unit/data tests, 158 workerd/D1 authorization/integrity checks and the authentication fixture pass. Twenty-two focused Chromium browser cases cover translations/fallback, normal/short phone and desktop layouts in both themes, read-only category controls, automatic transfers, retry after reload, Skip for now, wrong-account responses, family isolation, manual sync and library races. An earlier integrated 267-flow sweep found four sync-status regressions; all four pass after fixing transfer completion lifecycle and leaving ordinary sync status reporting intact. The shared 5173 preview was visually reviewed using synthetic account/place fixtures, including success/failure transfer states and the category language selector. Physical-device behavior and installed-PWA upgrades remain unverified. The existing bundle-size advisory remains. Clean-source publication validation is recorded by the publisher.

# Promo feature refresh — 2 November 2026 (published)

The English/Swedish promo now describes List/Map browsing, clustered category-coloured pins, fullscreen maps, place previews, manual coordinates, navigation and current group creation. Offline and privacy copy explains online-only map backgrounds and tile-provider requests. Four localized Chromium captures use synthetic places, with desktop map attribution visible; regenerated social cards were visually inspected.

Type/document checks, the integrated production build, six promo-installation/branding/publisher tests and the promo dry run pass. The manifest contains thirteen Places-only files. Chromium checks cover both languages at 390px and 1440px in both themes, image decoding, app URLs, anchor targets, language switching and both statistics pages. Full-page captures were visually inspected. Owner feedback identified stale installation guidance: both languages now use the app's four Safari steps, including the address-bar menu, conditional View More and Open as Web App, plus current Android Chrome guidance. A parity test protects these strings against future drift; the revised installation layouts were visually inspected. These are browser/emulation checks, not physical-device validation. The existing build chunk-size advisory remains. Published and verified through the scoped promo publisher from clean main commit eb8b2abe98ec. The Mushrooms example uses the owner-supplied photograph and synthetic woodland positions outside Stockholm. Places payload verification passed; backup journal: 2026-11-02T07-29-22Z.

# Fullscreen photo verification — included in 0.1.14

Photos in details and editors have an upper-right fullscreen icon and a matching upper-right collapse control in the viewport-filling viewer. The whole photo remains contained. Escape, native modal isolation, focus return and scroll restoration preserve the underlying view. English and Swedish accessible labels are included. The shared 5173 preview was opened and visually inspected with a synthetic photo. The owner requested inclusion of all pending changes in 0.1.14.

Type/document checks, the production build, 11 photo unit tests and both 390px/1440px Chromium browser flows pass. Browser coverage includes editor values, details, offline viewing, 48px controls, viewport sizing and nested fullscreen map/details/photo Escape order. WebKit attempts with the existing JPEG fixture and a generated PNG failed during photo import before the viewer could open; WebKit viewer validation remains incomplete. The existing build chunk-size advisory remains. Photos, coordinates and devices are synthetic/emulated; physical-device behavior is unverified. Included in the combined 0.1.14 publication.

# 0.1.12 — App-wide join requests, 1 November 2026

Owners receive live join-request prompts across the app, showing the requester and group with Approve/Decline. Owner feedback removed the extra approval explanation and Later button; closing with × leaves a session reminder. Approve uses a checkmark and Decline uses UserRoundX. The owner approved the final screenshot and requested commit/publication. English/Swedish previews were visually inspected on the shared 5173 preview. Automated browser fixtures use synthetic identities, not real invitations.

Type/document checks, 162 unit/data tests, production build, 154 real workerd/D1 authorization/integrity checks and four targeted Chromium flows pass. Coverage includes real two-member approval outside Settings, private/group separation, shared photos, offline saving, deferred reopening, failures/retries, declining, expired requests, cached-only requests and account/owner boundaries. An initial development-preview React key collision was fixed; the full sharing fixture was corrected to wait for owner polling without introducing a synthetic owner clock into its GPS/offline flow. The interactive 5174 API was temporarily replaced with test authentication and restored afterward. The existing build chunk-size advisory remains. Physical-device and closed-app Web Push behavior are not established; this change implements foreground in-app notifications. Publication uses the exact validated clean-main Sites commit; the independent one.com promo is unchanged.

# 0.1.11 — Safari share-sheet instructions, 1 November 2026

The owner’s iPhone screenshots establish the three-line Safari menu beside the address bar → Share → View More → Add to Home Screen route. Settings and first use now show a separate, conditional View More step with a down-chevron icon, then scrolling to Add to Home Screen and the final Add confirmation. Direct toolbar Share remains an alternative when visible; iPad keeps its toolbar Share route. Swedish uses Apple’s documented Visa mer, Lägg till på hemskärmen, Öppna som webbapp and Lägg till labels (source in the UI owner).

Type/document checks, 162 unit/data tests, production build and 37 targeted installation/first-use browser checks pass, including narrow/doubled-text English/Swedish layouts. English and Swedish iPhone-size previews were visually reviewed on the reused 5173 preview. Browser identities and native offers are simulated; the supplied physical-iPhone screenshots establish the menu flow, not a completed installation test. The existing build chunk-size advisory remains. The owner approved publishing this change without another review. Publication uses the exact clean-main Sites commit; the independent one.com promo is unchanged.

# 0.1.8 — Create-group shortcut, 1 November 2026

The library/group dropdown now ends with Create new group… / Skapa ny grupp… and a plus icon. It closes the menu and opens the existing Family sharing creation area with Group name focused, preserving the selected library until the user chooses another one. Creating a group refreshes group metadata, clears the submitted name and selects the new group within Settings. The same menu serves the save-destination picker, including existing keyboard navigation.

Type/document checks, production build and both targeted Chromium group flows pass. The real two-member flow now creates its second group through the new menu action, verifies the final row and focused empty name field, and continues through group isolation, photos and offline sharing. The copy-destination flow also passes. The creation view was visually inspected. The shared 5173 review preview and its interactive API are retained. Browser checks do not establish physical-device behavior. The existing chunk-size advisory remains. This is a follow-up to already-published 0.1.7; publication uses a separate exact clean-main commit and leaves the one.com promo unchanged.

# 0.1.7 — Language flags, sync feedback and group renaming, 1 November 2026

English/Svenska use local UK/Swedish SVG flags in first-use selection and Settings → Appearance and language → Language. Settings retains language names in platform pickers and includes flags in customizable pickers. Both flags enter the service-worker precache.

Account settings now show a live sync status beside Sync now, with immediate progress and a disabled button during synchronization. English/Swedish checks cover success, request failure and offline feedback. Group owners have an inline Rename group form with prefilled names, Save/Cancel, completion feedback and draft retention on failure. The server validates trimmed 1–80-character names and enforces ownership/membership again in the SQL update; no schema migration is needed.

Type/document checks, 136 unit/data tests, 148 workerd/D1 API checks, the production build and 26 targeted Chromium browser flows pass. API coverage includes blank/oversized names, members/nonmembers/former owners, trimmed Unicode names and preservation of group identity, ownership, membership and other groups. The real two-member browser flow includes cancel, failure/retry and successful rename alongside existing offline/photo sharing. A flag-image assertion was corrected to await image loading. The first real-account browser attempt hit the interactive API without native test auth; it passed after temporarily releasing 5174 to the configured browser-test API, then restoring the interactive API. Swedish Settings, flag options, sync progress and renamed-group captures were visually inspected. The shared 5173 preview was reused; these are browser/emulation checks, not physical-device verification. Following owner feedback, the Settings language options now have a measured 4px gap, visually checked with simultaneous selection/hover backgrounds. The existing build chunk-size advisory remains. The owner requested deployment; the independent one.com promo payload is unchanged.

# 0.1.6 — Compact first-use language selector, 1 November 2026

Get started has a compact globe/native English/Svenska dropdown. Switching updates the whole app and document language, persists the preference and preserves expanded installation help without completing onboarding. Browser Swedish matching is case-insensitive and tolerates missing language; explicit links and saved preferences retain priority. The header wraps at narrow widths and doubled text.

Installation guidance was checked against official Apple, Google and Microsoft documentation linked in the UI owner. iPhone/iPad Safari, Chrome on iOS/Android/desktop, Edge desktop and Safari Mac have distinct routes; unidentified/other browsers get explicitly labelled alternative-browser guidance. Google's localized documentation has an AI-translation caveat, so localized source wording is evidence, not physical validation of native menu labels.

Type/documentation checks, 136 unit/data tests, production build and all 53 targeted Chromium onboarding/installation/language scenarios pass. Coverage includes language priority/persistence, expanded-help retention, 320px/390px headers with doubled text, browser identities and native-offer acceptance/dismissal/failure. The build retains its existing chunk-size advisory. Swedish phone and 320px doubled-text screenshots were visually inspected. The shared 5173 preview was reused and opened. The owner approved the compact language dropdown in the phone screenshot on 1 November 2026. Browser identities and installation events are emulated; physical OS menus/installation remain unverified. The owner requested committing and publishing these reviewed changes through the exact clean-main Sites publisher. The independent one.com promo payload is unchanged.

# 0.1.5 — Installation guidance, category appearance and usage statistics, 1 November 2026

This release includes all pending changes: shared button hierarchy, guided installation in Settings and mobile first use, the expanded category catalog with explicit no-icon selection and adaptive scrolling, and public English/Swedish usage statistics. Activity reporting has a persistent Privacy switch; aggregate endpoints use additive migration 0007. Sites publishes before the independent thirteen-file Places-only promo payload.

Release validation passes: TypeScript/documentation checks, 136 unit/data tests, production build, 139 real workerd/D1 authorization/integrity checks, the authentication fixture, the statistics runtime fixture, and the thirteen-file promo dry run. All 232 Chromium/WebKit browser scenarios pass across the integrated run (231 passed, one WebKit desktop timeout) and the successful isolated recheck of that scenario. The build retains its existing large-chunk advisory. Formatting was checked for all changed/new supported files. The clean-main publisher repeats its compiler, unit/data, build, API and authentication checks before packaging the exact source revision.

The owner requested publication of all uncommitted changes after the shared preview and prior feedback. The 5173 app preview remains available. Synthetic phone category-picker and first-use screenshots were visually inspected. Browser identities, installation offers, GPS, photos and tiles are simulated; physical-device installation, keyboard, camera, gestures and installed-PWA behavior remain unverified. This release supersedes the local/unpublished status of its included historical entries below.

# First-use home screen guidance — 1 November 2026 (local, unpublished)

Get started now presents circled Install Places and Choose how to continue sections on phone/iPad and Android browser first use. How to install is the filled primary action; both account actions are outlined. The account explanation is shortened, and the offline paragraph and “or” separator are removed. Installed/desktop launches retain that same short explanation and both buttons without a card, section heading or step numbers. Device/browser-specific help, single-use native installation offers, keyboard expansion and account-choice persistence remain intact. English and Swedish are included.

Type/document checks, all 136 unit/data tests, the production build and 48 targeted installation/onboarding/settings browser scenarios pass. Coverage includes visible explanation after native installation completion, absence of old copy, keyboard expansion, all installed display modes, Safari/Chrome identities, 320px English/Swedish and doubled-text iPad layouts. Updated collapsed, expanded and installed phone screenshots were captured; collapsed and installed screenshots were visually inspected. The shared 5173 preview is running; owner feedback on this refinement is pending. Browser identities and native offers are simulated; physical installation remains unverified. No publication occurred; unrelated pending work is preserved.

# Guided app installation — 1 November 2026 (local, unpublished)

Settings captures native install offers before opening, offers a deliberate Install Places action, handles acceptance/dismissal/rejection without reusing an offer, and hides installation in standalone/fullscreen/Apple app mode or after appinstalled. Device-specific help includes separate Safari and Chrome iPhone/iPad guides, desktop-mode iPad detection, and a clearly labelled Safari route for other/embedded Apple browsers. Chrome's Share/address-bar instructions follow Google's current iPhone/iPad help; native install availability uses the browser event rather than user-agent guesses. English and Swedish copy is included. The shared 5173 preview is open at Settings → Install Places for owner review; owner feedback about Chrome led to browser-specific guidance.

Type/document checks, 136 unit/data tests, the production build, changed-code formatting and all 27 targeted Chromium installation/settings scenarios pass. Native offers, acceptance, dismissal and rejection are simulated; Safari/iPhone/iPad/Chrome/Firefox/Edge/embedded identities and installed display modes are emulated. Safari phone, Chrome phone and offered-install screenshots were visually inspected. The Settings regressions include 320px and doubled text. Physical iOS/Android browser menus and actual OS installation remain unverified. Nothing was published; unrelated checkout work was preserved.

# Shared button hierarchy — 1 November 2026 (local, unpublished)

The app now shares primary, outlined secondary, subdued cancellation/destructive-entry and filled destructive-confirmation styles. Owner preview feedback restored separate outlined buttons in the place overflow sheet. Softer borders apply to cancellation and destructive entry points; regular actions such as Take photo, Choose photo, Share and Edit keep stronger borders. The shared review preview remains http://127.0.0.1:5173/.

Type/document checks, all 123 unit/data tests, the production build and 51 targeted browser scenarios pass. Chromium/WebKit phone and desktop flows cover the new hierarchy, visible borders and keyboard focus, preserved drafts when cancelling deletion/discard, disabled action dimensions, all six skins in light/dark (danger labels ≥4.5:1, subdued borders/focus ≥3:1), and 320px Swedish UI with doubled text. Existing family/private isolation, offline save, photo/discard storage failure, manual coordinates, location cancellation/denial, preferences and theme persistence scenarios also pass. Updated editor, saved-place, menu and confirmation screenshots were visually inspected. The build retains its existing large-chunk advisory.

Browser checks use synthetic location, photos and map tiles; they do not establish physical-phone touch, native camera/keyboard, safe-area or installed-PWA behaviour. No publication occurred.

# 0.1.4 — Manual coordinates and library refinements, 1 November 2026

Includes Closest sorting, All places map refitting, editor deletion and the owner's Add place refinements: Save with a checkmark, current location below Category, a collapsed manual-coordinate row with Latitude first, preserved values/source when collapsed, automatic expansion for coordinate errors and persistent Manual location status. Current location hides while manual fields are expanded. Photo (optional) hides after selecting a photo and returns on removal while its accessible group name remains available. Missing-location guidance for both saving and photos includes manual coordinates in English and Swedish.

Release verification exposed first-time service-worker installation briefly being mistaken for an update. The monitor now requires an existing active worker plus a waiting replacement before announcing readiness. The new unit regression fails against the original monitor and passes with the fix, while existing waiting-update coverage remains intact. All 121 unit/data tests, type/document checks and the production build pass. All 184 browser scenarios pass across the integrated run and targeted rechecks: two selectors were updated for deliberately collapsed manual fields, and a timing-sensitive WebKit geometry check passed on rerun. The final photo-header refinement additionally passes four targeted photo/manual/GPS flows. The exact clean-main publisher repeats compiler, unit/data, build, real workerd/D1 authorization/integrity and auth-runtime validation before deployment.

The owner's preview feedback is incorporated and the shared 5173 preview is current. Final collapsed/expanded manual-coordinate phone screenshots were visually inspected. Synthetic GPS/photos/tiles and Chromium/WebKit emulation do not establish physical-device keyboard, GPS, camera, safe-area or installed-PWA behavior. This release supersedes the local/unpublished status of its included historical entries below.

# 0.1.3 — Settings update recovery, 31 October 2026

The release fixes update readiness while the installed app remains open and presents an actionable native Update now / Later dialog above Settings. The owner approved this flow. All 119 unit/data tests, TypeScript/documentation checks, the production build and the targeted Chromium/WebKit phone update flows pass. The publisher additionally validates real workerd/D1 authorization and integrity plus the authentication runtime before deploying the exact clean-main commit. Physical installed-iPhone updating remains unverified; older installed clients must first receive this release through their existing update flow.

# 0.1.2 — audit recovery and phone verification, 31 October 2026

All twenty findings from the repository audit are addressed, while retaining the existing theme, auto-hide, compact-library, details and fullscreen UI work. The owner's preview feedback is included: preview expansion is at the map canvas's top right, category deletion uses the existing themed Sheet confirmation pattern, category editing is named Edit category / Redigera kategori, and modal headers explicitly prevent text selection while editable and documented data fields remain selectable. The shared review preview remains http://127.0.0.1:5173/.

Final validation passes: TypeScript/documentation check; 118 unit/data tests; 134 real workerd/D1 API authorization, CAS, retry, image validation and invitation checks; the auth-runtime fixture; production build; and all 177 browser tests. New regressions cover stale/restored drafts and tombstones, conditional draft discard, cancellation during IndexedDB opening, durable capacity deferral (including deleting the rejected place itself), identical-value convergence, uncached cloud-photo copying, repeated photo-collision imports, category reuse, rejected-import photo quota and capacity reservations, corrupt JPEGs, unavailable settings storage, date-line bounds, and source changes during promo publication.

Phone coverage uses Chromium and WebKit with iPhone-sized touch contexts, portrait/landscape rotation, nested native modal layers, all six skins in both modes, 320px/200% text settings, 48px map attribution targets, active filter/accessibility status, consumed invitations, dismissed update prompts, safe category deletion, and actual header double-click selection checks. Existing GPS, photo, offline, backup, multi-group, search, scrolling, tooltip, provider and fullscreen tests also pass. An intermediate run exposed ambiguous test selectors after the new status/confirmation elements; those selectors now target the intended toast/content controls and the complete final run passes.

The rendered Retro wood Light selected-card background/text contrast probe improved from approximately 4.18:1 to 4.98:1. Updated phone details and dark category-confirmation screenshots were visually inspected. Tests use synthetic records and map tiles; no production family, position, photo or email data was used. Physical iPhone safe areas, native keyboard/camera and installed-PWA behavior remain hardware verification limits rather than claims established by emulation.

This release validation supersedes the local/unpublished status of the included UI work in the historical entries below. Exact publication provenance is retained by the Sites saved version and the isolated promo backup journal.

## Desktop save alignment and floating restore control — 31 October 2026 (local, unpublished)

Owner feedback moved the desktop Save position split button to the library's left edge, matching the header edge in the two-column layout. Phone full-width sizing remains intact. Single-column dock alignment also matches the library between 701 and 900px. The floating Show save bar pill moves to the bottom right, aligned with the header content edge and respecting bottom/right safe areas; existing map-attribution clearance remains active. Type/document checks and the production build pass. Six compact-library browser scenarios pass at 320/390/375 (doubled text)/800/1280/1920px, covering empty/populated libraries, split-button alignment, scrolling and menu access. All four Chromium/WebKit phone/desktop auto-hide scenarios also pass, including the floating button's right-edge alignment, restoration, reduced motion and attribution clearance. The 1920px populated screenshot and desktop floating-control screenshot were visually inspected. Shared 5173 preview remains available for owner feedback. Browser emulation does not establish physical-device safe-area behavior; nothing was published.

## Dark-mode dialog backdrop feedback — 31 October 2026 (local, unpublished)

Owner feedback identified a milky Retro wood dark-mode backdrop caused by tinting blur with the light text color. At the owner's request, the fix applies to every dark-mode skin, including Forest: dialog backdrops now use the active dark background at 75% opacity while retaining the 4px blur. Light-mode behavior is unchanged. Type/document checks, the production build and all twelve light/dark skin browser scenarios pass. The Retro wood dark-mode screenshot was visually inspected with the darker backdrop. Owner review and physical-device validation remain open.

## Independent color mode and skins — 31 October 2026 (local, unpublished)

Settings now separates Color mode from Theme. Forest preserves the original appearance; Retro wood, Modern metallic, Modern black, Midnight and Matrix provide static material skins with independent light/dark palettes. Existing preferences retain their mode and default to Forest; invalid skins also fall back to Forest. Same-origin initialization restores all twelve appearances before app execution, under the existing production CSP. Browser theme color follows the active background.

Type/document checks, all 101 unit/data tests, the production build and diff whitespace checks pass. The final 41 Chromium browser scenarios cover all twelve palettes (text/muted/primary/destructive token contrast >=4.5:1), settings keyboard access, 320px layouts with doubled text, persistence, independent selection, details/tooltips/map controls, all twelve pre-app restorations, legacy/invalid preferences, live System updates, Swedish labels and unavailable storage. Another 23 category, map and tooltip regression scenarios passed in the preceding integrated run, including WebKit map checks. The initial contrast helper did not handle shortened hex colors emitted by the production build; correcting the helper made all twelve contrast checks pass. Synthetic GPS and tile fixtures were used; map screenshots do not validate real tile availability. Shared 5173 settings previews (wood, metallic and Matrix) and synthetic detail/map screenshots were visually inspected. Owner visual feedback and physical-device/installed-PWA checks remain pending. Pending checkout work was preserved. No publication, promo-source, installed-artwork or sibling-repository change was performed.

# Verification

## Manual Add place coordinates — 1 November 2026 (local, unpublished)

Owner layout feedback is applied: Use current location sits directly under Category, followed by the collapsed Enter coordinates manually row. Its entire row toggles Latitude then Longitude with down/up chevrons, hides Use current location while expanded, preserves values and the selected location when collapsed, and expands on coordinate validation errors. Only a successful explicit GPS request replaces manual coordinates. Valid manual entries show Manual location even when collapsed. GPS cancellation/denial retains manual input; accepting GPS or a photo location hides the manual section. Save has a leading checkmark, and English/Swedish guidance includes manual entry. Decimal commas/points, negative coordinates and zero are supported; missing, malformed and out-of-range coordinates are rejected. Manual values/source persist in drafts, reopening collapsed. Type/document checks, all 120 unit/data tests, production build and seven targeted Chromium phone flows pass, including keyboard toggling, draft/save/reload, GPS recovery, photo/offline recovery and existing editor deletion. The shared 5173 preview is current; collapsed/expanded synthetic phone screenshots were visually inspected. Physical-device keyboard/GPS behavior remains unverified. Publication status is recorded by the release entry above when completed.

## Closest sorting — 1 November 2026 (local, unpublished)

Review follow-up: visibility handling now also clears Save position fixes when the Permissions API is unavailable or its query rejects. Both new Chromium regression cases failed against the original hook and pass with the fix; all three closest-sort browser scenarios pass. Coverage includes reverting to Newest first on hide, keeping Closest unavailable after returning without an automatic location request, and restoring it through another explicit Save position. Type/document checks, production build and changed-code formatting checks pass. Visibility is simulated; physical-device checks remain open.

Closest/Närmast appears only with a known recent device position and sorts filtered places by straight-line distance. Type/documentation checks, all 120 unit/data tests, the production build and two targeted Chromium phone browser scenarios pass. Coverage includes unknown permission without a location request, permission grant, nearest-to-farthest ordering, changed origin, permission denial/fallback and existing editor GPS cancellation/update/failure behavior. Distance checks include identical positions, the date line and antipodes. The shared http://127.0.0.1:5173/ preview was checked with isolated synthetic data and its three-option menu screenshot visually inspected. Owner feedback and physical-device GPS checks remain pending; nothing was published.

## All places after preview expansion — 1 November 2026 (local, unpublished)

All places now explicitly refits the main map even when its category filter is already active, and clears the preview expansion target. Type/documentation checks, the production build and all 18 map browser scenarios pass. The 375/390/1280px preview scenarios verify both distant pins fit after pressing the already-active button, repeated presses work, and List/Map switching does not restore single-place focus. Map tests block service workers because an unrelated update-ready dialog interrupted the initial run; update behavior has separate coverage. Synthetic records/tiles and browser emulation were used; physical-device checks remain open. The shared 5173 preview is available for owner feedback; nothing was published.

## Editor deletion — 1 November 2026 (local, unpublished)

Owner style feedback applied: Cancel and Delete now use matching full-width borderless transparent controls, with pink Delete text/icon, extra separation, subtle hover/press backgrounds and a 2px keyboard-focus outline. Check, production build and the deletion/cancellation/reload browser flow pass against the shared 5173 preview (service workers blocked). Updated synthetic phone screenshot visually inspected; physical-device validation remains open.

Edit place now opens the existing menu deletion confirmation through a bin-icon Delete button. Check and production build pass. A new Chromium phone flow verifies the icon, cancellation preserving unsaved edits, successful deletion closing the editor, and no resurrection after reload. The normal-config just-saved discard flow passes. An existing test-server service-worker update dialog interrupted the related menu checks; with service workers blocked, the new flow, dark/light menu confirmations and editor discard flow all pass (four scenarios). The synthetic phone screenshot was visually inspected and the shared 5173 preview opened for feedback. Physical-device checks and owner feedback remain pending.

Save-bar-only follow-up — 31 October 2026 (local, unpublished): owner selected auto-hide over a translucent always-visible bar. The header now stays in normal document flow; only the save dock hides. The labels are Auto-hide save bar / Show save bar, with Swedish equivalents. Existing device preference values remain compatible. Header measurement, fixed positioning and scroll compensation were removed. Type/document checks, production build and all four updated Chromium/WebKit phone/desktop flows pass, including natural header scrolling, restoring/focusing only Save position, reduced motion, capture cancellation, fullscreen, floating layout and 200% text. Shared 5173 preview reused; physical-iPhone checks remain open.

## Optional browsing controls — 31 October 2026 (local, unpublished)

Preferences adds device-local auto-hide, off by default. Owner preview feedback selected sliding/fading bars and a fixed floating Show controls pill with no reserved row. The header slides up and the save dock down over 200ms; reduced motion disables transitions. Main-map attribution stays above the pill. Type/document checks, production build, 18 existing map browser flows and four new Chromium/WebKit phone/desktop flows pass. New coverage includes persistence and malformed values, thresholds, upward/touch/keyboard restoration, inert hidden controls, focused search/header protection, GPS cancellation, user zoom/drag versus automatic fitting, fullscreen transitions, 200% text, final-card actions, floating layout, attribution and reduced motion. Screenshots use synthetic records/tiles. The shared 5173 preview was reused, its preference layout inspected, and owner feedback incorporated. Physical iPhone gestures remain unverified; no publication was performed.

## Fullscreen map — 31 October 2026 (local, unpublished)

The main map now toggles into a viewport-filling native modal without remounting Leaflet. Desktop pin details and duplicate-coordinate pickers open above it; Escape closes the topmost dialog, and exiting restores scroll and toggle focus. Check, production build, all 101 unit/data tests and all 18 map browser scenarios pass. New checks cover 375px/1280px geometry, map-instance and geographic-centre preservation, nested dialogs, separated Show all/toggle controls, offline pins/warnings, button/Escape exit and WebKit phone focus protection with failed tiles. Synthetic-tile phone/desktop screenshots were visually inspected. The existing shared preview at http://127.0.0.1:5173/ is running for owner review. Browser emulation does not establish physical-device or installed-PWA safe-area behavior. Owner approval is pending; no commit or publication was performed.

## Integrated publication validation — 31 October 2026

The owner approved the shared preview and requested committing/publishing all pending changes: map view and navigation, compact library/details, metadata, accuracy circles and generated details headings. The existing 22px phone sheet top clearance is deliberately retained following owner feedback. Type/document checks, formatting of all 34 changed/new files, production build, 101 unit/data tests, 127 real workerd/D1 authorization/CAS/recovery checks, the real-handler authentication fixture and all 116 browser flows pass. Browser checks use synthetic GPS and map tiles; physical-device and installed map-app validation remain open. Earlier local/unpublished entries below record development observations. No promo, relay, one.com or sibling repository changes are included.

Details heading follow-up — 31 October 2026 (local, unpublished): reduced sheet content's top inset to 8px and omitted the generated timestamp from recognised default English/Swedish names in the details heading only. Custom names, stored names and Saved timestamps remain intact. Check, production build, two name-format unit cases and eight relevant browser flows pass. WebKit and Chromium assert the short Place heading, retained Saved date and 8px gap at 375px; existing long-name/200% text layouts pass. The synthetic Chromium screenshot was visually inspected. Shared 5173 preview is reused; direct in-app-browser inspection was unavailable during this follow-up. Physical-phone feedback remains pending.

## Compact details and map accuracy — 30 October 2026

Local, unpublished: type/documentation checks, production build and 15 focused browser flows pass. Coverage includes 320/375/390/430px phones, desktop, long/unbroken names, 200% text, equal Share/Edit columns, 48px controls and WebKit/Chromium dropdown margins. The 375×667 fixture verifies a header no taller than 66px, 12px action gaps, map beginning before 550px, fixed header during body scrolling, and a visible 183m circle fitted inside the preview. Preview expansion, failed tiles and accuracy information remain covered. Synthetic-tile screenshots were visually inspected; the existing shared 5173 preview was reused and opened for feedback. Physical-phone checks and owner feedback remain pending. No publication was performed.

## Details metadata rows — 30 October 2026

Coordinates, Saved and Accuracy now follow Share/Edit and precede the map preview in aligned label/value rows with subtle dividers. Copy remains a 48px action; the accuracy info action toggles an inline explanation and amber low-precision values use a small dot. Narrow containers stack labels above values. Checks cover 320–1280px details, doubled text size, full coordinate copying, unknown-accuracy omission, and the information toggle. Production build and TypeScript/documentation checks pass; validation uses browser emulation, not physical devices. No publication was performed.

## Details map preview — 30 October 2026

Details now show a compact map preview and a 48px expand action. Phone and desktop tests verify the saved location, 180px height, attribution, one visible preview, filter clearing and centring on expansion; tile failure retains details/navigation/expand actions. All browser contexts that display maps intercept synthetic tiles. Validation passed: TypeScript/docs, production build, 101 unit/data tests, and 115 browser scenarios (112 passed in the full run; three fixture assumptions were corrected and all four affected/paired scenarios passed on targeted rerun). The fixture updates scope copy-feedback assertions to the toast, inspect the provider select before its phone sheet is dismissed, and refresh the emulated GPS after the sharing test's clock reset. Shared preview feedback was requested. Physical devices and installed map-app handoff remain unverified. No publication was performed.

## Compact library/map layout — 30 October 2026

The phone-first spacing revision passed TypeScript/documentation checks, the production build, all 101 unit/data tests, and 56 relevant browser scenarios. Geometry coverage includes first content within 360px on a 390px guest-library viewport, map controls inside the canvas, a taller phone map, the map bottom above the measured save dock at maximum scroll, desktop map width, content-sized details, and amber ±500m accuracy. Existing 320px, enlarged-text, long-name, details and map-provider layouts remain covered. The map resize observer preserves its geographic centre when details change the available width. Generated-name date recognition is tested in English and Swedish without rewriting stored names. Shared preview: http://127.0.0.1:5173/. Screenshots use synthetic tiles; these are browser/emulator checks, not physical-device validation. No publication was performed.

## Map view and directions — 30 October 2026

Map view was checked against the built Worker with its production CSP and synthetic intercepted tiles. Coverage includes shared list/map filters, saved details, duplicate-coordinate picking, 5,000-place clustering, local updates/deletion markers, tile failures/offline access, private/active/read-only group isolation, account transitions, and Google/Apple directions with exact destination precision and protected external handoff. Chromium and WebKit geometry checks cover centred cluster labels and 48px zoom controls, including keyboard activation. Required OpenStreetMap attribution stays visible in a compact single line.

Validation: TypeScript/documentation check, production build, 99 unit/data tests, 127 real workerd/D1 authorization/integrity checks, and the relevant map/library/details/family browser scenarios. The shared human-review preview is http://127.0.0.1:5173/; feedback about off-centre cluster counts was incorporated. Automated map tiles are fixtures rather than real-provider traffic. Browser/device emulation does not verify physical iPhone/Android gestures or installed Google/Apple Maps handoff. No publication was performed.

## Version 0.1.1 bounded bug audit — 30 October 2026

The release fixes 52 distinct bugs and adverse edge cases. Parameter variants, repeated runs and viewport/browser variants are not counted as additional defects. The original target was 140; the owner set a 70-minute total limit with deployment of the validated fixes at the cutoff.

Evidence: R = [recovery data tests](../tests/recovery.test.ts); Q = [request validation tests](../tests/requests.test.ts); A = [real workerd/D1 integration checks](../scripts/test-api.mjs); C = [account tests](../tests/account.test.ts); P = [photo tests](../tests/photos.test.ts); F = [family storage tests](../tests/family-library.test.ts); B = [browser recovery flows](../tests/browser/recovery.spec.ts); L = [location/units tests](../tests/location-review.test.ts).

| ID  | Defect fixed                                                                                                                | Evidence |
| --- | --------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Merge imports resurrected existing place/category tombstones instead of preserving their identities.                        | R        |
| 2   | Place/category ID collisions made otherwise valid imports fail, including replace mode.                                     | R        |
| 3   | Importing unchanged categories unnecessarily dirtied records and queued cloud writes.                                       | R        |
| 4   | Editing or deleting a conflicted record discarded its preserved cloud version.                                              | R        |
| 5   | Keep both copied foreign conflict metadata onto the new record, leaving it unsendable; older cached copies now recover too. | R        |
| 6   | Older pull responses could roll back a clean record or replace a newer preserved conflict.                                  | R        |
| 7   | Equivalent values with different object-property order produced false conflicts.                                            | R        |
| 8   | Duplicate snapshot identities were accepted instead of rejecting an ambiguous pull.                                         | R        |
| 9   | A mutation response with the wrong entity kind could overwrite the local kind.                                              | R        |
| 10  | A snapshot kind collision could corrupt existing local entity types.                                                        | R        |
| 11  | Acknowledging an older flight could leave that already accepted version stuck as a conflict on a newer edit.                | R        |
| 12  | A late acknowledgement could discard a newer cloud conflict, including on the following pull.                               | R        |
| 13  | A late acknowledgement could roll back a cloud version already explicitly chosen by the user.                               | R        |
| 14  | A discarded sync operation could still report a failure status to its old callback.                                         | R        |
| 15  | Local write boundaries accepted entities outside the shared schema.                                                         | R        |
| 16  | Adding missing default categories could prevent opening a full cloud category library.                                      | R        |
| 17  | A stale editor could silently overwrite a cloud update/deletion or another tab's newer unsynced edit.                       | R, B     |
| 18  | JSON media-type parsing accepted suffix lookalikes and rejected valid casing.                                               | Q        |
| 19  | Non-object JSON bodies fell through to server failures instead of bounded client errors.                                    | Q        |
| 20  | Invalid UTF-8 could silently change submitted text through replacement decoding.                                            | Q        |
| 21  | Sync/group handlers converted malformed, wrong-type and oversized request errors into generic 503 failures.                 | A        |
| 22  | Full live libraries rejected new deletion markers for items created and deleted offline.                                    | A        |
| 23  | An existing invitation applicant could not retry when all five pending slots were occupied.                                 | A        |
| 24  | Unavailable browser settings storage broke account discovery and could lose the pending logout retry.                       | C        |
| 25  | Photo writes checked cancellation before opening the database but not at their commit boundary.                             | P        |
| 26  | An account-discarded group copy could recreate its destination records/photos.                                              | P        |
| 27  | An open missing-photo placeholder did not update when reconnection stored the photo.                                        | B        |
| 28  | Photo ID collisions with different bytes aborted group/account copies instead of preserving both images.                    | P        |
| 29  | An edited cloud place could not synchronize when only its local photo cache was missing.                                    | P        |
| 30  | Device-data removal could miss a family draft still queued before partition enumeration.                                    | F        |
| 31  | Newest sorting misordered valid ISO timestamps with different fractional precision.                                         | B        |
| 32  | Other filtering excluded places whose category had disappeared on another device.                                           | B        |
| 33  | Shared-place saving was available before account initialization, allowing a later reconciliation to discard the new save.   | B        |
| 34  | Repeated shared-place submissions created multiple copies.                                                                  | B        |
| 35  | Invalid shared-place fragments remained in the address bar after validation.                                                | B        |
| 36  | Clicks inside a sheet's own bottom padding were treated as backdrop dismissal.                                              | B        |
| 37  | Appearance-only preset changes froze the displayed category name in its current language.                                   | B        |
| 38  | Repeated category submissions created duplicate categories.                                                                 | B        |
| 39  | Read-only group settings displayed enabled category/import controls that could not work.                                    | B        |
| 40  | Shared links arriving through hash changes in an already-open app were ignored.                                             | B        |
| 41  | A late draft read overwrote text typed before restoration finished.                                                         | B        |
| 42  | Floating-point imperial conversion added an extra foot to exact whole-foot accuracy values.                                 | L        |
| 43  | Export failures incorrectly described a nonexistent imported backup as invalid.                                             | B        |
| 44  | A cancelled export could download photos back into a discarded account.                                                     | P        |
| 45  | A second tab retained its account view after sign-out until a later poll/focus.                                             | B        |
| 46  | An automatic guest-copy capacity/photo failure trapped sign-in in a retry loop without the keep-on-device recovery choice.  | B        |
| 47  | Import/editor capacity failures showed unrelated browser-storage guidance.                                                  | B        |
| 48  | Editor record saving and draft cleanup could partially succeed in separate transactions.                                    | R        |
| 49  | Deleting a place retained its matching draft, allowing stale editor restoration.                                            | R        |
| 50  | A rejected Web Locks request escaped synchronization instead of using the durable-flight fallback.                          | R        |
| 51  | A discarded paginated pull continued requesting subsequent pages.                                                           | R        |
| 52  | Keyboard focus could leave the Keep cloud choice behind the fixed save bar.                                                 | B        |

Validation before publication: type/document checks, 97 unit/data tests, 127 isolated workerd/D1 checks, the real-handler authentication fixture and all 101 browser flows pass. The final synchronization refinements are included in the final integrated build and second complete 101-flow browser pass. The preserved-conflict and copy-capacity recovery screenshots were visually inspected. Browser evidence uses synthetic accounts, images and GPS. Chromium and desktop WebKit checks are not physical-phone validation; real GPS, camera and native OS share sheets remain unverified. The existing family/offline fixture refreshes its emulated provider before acquisition after its lengthy sharing sequence, keeping offline durability separate from real provider latency.

The shared human-review preview remains http://127.0.0.1:5173/. No existing preview storage was cleared. The app release uses the same Sites project and audience; no promo, mail relay, one.com, Air or sibling repository changes are included.

30 October 2026 publication validation: reviewed all pending category appearance, invitation sharing, Safari library switching, map-button layout and shared-preview API changes together on main. Type/document checks, 53 unit/data tests, the production build, 106 real workerd/D1 authorization/CAS/retry/recovery checks, the real-handler authentication fixture and all 82 browser flows pass, including focused WebKit touch and map-layout coverage. The owner's final request removes the redundant Location updated status from Place saved while retaining the accuracy row; after that change, type/document checks, the production build and both focused GPS/saved-place flows pass. The shared 5173 preview serves these changes. Existing local/unpublished entries below record prepublication observations. Publication of all changes is authorized by the owner. Physical-device and native OS share-sheet validation remain open. No promo, relay or one.com source changed.

Open maps right margin (30 October 2026, local and unpublished): iPhone-emulated WebKit reproduced the native select occupying 72px inside its 56px column and overflowing the right margin by 16px. Setting its minimum width to zero restores equal content margins. WebKit and Chromium regression checks pass at 320/390/430px and 375px with doubled text; all nine focused layout/map-handoff flows, type/document checks and the production build pass. The shared 5173 preview was visually checked with synthetic data. Physical iPhone confirmation and owner feedback remain open.

Library switching on Safari (30 October 2026, local and unpublished): an iPhone-emulated WebKit tap fixture reproduced the menu closing without changing libraries; the same Chromium fixture passed. Keeping the menu mounted when blur has no focus destination fixes that sequence. Both engines now pass repeated group/private taps and private-destination persistence after reload. All eight focused touch/layout/two-account sharing flows, 53 unit/data tests, type/document checks and the production build pass. Existing flows cover keyboard/outside dismissal, private/shared isolation, offline writes and revoked access. This is desktop WebKit emulation; physical iPhone confirmation remains open.

Category appearance (30 October 2026, local and unpublished): built-in car/cutlery/trees/house/mushroom/pin icons and a six-color, 24-icon category editor appear throughout the app. Type/document checks, production build, 53 unit/data tests and 106 workerd/D1 authorization, CAS and recovery checks pass. Focused Chromium checks cover appearance persistence after reload, narrow-screen overflow, category action alignment and the saved-place edit/discard flow. Shared 5173 preview and phone screenshots inspected; the owner approved the icons and colors. Physical-device checks remain open. Optional icons and rose extend strict category schemas, so older clients need an update.

30 October 2026 release validation: all pending app, device-copying and shared-preview changes were reviewed together on main, including the owner's final Photo (optional) / Foto (valfritt) label and quieter Discard place text action. Type/document checks, all 50 unit/data tests, the production build, 106 real workerd/D1 authorization/CAS/retry/recovery checks and the real-handler authentication fixture pass. The initial 10-worker Chromium run passed 75 of 76 flows, with the sharing flow timing out at a GPS save; a complete rerun with three workers passed all 76, including sharing, automatic account copying, offline persistence and deletion failure recovery. The just-saved editor screenshot was visually inspected and shown with the final label/text action; the shared 5173 working preview serves this checkout. These are browser emulation and synthetic-GPS checks; physical-device GPS, camera, map handoff and keyboard behavior remain unverified. Earlier local/unpublished entries describe pre-release observations. The owner requested publication of all changes. No promo, relay or one.com source changed.

Generated-name replacement (30 October 2026, local and unpublished): the just-saved editor selects its unchanged generated name on the first deliberate focus/tap, then preserves ordinary caret editing. Custom/restored names are excluded. The dialog opens without focusing the name input. Type/document checks and the production build pass. Chromium preview checks with simulated GPS cover first tap, click and keyboard focus, typing to replace, subsequent caret placement and refocusing. Physical mobile keyboard/selection behavior remains unverified.

Just-saved editor clarity (30 October 2026, local and unpublished): Place saved replaces Edit place for the immediate GPS-save dialog, without a repeated subtitle. All editing controls remain; Done commits edits and closes, while Discard place requires confirmation and uses normal tombstone/sync deletion. Existing-place editing retains Save changes and Cancel. Type/document checks, production build and 50 unit/data tests pass. The full Chromium run passed 75 of 76 flows; the family-sharing flow timed out under concurrent load and passed when rerun alone. The saved-place flow also passes with a simulated deletion storage failure, preserving the record and edits for retry, then verifying offline deletion, a dirty tombstone, cleared draft and persistence after reload. A synthetic-GPS phone preview at the shared 5173 origin was visually inspected. Physical-device checks and owner acceptance remain open.

Save split-button and editor icon (30 October 2026, local and unpublished): Save position now shares the Open maps split-button styling with a 56px Save options chevron. Its menu opens upward and contains Save with details; the separate footer action is removed. The primary action still commits GPS capture before opening its editor; choosing the menu option opens an unsaved Add place editor. Both segments retain location/reconciliation/storage/read-only disabling. Use current location in Add place now includes the same 24px crosshair as Save position and a spinner during acquisition. Check and production build pass, as do 50 unit/data tests and the 44 Places/layout/two-account browser flows for the split button. After the icon change, all six focused editor/layout flows pass. Coverage includes keyboard opening/Escape/focus, menu placement above the dock at 320/390px, desktop and doubled text, cancel without creating a place, primary saves, offline drafts/photos and revoked access. Synthetic Chromium screenshots of the menu, desktop footer and Add place were visually inspected. The shared 5173 preview reuses this checkout; direct in-app-browser automation could not reconnect during this pass. Physical-device validation and owner feedback remain open. No publication was performed.

Empty-library/action follow-up (30 October 2026, local and unpublished): empty private and shared libraries now use No places saved yet as the sole main heading with Save your current location to get started. Populated libraries retain their title, count and controls. Save with details is centred beneath the primary button with a 48px tap target. Signed-out footer storage labels are removed; signed-in destinations remain above Save position. Existing measured dock clearance and bottom safe-area padding remain. Type/document checks, production build and all 50 unit/data tests pass. The 39 Places/sharing browser flows pass; after making the layout fixture await editor-save completion before closing details, all five layout flows pass, including doubled text, column/action centring, full-width phone primary buttons, restored list controls, last-card clearance and long group destinations. Phone and desktop screenshots were visually inspected using synthetic data; the shared 5173 preview reuses this checkout. Physical-device checks remain open. The owner subsequently questioned whether the secondary action is needed; removing it is a recommendation, not implemented in this revision.

Save-dock and empty-state refinement (30 October 2026, local and unpublished): desktop actions centre within the library column, phones retain a full-width primary button, and Save with details follows the primary action beside the destination. Signed-out storage labels wrap fully on narrow phones; signed-in group names remain ellipsized. The empty private library uses No places saved yet and Save your current location to get started. The ambient background now fills at least the viewport and fades smoothly without the previously visible cutoff. Type/document checks, production build, all 50 unit/data tests and 44 focused library/Places/two-account browser flows pass. Checks cover 320/390px phones, desktop, doubled text, column alignment, last-card clearance, long groups, offline saving and disabled actions after access ends. Desktop, phone and the shared 5173 preview were visually inspected; these are Chromium/synthetic-GPS checks, not physical-device validation. Owner feedback identified the background cutoff and it was corrected. The deployed app still contains Works offline; its removal and these changes have not been published.

Map chooser refinement (30 October 2026, local and unpublished): Choose map app shows the wrapping place name below its heading, coloured provider icons in an equal-weight divided list, right-aligned external arrows and a separate Copy coordinates action using the existing Copied toast. Other map app is Android-only across the chooser, details and Preferences; old unsupported provider selections fall back to the chooser. Type/document checks, production build, 50 unit/data tests and six focused Chromium flows pass. The shared 5173 working preview and long-name phone screenshots were visually inspected. Browser fixtures cover Android/iPhone user agents, minimum row height, wrapping, keyboard focus, separate browsing contexts, account isolation and copy feedback above the dialog. Native geo-link app handoff remains a physical Android check; desktop preview cannot establish it. Owner feedback on the final layout remains open.

Quiet focus styling (30 October 2026, local and unpublished): blue outer rings were replaced with thin inset theme-neutral keyboard indicators, search/sort wrappers follow focus-visible controls, and sheets initially focus their container unless an explicit initial target exists. The shared 5173 preview was visually inspected: opening Settings leaves the close button unframed, Tab reaches Close, and Escape dismisses the sheet. Four mobile Chromium checks pass for light/dark deletion confirmations (including initial Cancel focus) and map-picker focus. Production build and documentation checks pass. The integrated type check is blocked by a pre-existing union-narrowing error in the unrelated untracked tests/device-places.test.ts at line 155. Physical-device checks and owner feedback remain open.

GPS feedback simplification (30 October 2026, local and unpublished): waiting uses a spinner without empty placeholders; fresh readings show a large radius, estimate label and four labelled quality segments without repeating the radius. Ended searches show one short status or error and Try again/Cancel, with running guidance, disclaimer and unavailable confirmation hidden. Editor location feedback is one accuracy/status row with a secondary Update location text action once coordinates exist; Use current location remains a full button only without a selected location. Save changes remains the main action. The photo note is one short privacy sentence. English/Swedish type/document checks, production build and seven relevant mobile Chromium flows pass, covering refinement, stale-fix protection, timeout/retry, denial, cancellation, photo location and saving. Phone editor and failed-search screenshots were visually inspected. These are synthetic GPS checks. The owner reports real Chrome location acquisition succeeds while the in-app preview fails; the earlier Windows consent reading does not establish the cause of that difference. No system privacy settings were changed. Physical-phone validation and feedback on the latest layout remain open.

Text-selection and onboarding refinement (local, unpublished): interface text disables native selection using standard and WebKit CSS, with explicit exceptions for editable fields, place details, identity/group/member data, invitation-code fields and error messages. Chromium pointer drags could not select the library heading or empty guidance, while actual drags selected coordinates/place names inside the mobile sheet and keyboard selection remained available in the name field. Type/document checks, production build, all 42 unit/data tests and 37 library/Places browser flows pass. The first-use text now uses the owner's exact English wording in two paragraphs separated by the existing 18px stack gap, plus matching Swedish copy; button labels are unchanged. A focused onboarding browser flow passes after that text update, and its phone screenshot was visually inspected. Preview feedback and physical-device long-press verification remain open. These changes are uncommitted and unpublished.

Offline status copy (local, unpublished at the owner's request): removed the persistent Works offline footer. The existing first-use onboarding explains offline support in English and Swedish; no Help section was added. The save dock displays Offline · changes saved on this device only while the browser reports offline and a local workspace has loaded, and removes it on reconnection. Save paths await the IndexedDB transaction before success; failed editor saves retain the editor and show an error. Type/document checks, production build, all 42 unit/data tests and all 61 Chromium browser flows pass. The offline fixture verifies the status immediately after disconnecting, after offline reload, saving another place offline and removal on reconnect. Onboarding and offline phone screenshots were visually inspected using synthetic data. The local preview is available for owner feedback; physical-device validation remains open. This correction is uncommitted and has not been published; the preceding release is deployed as 33423e105c7fa1efbe845897ad06fc724986a948.

2026-10-30 group/details publication validation: all pending group-selector, explicit group-copy, shared empty-state, compact details, coordinate precision, themed toast/tooltip and pending GPS-permission changes were reviewed together on main for publication. Type/document checks, all 42 unit/data tests, the production build, 106 real workerd/D1 authorization/CAS/retry/recovery checks, the real-handler authentication fixture and all 61 Chromium browser flows pass. Synthetic browser fixtures cover private/group isolation, copy destinations and cancellation, offline saving, revoked access, narrow/enlarged-text layouts, tooltip themes and permission recovery. The working local preview was opened and the enlarged-text group dropdown screenshot visually inspected. Earlier local/unpublished status entries below describe prepublication observations; this publication is authorized by the owner's request to publish all changes. Physical-device validation remains open. No promo, email-relay or one.com source files changed.

Group-copy destination refinement (local, unpublished): check, production build, all 42 unit/data tests and the two focused copy/two-account browser flows pass. One membership offers Copy to [group name]; multiple memberships open a full-name destination picker. Coverage checks cancel without a copy, destination isolation, preservation of the private original, photographed single-group copies and offline/revoked-member behavior. Picker layout fits 320/390px and doubled text at 375px, including an unbroken group name. A synthetic local Chromium preview was opened and visually inspected. The owner approved the single-group direct action and multiple-group destination picker. Physical-device validation remains open.

Inline group dropdown follow-up (local, unpublished): replaced the separate chooser dialog with a scrollable dropdown positioned directly below the group selector. Footer destination taps bring that selector into view and open it. Type/document checks, production build and all six focused library/sharing browser flows pass; an additional focused run covers exact placement, toggle/outside dismissal, Escape/focus restoration and Home/End keyboard navigation. Full unbroken names and doubled text retain wrapping inside the dropdown while the closed selector/footer remain capped. The working local Chromium preview was visually inspected with synthetic data; physical-phone validation and owner feedback remain open.

Compact group-name caps (local, unpublished): type/document checks, production build, 42 unit/data tests and all six focused library/two-account sharing browser flows pass. Fixtures cover 320/390px phones, 375px with doubled root text and desktop, unbroken group names, two-line selector clamping at 17px, fixed 22/20px icons, single-line destination ellipsis, unchanged dock/save-button heights across short and long names, full menu names without overflow, and Escape/keyboard focus restoration. The sharing flow retains private/group isolation, offline saves and disabled writes after access ends. Narrow/enlarged-text screenshots were visually inspected and a working local Chromium preview opened with synthetic data for feedback. Owner feedback found the bottom-sheet Library heading confusing; the chooser now opens toward the top with Choose group / Välj grupp as its explicit heading. Physical-phone validation and follow-up feedback remain open.

Coordinate precision follow-up (local): type/document checks, production build and six details/copy browser flows pass. A fixture verifies 59.123 and 18.1 display as 59.123, 18.100; six-decimal negative coordinates remain intact. Display precision stays capped at six decimals, and copying/maps continue using stored values.

Compact place-details refinement (local, not published): type/document checks, all 42 unit/data tests, production build and nine relevant browser flows pass. Geometry assertions cover an 18px name/coordinate row gap, adjacent 48px copy target, smaller saved date sharing its row at standard text size, 60/40 map actions when paired, narrow stacking, long wrapping names, equal Share/Edit widths and no horizontal overflow at 320/375/430px, desktop and doubled text. Copy feedback and dark/light tooltip checks pass. The mobile working preview was visually inspected with unknown accuracy omitted; the GPS fixture shows available accuracy alongside saved metadata. The details name now scales with root text preferences. Category row and dialog positioning were preserved. Physical-device checks remain outstanding.

Local tooltip and pending-permission follow-up (not published): type/document checks, production build and all 42 unit/data tests pass. Dark/light browser fixtures verify Copy coordinates tooltips use the app surface, remain in the top layer above modal sheets, fit the viewport, survive pointer movement into the tip, support keyboard focus and dismiss on Escape without closing the dialog. A browser fixture and unit fixture retain one acquisition through pending-permission focus/visibility events, then recover after grant. The broad browser run passed 59 of 60 flows; the long-group fixture hit its 30-second timeout and then passed separately in 3 seconds. Existing assertions were updated for concurrent local library-copy changes. Native preview permission-dialog persistence was not reproduced or established as a production defect; the browser owns that permission lifetime. Tooltips and GPS changes remain uncommitted and local at the owner's request.

Shared empty-state refinement (local, unpublished): type/document checks, production build and 42 unit/data tests pass. Five library layout flows pass at 320/390px, desktop and doubled text, including wrapping long group destinations above the save button and a Members target of at least 48px. The two-account sharing flow also passes, covering private/shared isolation, offline saves, member removal and disabled writes after access ends. Shared empty states use group wording, an explicit sharing explanation and Save with details. Phone and enlarged-text screenshots were visually inspected using synthetic local data; physical-device checks and owner feedback remain open.

Compact library layout: type/document checks, production build, 41 unit/data tests, 106 real workerd/D1 authorization/CAS/retry/recovery checks, the authentication fixture and all 57 Chromium browser flows pass. New layouts cover 320/390px phones, 375px with doubled text and desktop; a genuinely empty workspace hides count/search/sort/filters while no-match searches retain them. Checks verify a single native library selector with long group names, fixed account icons, wrapping card names, same-row search/sort, scrolling category pills, aligned map actions and final-card clearance above the measured save dock. Synthetic groups verify shared saves stay out of the private library and the dock names the destination. Add place is described as Add place with details because the editor uses GPS/photo locations, not typed coordinates. Preview and empty/group screenshots were visually inspected. The owner approved the compact preview before publication; physical safe-area and native-picker behaviour remain unverified.

2026-10-30 integrated publication validation: all pending Settings, place-details and themed-deletion changes were reviewed together on main. Type/document checks, formatting of changed files, production build, 41 unit/data tests, 106 real workerd/D1 authorization/CAS/retry/recovery checks, the real-handler authentication fixture and all 52 Chromium browser flows pass. Browser checks use synthetic local data. The owner approved the working Settings preview. The entries below describe prepublication observations; physical-device and unsupported native-picker validation remain open. No promo, email-relay or one.com source files changed in this release.

Section-heading navigation: type/document checks, production build, 41 unit/data tests and all 52 Chromium browser flows pass. New cases verify one heading per section, 22px outline icons, 56px selector rows, aligned rich option labels with right-side checkmarks at 320/390px and doubled text, plus separate headings when tabs fit. A rich-option label attribute initially suppressed child icons and forced text into the icon column; removing that override restored the tested structure. The corrected menu was visually inspected in the working preview. After removing the in-app licensing footer line, the build/check and all 14 focused Settings flows pass; About and GitHub links remain. Physical browser fallback picker presentation remains unverified. Changes remain local.

Grouped Preferences and dropdown polish: type/document checks, production build and all 48 Chromium browser flows pass. The four preference rows show wrapping current values beside their labels; changes to theme, language, map provider and units survive reload. Layout checks include Swedish at 320px with doubled text. Light/dark picker fixtures verify themed hover/selection colours and a thin inset focus indicator; the working Appearance menu was visually inspected without the former thick frame or clipped corners. Customizable-select styling still falls back to the platform picker where unsupported. Physical-device checks remain unverified; nothing has been deployed.

Responsive position details: type/document checks, 41 unit/data tests, the production build and all 32 Places mobile Chromium flows pass. New layout fixtures cover 320/375/430px phones, doubled text, long and unbroken names, a desktop pane narrowed independently of its viewport, at least 48px button heights, equal Share/Edit widths and no horizontal overflow. Compact and long-name layouts were visually inspected with synthetic places/GPS. Physical-device checks remain unverified; changes are held locally without deployment.

Themed place deletion: type/document checks, all 41 unit/data tests, the production build and all 27 Places mobile Chromium flows pass. New light/dark fixtures verify initial Cancel focus, cancellation, Escape and deletion surviving reload. Both phone layouts were visually inspected with synthetic places/GPS. Physical-device checks remain unverified; this change has not been deployed.

Outgoing map links: type/document checks, 41 unit/data tests, the production build and two new mobile Chromium fixtures pass. Google Maps and Apple Maps each open a separate browsing context from both the first-use picker and the remembered-provider action, preserving the original Places URL and controls. Fixtures intercept map destinations locally and verify an empty referrer and no opener. Promo/source links already open separately. Native iPhone/Android app handoff is controlled by the OS/browser and was not physically tested.

Editor GPS refinement: type/document checks, 41 unit/data tests, the production build and all 23 Places mobile Chromium flows pass. New fixtures verify retaining the initial fix against worse/equal readings, accepting successive improvements, rejecting stale/invalid fixes, stopping on denial/cancellation/one-minute expiry and ignoring late callbacks. The browser verifies ±500 m → ±25 m → a rejected ±100 m reading, preserves typed name edits, persists the matching improved coordinates only on Save changes and stops the watch after saving. The dialog was visually inspected using synthetic GPS at a phone viewport. Physical iPhone/Android improvement behavior remains unverified.

Automatic offline retention: five new Chromium fixtures cover granted permission, an existing grant, denial, missing APIs and an exception. They verify the startup request, a usable Save position button and manual retry feedback without uncaught failures. The full 28-flow browser suite passes, including Swedish settings at narrow widths and doubled text. The family fixture now waits for group creation to finish before reading its ID, removing an exposed timing race. Actual persistent-storage grants remain browser/device decisions; physical iPhone permission behavior was not verified.

Participant feedback follow-up: removal buttons use only Remove member / Ta bort medlem; the confirmation still names the selected person. Save position / Spara position replaces the former primary GPS label and its empty-library guidance. The page declares horizontal overscroll prevention and settings content permits vertical panning plus pinch zoom. Chromium checks cover participant settings at 320/390px and 375px with doubled text, reject horizontal scroll offsets, and verify both translated GPS labels. These software checks do not establish physical iPhone rubber-band behavior; that remains a device check.

Group participant discovery: type/document checks, 38 unit/data tests, 106 real workerd/D1 API checks, the authentication fixture and 23 mobile Chromium browser flows pass. The group flow verifies the Participants shortcut selects the current group, lists both participants with owner/self labels, hides removal controls from members, supports cancelling removal, updates the list after confirmed removal and retains the same person's membership in another group. API checks reject member/outsider removal and owner self-removal, and deny shared record reads/writes and photo reads after removal. The participant screen was visually inspected at a phone viewport using synthetic local accounts. Physical-phone acceptance remains unverified.

First-fix acquisition follow-up: unit/browser fixtures reproduce granted permission followed by repeated POSITION_UNAVAILABLE results, a timeout, and a later valid position. Quick save remains pending and persists exactly once without opening accuracy review, reloading, or asking for permission again. Tests also verify the final failure deadline, immediate denial, ignoring superseded callbacks, and cancellation after success. This reproduces the reported failure sequence in fixtures; the exact native iPhone case remains unconfirmed on hardware.

Multiple groups and permission recovery: 101 real workerd/D1 checks verify upgrading existing memberships, participating in multiple groups, group-specific administration, isolation between overlapping groups, independent leaving and the twenty-group cap. The two-browser flow now shares two different collections with overlapping members. Unit/browser fixtures simulate the first permission grant without a reload, returning from an OS prompt, a silent granted request, transient unavailable results, stale callbacks and complete cancellation. There is still no physical iPhone confirmation of the originally reported native prompt behavior; the in-app acquisition/recovery paths are covered rather than claiming reproduction of an iOS system defect.

Four-digit family codes: 101 real workerd/D1 checks include code generation, short expiry, no access before approval, owner-only approval, invalid/rotated/cancelled/expired codes, decline, attempt limits and concurrent single-use consumption. The two-browser sharing flow now enters a code directly in the recipient's existing app session, requests access, receives explicit owner approval, and continues shared photo/offline checks. URL group invitations were removed in favor of a single code-and-approval flow; existing memberships are migrated. English and Swedish controls are provided. Actual installed-iPhone testing remains a user-device check; this flow deliberately avoids relying on external links routing into the installed app.

Whole-codebase review on 29 October 2026 used separate boundary, adversarial-state and post-fix passes. Confirmed fixes cover account-change dialog/import isolation, late sync/photo restoration after device removal, provider-proof logout, stale pending logout, invalid/throwing GPS, family membership polling/library identity, portable photo UUIDs, disabled account capabilities and setup process failure reporting. The final pass found no further actionable issues in the reviewed source; this is bounded review evidence, not a guarantee of absence of defects. Regression coverage includes real-handler logout proof rejection and two-browser membership revocation without reload, followed by joining a different family. Production dependency audit reported zero known vulnerabilities. Physical-phone and real-provider checks were not repeated for this review.

Family sharing: 26 Vitest tests and 66 local workerd/D1 checks pass. They cover private/shared isolation, photo copying, membership authorization, invite rotation/expiry/revocation/single use, ten-member capacity, owner-only administration, ownership transfer, deletion cascades and account deletion protection. A real two-browser fixture signs in two synthetic identities, creates/accepts an invitation, shares and edits a photographed place, verifies private originals, saves offline and synchronizes after reconnection, then verifies revoked access becomes read-only. These fixtures use local D1/native-auth configuration; they send no real emails and create no production families. Physical-device family use remains unverified.

## Observed on 29 October 2026

- TypeScript with unused-code checks, documentation checks and production Worker/PWA build passed.
- Fresh `npm run dev` startup and its local health endpoint passed with the optional Wrangler explorer disabled; browser flows also passed against a fresh server.
- Nineteen model/IndexedDB/photo/update/publisher tests passed, including quota rollback, invalid imports, backup round trips, in-flight edits, account partitioning, stopping uploads on account changes, conflict/deletion recovery, existing-library mushroom preset migration and identical concurrent preset writes.
- Local workerd/D1 integration passed authorization, CAS races, identical retries, changed retry rejection, deletion/session invalidation and coordinate validation.
- Real Better Auth handlers passed signed fixture email delivery, hashed/single-use codes, expiry, attempt limits, simultaneous code reuse, Google token/state fixtures and explicit identity linking.
- Seven mobile Chromium flows passed GPS quick-save-before-naming, offline reload/GPS saving, missing-location validation/search, clear signed-in account controls/sign-out with a delayed response, dark default, mushroom selection, and copy feedback above an open map dialog. These use synthetic identity/GPS/clipboard fixtures.
- Desktop/mobile preview confirmed inset scrollbars preserve rounded panel corners, the header stays visible, and the background page is locked. Copy feedback was visibly clear inside the modal; Dark is the default for fresh preferences.
- English/Swedish mobile and desktop layouts were visually inspected. Promo screenshots contain synthetic examples.
- Initial app deployed through Sites; custom domain, DNS and TLS are active. `/api/health` and account configuration return HTTP 200. Forged native identity headers are rejected with HTTP 401 at the live gateway.
- Promo publication at https://voltura.se/places/ passed exact HTTPS payload checks and unchanged Air/root file hashes and route responses. Initial backup: `2026-10-29T12-33-18Z`. This does not establish an authenticated Air session.
- Dedicated relay GET returns 405 and unsigned POST returns 403. Live sign-in codes arrived in Outlook and authenticated two independent browser sessions successfully.
- The dedicated `voltura-places` Google project is in production with a Places-only origin/callback and basic email/profile/OpenID scopes. Credentials are Sites secrets; no billing was enabled. Real Google OAuth consent/callback and explicit linking to the verified email account succeeded.
- A synthetic place at 0, 0 synchronized from Chrome to the independent in-app browser. An edit from that browser synchronized back. A live service-worker update retained the account library and reopened an unfinished editor with its draft text intact; saving afterward succeeded. One clearly labelled example remains in the owner's account.

Physical iPhone/Android GPS, map handoff, installation, daylight readability and installed updates with unfinished work still require physical-device checks. Local fixtures and desktop browser checks are not substitutes.

Real provider checks above are separate from automated fixtures. Do not describe desktop browser verification as physical-phone acceptance.

Photo/update verification: 19 Vitest tests, 35 local workerd/D1 API checks, the real-handler authentication fixture and seven mobile Chromium flows pass. Photo checks cover private ownership, bounded uploads, immutable retries, legacy-client preservation, deletion cascades, backup round trips, invalid-image recovery, offline reload and removal drafts. A separate test verifies foreground/minute update checks. Two long-open preview tabs both displayed update prompts above dialogs; accepting in one restored the other tab's unfinished draft. Camera/library controls follow Air's separate capture/picker pattern. Physical iPhone camera capture and HEIC decoding remain unverified.

The photo GPS fixture verifies local EXIF extraction before compression, absent/malformed metadata recovery, and saving from the photo position without numeric coordinate inputs. Manual latitude/longitude fields were removed. Browser geolocation is the normal flow.

Optional GPS review: 23 Vitest tests and nine mobile Chromium flows pass. New fixtures verify changing accuracy (80 → 25 → 6 m), explicit confirmation before persistence, setting persistence, editor cancellation retaining drafts, denial without saving, stale/invalid fix rejection, one-minute watch cleanup and rejection of late callbacks. Unit conversion checks cover metres/feet and upward rounding; the browser verifies a saved Feet preference and ±20 ft in both review and the saved-place editor. The live meter shows device-reported estimates; physical-phone forest reception is not established by these fixtures.

Library simplification: ten browser flows now include a desktop check that the empty library has one practical instruction and one Works offline status, no decorative welcome content, and a details column only after selecting a place. The existing GPS/photo/account flows continue to pass.

Language links: eleven browser flows pass, including Swedish-first launch from an English browser, remembered language after reload, explicit links overriding a previous language choice, unrelated query preservation and ignoring unsupported language values.

Branding/share metadata: 25 Vitest tests and twelve browser flows pass. Checks cover icon PNG dimensions/ICO structure, all 64 Apple startup-image dimensions, distinct maskable references, real public PNG/icon responses, localized promo Open Graph/Twitter images and exclusion of startup/social images from Workbox precaching. Social cards and representative startup/maskable images were visually inspected. Actual social-network cache refresh and physical iPhone/Android home-screen/launch presentation remain platform-dependent and were not physically verified.

Readability/visual refinement: sixteen browser flows pass, adding 320/375/430px phone layouts and a 375px layout with the root text size doubled. Checks cover Swedish tab labels, action/form font sizes, stacked photo actions, long place names and no page/dialog horizontal overflow through all settings sections. The offline fixtures now wait for service-worker readiness before reloading, avoiding an installation race in the tests. Phone library/settings previews were visually inspected; spot-checked primary/muted text contrast pairs exceed 4.5:1 in both themes. Physical iPhone text rendering and outdoor viewing remain user-device checks rather than a claim of complete accessibility conformance.

Optional account discovery: a first-use browser flow verifies both clearly labelled choices, guest continuation and persistence after reload, then opening account controls from the visible Sign in action. A synchronization regression covers an edit arriving during a snapshot pull, requiring an immediate second pass rather than waiting for periodic polling.

Toast theme refinement (30 October 2026): type/document checks, production build and the existing mobile Chromium copy-feedback flow pass. Phone-size browser previews were visually checked in dark and light themes. This covers emulation, not physical-device validation.

Save destination simplification (30 October 2026): type/document checks, production build and all five library-layout Chromium flows pass. The shared save bar shows a fixed group icon and one ellipsized name, with its destination-picker interaction preserved. Existing fixtures cover 320/390px phones, 375px with doubled text, desktop, group switching and private-library isolation. Phone emulation screenshots were visually checked; physical-device feedback remains open.

Compact editor (30 October 2026): type/document checks, production build, 42 unit/data tests, 106 local workerd/D1 authorization/data-integrity checks and 63 mobile Chromium browser flows pass. The editor fixture checks the title/local status, 48px crosshair target, side-by-side photo controls at 390px, the photo disclosure in sharing, confirmation focus/Keep editing/Escape/discard, and the unchanged saved name/category after cancellation. Existing browser fixtures cover 320/375/430px layouts, doubled text, photo draft restoration, GPS refinement/review, offline saving and account/group isolation. The dark phone preview was visually inspected and the user accepted its spacing. This is browser emulation; physical-device GPS, camera and keyboard behavior remain separate checks.

Place details hierarchy and split maps (30 October 2026): type/document checks, production build, all 42 unit/data tests and all 34 Places Chromium flows pass. Responsive fixtures cover 320/375/430px phones, doubled text and a narrow desktop pane, with name-first hierarchy, smaller category, separate Saved/Accuracy rows and equal Share/Edit columns. Map fixtures verify selecting an alternative provider, remembering it after reload, and opening without opener/referrer. The working phone preview uses synthetic local GPS and was visually inspected. A sheet form-control rule initially exposed clipped dropdown text; the corrected control shows only its down chevron. Physical-device picker/map handoff remains unverified. Changes remain local; no publication was performed.

Map dropdown polish (30 October 2026): check and production build pass. Nine focused Chromium flows cover provider handoff/persistence, responsive details and light/dark open dropdowns. New checks verify themed compact options, 48px rows within the viewport, Escape dismissal and subtle focus indicators. Both open menus were visually inspected using synthetic local GPS. Physical native-picker behavior remains unverified; changes are local.

Sign-in library choice clarification (local, unpublished): English/Swedish copy now states the device-to-account copying decision, keeps originals on-device, and explains that closing signs out. Empty or deleted-only guest libraries initialize account-only access without the choice. Type/document checks, the production build and all 42 unit/data tests pass. Seven focused Chromium flows cover empty/deleted-only libraries, copying, skipping, close/sign-out, connection retry and rejecting a snapshot from another account without committing reconciliation. All 36 Places flows and seven group/copy/layout flows also pass. The actual dialog is open in an isolated working preview and its mobile screenshot was visually inspected with synthetic data. Owner feedback is pending; physical-device checks were not performed.

Editor GPS progress repair (30 October 2026): type/document checks, production build, 42 unit/data tests and 17 focused mobile Chromium GPS/editor/layout flows pass. The new fixture verifies animated loading, reduced-motion suppression, visible search/permission guidance, cancellation stopping all watches, rejection of a late callback, explicit success, and one-minute timeout/denial retaining the selected position and restoring Save changes. The pending-state phone screenshot was visually inspected. The user's stalled local in-app-browser acquisition was not reproduced with a real provider; fixture results do not establish real local-preview or physical-device location availability.

Fixed review preview (30 October 2026): the shared app review URL is http://127.0.0.1:5173/. Consolidated verified Places Vite processes on other ports without clearing any browser storage or changing the API/promo services. Live checks verify the development identity matches this checkout, repeated startup reuses the existing server, an unrelated listener on 5173 produces an explicit nonzero conflict instead of falling forward, and the preview serves the app and proxies a healthy local API. Type/document checks, 42 unit/data tests and the production build pass. The port/reuse convention is recorded in AGENTS.md and deployment documentation for concurrent work.

Automatic device-place copying (30 October 2026, local/unpublished): normal sign-in copies new guest places with categories/photos; another account on the same browser asks before copying. Stable copy IDs and transactionally stored per-account receipts prevent repeats and preserve account edits/tombstones. Guest originals remain separate. Eight new data tests cover collisions, repeat/return sign-in, skipped/approved account switches, cancellation/capacity rollback, cache loss, legacy edited/deleted copies and photos/categories. All 50 unit/data tests pass; the production build and 50 relevant browser flows pass with the transient desktop layout timeout passing on an isolated rerun. Native-auth fixtures now wait for account readiness before saving. The real App was demonstrated with isolated sample storage on the shared 5173 preview; both the header demo sign-out and actual Settings sign-out were verified. Per owner feedback, successful automatic copying has no toast. Errors and different-account decisions remain visible. Physical-device checks were not performed; no publication.

Family sharing simplification (2026-10-30): type/document checks, 53 unit/data tests, 106 real workerd/D1 checks, 15 mobile Chromium family/settings flows and the integrated build pass. Checks cover sheet close/reopen retaining the code, private/shared isolation, offline saves, member-only controls, removal, enlarged text, owner-only approval, consumed/revoked codes, rate limits, concurrent approvals, week-old pending requests without a timer, and legacy expiry rejection. The group screen and invitation sheet were visually inspected using synthetic local accounts. The shared 5173 preview was opened for human review; its cached demo account cannot generate a live code. Physical-phone acceptance remains unverified. Changes are local and unpublished.

Invitation error/retry follow-up (2026-10-30): type/document checks, integrated build and the two-account browser flow pass, including failed code creation, no cancellation control before a code exists, successful retry and singular Cancel invitation. The human-review API was restored on 5174 using 5173 as canonical origin/upstream; Invite member then displayed a real local code in the existing 5173 browser session. Local browser data was preserved. `npm run dev` now uses those preview origin settings.

Invitation sharing follow-up (2026-10-30): type/document checks, 53 unit/data tests, the integrated build and the two-account browser flow pass. Browser coverage verifies code-only copying with transient checkmark/Copied, desktop native-sharing capability, the exact complete invitation message, dismissed sharing without copying or errors, unsupported-sharing copy fallback, iPhone icon selection, retained codes on close/reopen, and 320px/200%-text layouts with at least 48px targets. Native sharing/clipboard APIs and iPhone identity are simulated in the automated flow; actual OS share sheets on PC/iPhone remain unverified. The restored 5173 preview visibly shows the code-copy box, short instruction, Share code and singular Cancel invitation. Cancel now retains the code if revocation fails and closes only on success.

Public presentation refresh (30 October 2026, local/unpublished): README and English/Swedish promo copy now describe the current Save position / Save with details flow, photos, category appearance, optional sync, independent groups, invitation codes with owner approval, backup and privacy behavior. Fresh mobile app captures use synthetic GPS and isolated sample storage; existing preview data is preserved. English/Swedish social cards embed these PNG captures. The original pin/check silhouette now uses the current forest/mint palette across icons, opaque Apple touch icons, maskable icons, favicons and all 64 launch images. Type/document checks, all 54 unit/data tests, the production build and diff whitespace checks pass. The new branding check rejects mislabeled screenshot formats before they silently disappear from generated cards. The promo publisher dry run contains exactly eight allowed files under /places/ and makes no remote connection. Desktop and compact English/Swedish promo pages, image loading, language links, both social cards and the Apple icon were inspected locally. The older app cache at 127.0.0.1:5175 was preserved; promo review uses localhost:5175, while app review remains 127.0.0.1:5173. Human feedback is pending. Physical iPhone installation/launch and social-platform cache refresh were not tested. Other UI work was changing concurrently in the shared checkout; no commit or publication was performed here.

Bottom group picker (30 October 2026, local and unpublished): tapping the destination above Save position opens the library choices upward from that indicator without scrolling to the top selector. Check and production build pass. Cached-group Chromium and WebKit touch checks pass at 320/390px, doubled text at 375px and 1280px, including positioning, selection, Escape focus return and trigger toggling. The shared 5173 preview and phone screenshot were visually inspected. Four general library layout checks pass; three existing real-account group tests could not reach their UI assertions because fixture sign-in was rejected by the already-running preview API configuration. Physical-device checks and owner feedback remain open.

Promo product-page redesign (30 October 2026, local/unpublished): owner feedback removed ownership/footer slogans, the redundant privacy sentence in the hero, inaccurate “save GPS” wording, the phone caption strip, screenshot scrollbars and tilted frame edges. The promo now uses a coordinated dark/light palette, a keyboard-operable persistent header theme switch, real localized phone and desktop imagery, product/feature/sharing/offline/install sections and an aligned responsive footer. The owner called the redesign better; decorative contour circles behind the screenshots were then removed following their feedback. The real app capture harness hides native scrollbars only in the isolated fixture and was removed afterward. Existing app data remains intact. Browser inspection confirms complete headings, no horizontal page overflow and loaded images in both languages at observed widths from 358 to 1441 CSS px, including 799/800/802 around the layout breakpoint. Footer link and license centers align. Both themes, keyboard switching, reload persistence and language-link persistence pass local browser checks. Type/document checks, all 54 unit/data tests and the integrated production build pass. New assertions cover localized desktop PNG dimensions and deny unapproved desktop upload paths. The promo dry run contains exactly ten allowed files under /places/ and makes no remote connection. Physical iPhone installation, OS rendering and external social-cache refresh remain unverified. No publication or sibling-product changes were performed.

Promo initial-viewport spacing (30 October 2026, local/unpublished): replaced the desktop hero’s large padding/minimum height with compact spacing and a viewport-height-aware screenshot stage. Browser geometry checks in English and Swedish confirm the full four-capability row is visible without scrolling at 1366×769, 1920×901 (English), 1343×672 and 802×721. English heading bounds remain inside the copy column, and neither language overflows horizontally. The 390px mobile view retains normal vertical scrolling and complete readable headings. The rebuilt promo was visually inspected; type/document and whitespace checks pass. No publication.

Release validation (30 October 2026): the owner approved the presentation refresh and requested commit, push and publication of the app and promo together. Type/document checks, 54 unit/data tests, the integrated production build, 106 isolated workerd/D1 authorization/integrity checks and the real authentication fixture pass. The browser suite passed 83 flows on its first run; the two-account family/offline flow timed out waiting for the offline GPS editor, then passed unchanged in isolation (15.9s). Chromium and WebKit bottom-destination drop-up checks pass, including enlarged text, viewport bounds, no scroll jump and focus restoration. The publication scope includes that reviewed picker improvement, refreshed branding and install images, localized social cards, README and the approved responsive product page. Physical-device GPS, installed iPhone icon/launch behavior and OS share sheets remain unverified.

Publication workflow follow-up (30 October 2026): the presentation/app refresh was committed and pushed as 97a5d32, passed GitHub CI, and the Sites deployment succeeded. At the owner’s request, routine promo deployment/rollback no longer inspect Air/root files, identify the homepage, or probe sibling routes. The publisher retains the strict Places destination allowlist, pinned SSH identity, link/type rejection, immutable staged bytes, per-file backups, atomic promotion and verification of its own SFTP/HTTPS payloads. Old protected-product baseline fields in saved journals are ignored; rollback still rejects overwriting unrelated later Places bytes. No sibling publishers were changed.

## Settings update recovery — 31 October 2026 (local, unpublished)

The update monitor now follows installation state changes, including an installation already running when monitoring starts. A manual check for a waiting release opens a native Update now / Later dialog above Settings instead of a duplicate readiness toast; Later retains the waiting update and another manual check restores the dialog. The existing draft-flush-before-activation path remains in use. Type/documentation checks, the production build and all 119 unit/data tests pass. Chromium and WebKit iPhone-sized browser flows verify modal focus, dismissal/reopening, absence of the duplicate toast and the SKIP_WAITING activation request. Browser fixtures wait for a real initial worker to activate and control the page before simulating the next waiting release; unit tests cover delayed installation, failure and listener disposal. Screenshots were visually inspected, and the owner approved the dialog flow. The shared 5173 development preview is reused; service-worker behavior is exercised against the built test app. Physical installed-iPhone updating and a real production-version transition remain unverified. No publication was performed.

Code statistics (1 November 2026): the English/Swedish promo footer links to a generated repository overview using the existing shared palette, header, footer and persistent theme. Type/document checks, all 123 unit/data tests and the integrated production build pass. Inventory fixtures cover Windows/final-newline counting and exclusion of untracked files, documentation, images and lockfiles from source totals; publisher tests reject sibling, traversal and unapproved statistics paths. The dry run contains exactly twelve Places-only files. Desktop and narrow browser views were visually inspected; light theme persists across reload, language switching and returning to the promo, with no observed horizontal overflow. These are browser checks, not physical-device checks.

Category catalog expansion (1 November 2026, local/unpublished): 12 colors and 48 icons retain existing identifiers/defaults and use the shared validation schema. Type/document checks, 135 unit/data tests, 139 real workerd/D1 API checks and the production build pass. Browser checks cover 320px/1280px light/dark picker layouts, 48px swatches, keyboard selection, save/reopen persistence, and all six new colors on live map pins in both modes; the 18 existing map scenarios also pass, including Chromium/WebKit checks. Shared 5173 preview and captured picker screenshots were visually inspected. The local 5174 backend required restart after becoming unresponsive; final appearance checks passed together afterward. Physical-device validation and owner feedback remain open. No publication was performed.

Public usage statistics (1 November 2026): implemented versioned anonymous activity and aggregate endpoints on the existing Worker/D1, with additive migration 0007. Checks and integrated production build passed. Isolated workerd/D1 statistics coverage passed for origin/body rejection, hashing, deduplication, minute coalescing, expiry, aggregate-only output, concurrent cache reuse, group/account separation, tombstone/category exclusion, empty accounts, averages and account deletion. The existing API suite passed all 139 authorization/integrity checks. Activity unit coverage includes Swedish midnight/DST, visibility/offline recovery, opt-out persistence, cross-tab opt-out, blocked/write-denied storage and request failure. The complete unit/data suite passed (135 tests at the latest full run; other work was active in this checkout).

Seven Chromium browser flows passed for the opt-out switch, English/Swedish usage pages at 390px and 1280px, theme persistence, failure states, compact card geometry, skeleton loading and reduced motion. Desktop and 390px mobile-emulated views were visually inspected with real local aggregate responses. The user requested removal of intro/header noise, smaller metrics, skeletons instead of dash placeholders, and a surface panel for expanded counting details; all were applied. The expanded panel was visually checked after the final style change. The thirteen-file Places-only promo dry run passed. Local previews remain 5173 (app) and 5175 (promo), with API on 5174. These checks use local/isolated data and browser emulation; physical-device behavior and production publication were not performed. Unrelated checkout work was preserved.

Category footer follow-up (1 November 2026, local/unpublished): create/edit category now keeps Save in a separate fixed footer while the form body scrolls below the fixed heading. Type/document checks, production build and four Chromium browser flows pass at 320px/1280px in light/dark mode. Checks confirm Save is fully visible before and after scrolling, its vertical position is unchanged, the final icon stays above the footer, and save/reopen retains appearance. Shared 5173 preview was visually inspected. Physical-device checks and owner feedback remain open.

Statistics density follow-up (1 November 2026): code-summary figures now share the compact label/value rows used by usage metrics. Card gaps are 10px; section gaps are 12–14px. Detail panels use less padding. Type/document checks and the promo production build passed; desktop and mobile-width visual checks cover the updated layout. No publication occurred.

Adaptive category scrolling (1 November 2026, local/unpublished): the normal layout scrolls only the icon grid, retaining the name, colors, Icon heading and Save. It measures available space and switches to body scrolling when fewer than two complete icon rows fit; visual-viewport resize events constrain dialog height for reduced screen space. Type/document checks, four category unit/data tests, production build and six Chromium browser scenarios pass. Browser coverage includes 320x740, 1280x740 and 320x480 in light/dark mode, keyboard selection, non-overlapping fixed Save, persistence and resizing an already-open editor between both scroll modes. Shared 5173 preview was visually inspected. Physical phone keyboards and device gestures remain unverified. No publication occurred.

Category inline appearance preview (1 November 2026, local/unpublished): Name embeds the selected icon/color in a fixed decorative slot without increasing input height or coloring its text. Type/document checks, production build and six Chromium category flows pass across normal/short phone and desktop sizes in light/dark mode. Checks cover live icon/color updates, clicking the preview area to focus Name, unchanged field height from empty to populated, normal text color, persistence and adaptive scrolling. Captured desktop picker was visually inspected; physical-device checks remain open.

Explicit No icon (1 November 2026, local/unpublished): the second picker tile saves `icon: "none"`, retains color and removes the live preview/padding and category-icon gaps without changing legacy defaults. Type/document checks, 136 unit/data tests, 139 real workerd/D1 API checks and the production build pass. Six Chromium responsive picker flows pass; the additional no-icon create/edit/save/reload flow also passes after its Settings-close locator was scoped to wait for asynchronous save completion. It covers tile size/dotted appearance, pin restoration, category editor preview, settings grid, category chips, place editor, cards and details. Backup/import and mutation coverage includes no icon. Screenshots were visually inspected; physical-device checks remain open. No publication occurred.

Delete action consistency (1 November 2026, local/unpublished): category deletion and discard confirmations now include decorative trash icons; text trash actions use 20px icons with shared spacing, while category-row controls retain 18px icons. Category-row delete controls no longer inherit muted edit-icon color and use theme danger color. Type/document checks and the final production build pass. Chromium/WebKit touch/mouse action-hierarchy checks pass across all skins in light/dark mode; category deletion layout/confirmation checks pass against the final build, with its screenshot visually inspected. Existing outlined entry and filled confirmation styles remain shared. Physical-device checks remain open; no publication occurred.

Performance and correctness release 0.1.9 (1 November 2026): type/document checks, 143 unit/data tests, the integrated production build, 148 isolated workerd/D1 authorization/integrity checks and the real authentication fixture pass. The final complete browser run passes all 261 flows with two workers, including Chromium/WebKit layouts, account/group isolation, cancellation, offline recovery, sorting and an offline reload followed by photo GPS parsing from the deferred precached chunk. New connection-lifecycle coverage verifies concurrent reuse, synchronous/asynchronous open failures, browser termination with retained data and release of a connection for another tab's upgrade. Cancelled photo reads/uploads retain retryable state. Synchronous/missing browser permission APIs and throwing background location acquisition leave the app usable.

A deterministic browser regression reproduced a false update dialog on a delayed first service-worker installation before the fix and passes afterward. Existing Chromium/WebKit manual-update and activation-message flows still pass. The shared 5173 preview was inspected without changing its saved data. Group-menu assertions now include the existing creation shortcut; the deletion/sign-in fixture waits for local deletion to commit. Earlier high-concurrency runs exposed time-sensitive browser checks; the final two-worker sweep passes without retries. Physical phones, native GPS and installed-PWA upgrade transitions were not tested.

Performance evidence: the production main JavaScript falls from 595.47 kB / 184.90 kB gzip to 520.70 kB / 158.40 kB gzip by deferring the photo GPS parser (about 14% less compressed main JavaScript; total offline precache size remains essentially unchanged). A local production React static-render benchmark with 200 categories and seven alternating samples produces identical HTML before/after, with median card-render CPU time of 119 to 41 ms for 1,000 places and 625 to 255 ms for 5,000. These Node measurements exclude browser layout and app filtering and are not physical-phone timing claims. Library filtering/sorting also reuses derived results/category indices and computes each matching distance/timestamp once per sort. No record schema, database version or server authorization change is required.

Performance and correctness release 0.1.10 (1 November 2026): type/document checks, 162 unit/data tests, 154 isolated workerd/D1 checks and the real authentication and usage-statistics fixtures pass. New adverse cases cover cancelled editor/conflict/group-copy writes, cancellation during either device-copy commit write with records/receipts rolled back together, exact in-flight preservation through 5,000-place category deletion, full-capacity device copying/retry, tombstone precedence, optional undefined versus null photo values, cancelled upload acknowledgements and image preparation, missing/cached attachments, and edits received during photo downloads. Four hundred seeded before/after comparisons produce identical complete workspace results for imports, category deletion, snapshots/conflicts and device copying.

Local synthetic performance evidence against 0.1.9: merging an unchanged snapshot of 50,000 records (5,000 live plus deletion history) falls from 13,132 to 406 ms; deleting a category used by 5,000 places falls from 759 to 62 ms; importing 5,000 places falls from 1,276 to 77 ms; first-time copying 5,000 device places falls from 119,896 to 324 ms. These are observed Node/fake-IndexedDB runs, not physical-phone timings. An isolated D1 fixture with 50,000 records reduces live-place count rows read from 50,000 to 4,801 with migration 0008; query-plan coverage verifies covering indices for both account capacities and the public live-place count. A local workerd 512 KiB asset request (including IPC and body read, median of seven warmed samples) falls from 49.34 to 5.10 ms with exact bytes retained. HEAD tests verify no payload decoding. The additive SQL index alters no records or authorization.

The final integrated production build passes all 263 browser flows with two workers and no retries. The new GPS/group-switch regression reproduces the former stale editor reopening after its private record committed; the fix retains that private record and leaves the group empty. New map coverage retains focus through unrelated pin insertion, updates labels/colours, moves markers into/out of clusters, deletes markers and changes zoom/cluster labels to Swedish. Both new regressions also pass in WebKit using deterministic GPS. Experimental runs of older Chromium account fixtures under WebKit encountered native test-position delivery and startup-readiness assumptions; those account fixtures remain Chromium coverage. The initial full sweep lacked the independent promo server; restoring it resolves all six promo failures. Final map fixture screenshots were visually inspected. The shared app preview remains 5173 and existing browser data is preserved. Physical phones, native GPS and installed-PWA upgrade transitions were not tested.

# Retry icons, 2 November 2026 (local, unpublished)

Device transfer, draft recovery, account refresh, GPS and invitation-code retry buttons now use the same decorative 20px Lucide RotateCw icon before their labels. No other retry/refresh arrow was previously used in the client. Skip for now remains text-only; conditional buttons retain their existing non-retry and pending labels.

Formatting, TypeScript, architecture/document checks and the production build pass. Ten existing focused Chromium browser regressions pass against the existing 5174 test server, covering transfer recovery (including wrong-account responses), draft read/write recovery, English/Swedish profile refresh and GPS retry. The shared 5173 preview was inspected at 390×844 using an isolated browser profile and a simulated draft-read failure. Physical-phone appearance and human feedback remain unverified. No publication is included.

# Backup and device storage clarity, 3 November 2026 (local, unpublished)

Backup settings retain their structure and outlined actions, with a shorter English/Swedish introduction, the smaller unencrypted-file note directly below Export/Import, and a divided Device storage section. Protect local data becomes Protection enabled after grant; existing grants are read when Settings opens, and declined/unsupported/failing requests remain retryable with explicit failure guidance. Import review now explicitly introduces Merge (add) versus Replace before any write; existing per-option explanations and replacement confirmation remain intact.

Formatting, TypeScript, architecture/document checks and the production build pass. The targeted storage/library suites pass 56 tests. Twelve browser checks pass across Chromium/WebKit layouts at 390px/1280px, automatic/already-granted/manual protection (including reopening Settings), declined/unsupported/error states, read-only import restrictions and loss of group access during import. All six protection cases also pass against the shared 5173 preview with isolated browser data. The mobile-emulated protection-enabled screenshot was visually inspected. The existing preview draft was preserved. Physical-device checks and owner feedback remain open; no publication was performed.

Privacy grouping (3 November 2026, local/unpublished): English/Swedish Settings now groups the existing disclosures under Location, Your places and Maps & navigation with 12px topic gaps and 4px label gaps. Share usage activity retains the browser-ID, hashing, retention and exclusion disclosure and existing switch. The browser data-loss warning replaces the shorter Backup & restore introduction. Outlined controls and footer links remain. Formatting, the full static check, all 334 unit/data tests and the production build pass. Chromium preview checks at 390px and 1280px covered localized labels, persisted activity opt-out and warning placement; mobile dark and desktop light captures were visually inspected. This is browser emulation, not physical-device validation. Human spacing feedback remains pending.

Promo privacy grouping (3 November 2026): the English/Swedish expanded Privacy section uses seven compact labelled paragraphs, preserves every existing disclosure and source-license sentence, and calls browser-ID reporting Usage activity. The overview, disclosure control and footer remain. Formatting/static checks, all 334 unit/data tests and the promo build pass. Chromium at 390px and 1280px confirms seven localized headings and no horizontal overflow; the expanded desktop capture was visually inspected. These are emulated browser checks. The owner requested promo-only deployment without an app version change.

# Compact phone library header and filtered count, 3 November 2026 (local, unpublished)

The library selector now shows the selected library's live total, or matching / total while search, category or visit filters are active. Phone libraries omit the visible duplicate heading and writable-group sharing hint, retain a screen-reader heading and read-only warnings, and place Members beside Add place. Empty groups retain Members and show zero in the selector.

Formatting, TypeScript, architecture/document checks, the production build and eleven workspace/visit unit checks pass. The nineteen focused browser scenarios cover library layout, Chromium/WebKit touch and dock selectors, group/private switching, asynchronous save isolation and visit filtering. Layout coverage includes 320–1920px widths and doubled text at 375px. The selector scenario covers empty libraries, matching/total counts, zero matches, List/Map parity, long names, 48px targets and keyboard navigation. Its old End-key expectation was corrected to include the existing final Join group with code action.

The shared 5173 preview was visually inspected with isolated Swedish sample records at phone size, including the 6 and 2 / 6 selector states. Physical-device validation and human feedback remain open. No publication is included.

# Themed group confirmations and explicit deletion, 3 November 2026 (local, unpublished)

Remove member, Make owner and Delete family library use the shared themed sheet with the affected identity/group, existing consequence warnings, initial Cancel focus, pending guards and inline retryable errors. Escape stops at the topmost sheet instead of also closing Settings. Final remove/delete actions use the filled danger hierarchy; ownership transfer uses a primary key action.

Explicit owner deletion discards the group from active and recovery metadata and removes its account-scoped records, drafts and photos, returning the selected library to Private places. Account-local discarded IDs reject stale cache/response resurrection. Empty and populated groups behave identically. External loss of membership still retains a read-only recovery copy, now with an explicitly confirmed, local-only Remove local copy action for unwanted retained copies. The deletion warning distinguishes this device's removed copy from private libraries and copies on other devices.

All 337 unit tests, 218 real workerd/D1 authorization and integrity checks, formatting, TypeScript, architecture/document checks and the production build pass. Isolated browser fixtures at the shared 5173 preview verified the three confirmations' cancellation/Escape, initial focus, scoped mutations, 403 failure/retry, pending dismissal/repeat protection and success. Owner deletion of empty and populated groups, return to Private places, absence of recovery cards after reload and removal of an existing recovery copy were verified. Unit checks retain other groups, private data and other account partitions, and cover stale cache suppression. Phone preview images use synthetic identities; no production records or physical-device validation are involved. No publication is included.

# Clear search focus, 3 November 2026

Both the inline clear icon and the no-results Clear search action now blur the search input instead of focusing it. Chromium checks at 390px on the shared 5173 preview verify that each action empties the query, restores results and leaves the input unfocused. Formatting, static checks and the production build pass. Physical iPhone keyboard behaviour remains unverified.

# Rotation touch regions and map handoff, 3 November 2026 (local, unpublished)

Sheets defensively refresh their scroll container after opening and settled width changes, without remounting form controls. Initial focus uses preventScroll. Installed Apple web apps use the current browsing context for map links, including chooser links, remembered providers, the details dropdown and directions; other platforms and ordinary tabs retain separate windows and every path retains opener/referrer protection.

Formatting, static checks, thirteen focused map-link/directions unit checks, the production build and six existing Chromium/WebKit browser regressions pass. Shared 5173 preview checks with isolated synthetic records cover repeated portrait/landscape changes both across and within the 700px breakpoint, coordinate hit testing in Chromium, actual WebKit touchscreen taps on visit status and preservation of an unfinished editor name in the same DOM input. WebKit with simulated Apple standalone mode captures all four map entry points with the expected destination, current-context target and protected link attributes; navigation is intercepted, so this does not prove native Google Maps launch or return. The phone screenshots were visually inspected. The preview API is unavailable (502), so these additional preview checks use local guest data. The reported physical-iPhone touch displacement and blank return sheet could not be reproduced in desktop emulation; both changes require owner confirmation on that device. No publication occurred.

# Editor clarity and 0.1.31 release, 3 November 2026

Add place omits the location-updated/save reminder while retaining live accuracy updates and bounded GPS refinement. Existing-place editing retains its save reminder. The editor category label now takes its content width so the selected icon/name can use the remaining row before wrapping.

The shared 5173 preview with isolated synthetic guest data verifies first selection and improved accuracy without the reminder, saved-place editing with the reminder, and Accommodation on one line at 375, 390, 430 and 1280px. At 320px it wraps without horizontal overflow. The 390px capture was visually inspected. Nine focused Chromium browser checks pass for editor updates, cancellation/denial, manual entry, deletion, offline saving and first-grant recovery. Two older denial fixtures now report a confirmed denied permission; the clock-controlled fixture advances the existing one-second grace period. Physical-device appearance, rotation and native map-app handoff remain unverified. The release includes all pending sheet-rotation and Apple installed-app map-link changes described above. Publication runs the full repository release gates against the exact clean-main commit.

# Category value alignment, 3 November 2026 (0.1.32)

The editor right-aligns the selected category icon/name group when it fits. Its explicit text span allows longer names to fill the available value column with left-aligned text, wrapping at word boundaries and breaking within an unbroken word only when necessary. Settings preference rows retain their existing layout.

Formatting and static checks pass. Isolated guest checks on the shared 5173 Chromium preview verify Accommodation and Mushrooms against the right edge, multiword wrapping with left-aligned text, and no overflow for a long unbroken category at 320, 390 and 1280px. The fitting and wrapping 390px screenshots were visually inspected. This is browser emulation, not physical-device verification. Publication runs the full release gates against the exact clean-main commit.

# Dependency security and release 0.1.33, 3 November 2026

Dependabot PR #1 updates lucide-react to 1.66.0, fake-indexeddb to 6.2.7 and Wrangler
to 4.156.0. The minimatch override updates every installed copy to 11.0.1 for
GHSA-g3hv-75wg-m249. Glob must also use 14.0.2: glob 11 silently missed wildcard
matches with minimatch 11 and produced an empty Workbox manifest during the first
candidate build. The corrected build discovers 24 application precache files
without warnings (29 entries including the PWA plugin's additional entries),
including index.html and the deferred photo GPS parser. Glob 14.0.2 also contains
the cancellation fix for GHSA-3g3m-2fjr-6pw4.

All 363 unit/data checks pass, including four dependency-security tests for bounded
pattern amplification, large-set matching and real Workbox manifest generation.
Formatting, static checks and the production build pass. Chromium browser tests
verify durable offline photos, deferred GPS parsing after offline reload and GPS
quick-save persistence. The real auth, usage and PHP mail-relay runtime suites
pass. Production-only npm audit reports zero vulnerabilities. The full audit
still flags the development-only deepmerge chain; its unexposed fixed-default
call is documented in architecture.md and alert #1 is dismissed as not used,
without claiming an upstream patch exists. Reassess it on resolver updates.

Publication uses the exact clean-main commit through the standard Sites publisher,
which repeats the release gates including real workerd/D1 authorization and data
integrity checks. Browser checks use emulation; physical devices were not tested.

Naturkartan terrain was visually checked in an isolated Chromium phone viewport with a synthetic Swedish location and real tiles. Contours, forest shading, wetland markings were visible. Country-selection tests include Swedish mainland/islands, adjacent countries, low zoom and wrapped longitude.

Route follow-up checks cover the Route/Rutt preset migration and default, retained route lines when expanding details maps, and conditional update-draft wording. Route-photo notice checks run in Chromium. Windows Playwright WebKit reports UnknownError when storing image blobs in IndexedDB, independently reproduced through the photo preparation function; physical iPhone photo storage remains a separate check.

## Groups terminology, 3 November 2026 (local, unpublished)

English and Swedish use Groups / Grupper throughout group management, invitations, ownership, leaving and deletion. README, current UI/data documentation and both promo languages match. Existing internal keys and data contracts are unchanged. All four site screenshots and both regenerated social cards were visually inspected; none contains obsolete group-feature wording, so the source imagery is retained.

Formatting, static/architecture/document checks, app and promo builds, 14 focused unit/branding checks and 29 focused browser checks pass. Browser coverage includes English/Swedish actions, Chromium/WebKit selectors, phone/desktop/enlarged-text layouts, owner deletion and ended-access recovery. The existing 5174 review API was reused through an ignored temporary test configuration; two real-account fixtures could not connect because that server lacks their native-auth fixture configuration. A broader run also found three unrelated existing Backup/Preferences assertion mismatches (device-retention action, GPS review switch and preference-row count); these were excluded from the successful focused rerun. The app on 5173 and promo on 5175 were visually reviewed and remain available for human wording feedback. Human acceptance and physical-device verification remain open. No publication was performed.

Join-request display-name handoff (3 November 2026, local/unpublished): a successful new request opens a themed Request sent sheet with optional Set/Change display name and Done. The name action opens Account & sync with Display name focused. Formatting, static checks and integrated build pass. Four focused Chromium browser cases cover English/Swedish, existing/missing names, rejected requests without a success dialog, safe initial Done focus, dismissal and reopening without resubmission, focused handoff, name saving and preserved pending requests. Localized mobile screenshots were visually inspected. Review uses the shared 5173 app preview; human feedback and physical-device validation remain open. The existing real-account browser fixture now dismisses the new success sheet before continuing; its native-auth API configuration remains unavailable on the currently running review server.

## Release 0.2.3 validation, 3 November 2026

The owner approved the Groups wording and optional display-name handoff and requested publication of all local changes. This release includes the join/create panels and four-box invitation entry, mobile save-menu icons/spacing, shared map-app icons and Naturkartan flag, map-canvas attribution anchoring, localized app/site terminology and the join-request confirmation. The stray Playwright screenshot was deleted without adding ignore rules. Synthetic preview membership remains in the local database only.

All 395 unit tests, 218 authorization/CAS/retry/recovery API checks, 70 route API/migration checks, auth/statistics runtime checks, integrated app/promo builds and the Places-only promo dry run pass. The 60-case focused browser pass completed with 58 passing and two test-selector failures; both corrected cases passed on rerun, including the real two-account photographed/offline sharing flow. The earlier native-auth fixture limitation and three stale Backup/Preferences assertions are resolved for this release. Localized settings, join-dialog, app screenshots and social cards were visually reviewed; the owner approved the join flow. Physical-device validation remains distinct and unperformed. Publication uses the exact clean-main release commit through the independent Sites and Places-only promo publishers.

## Unified library header and popup lists, 3 November 2026 (local, unpublished)

Signed-in desktop libraries now share the phone header: the selected group/private library and count appear once in the selector, Add place sits alongside populated libraries, and active groups retain a separate Members row, including empty groups. Writable sharing hints are omitted; read-only warnings and screen-reader headings remain. Desktop selector/action-row edges match the main content padding and one-/two-column maximum widths.

Save options is a themed upward button list with icons, keyboard navigation and focus restoration. Save/group choices and the closed selected-group control use 18px semibold text. Phone share/copy/place/map action lists use the same text size and 60px minimum targets. A shared nested-overlay scroll lock blocks background wheel/touch gestures and edge chaining while allowing internal horizontal/vertical scrolling and pinch zoom. Outside pointer presses dismiss group/save popups and consume their following click; the next deliberate tap works normally.

Formatting, static/architecture/document checks, integrated build and all 395 unit tests pass. Twenty-five supporting browser scenarios passed for library widths, auto-hide, draft/name handoffs and route recording; the long-group scenario exposed stale category/filter labels, which were updated. The final seven focused Chromium/WebKit checks pass, covering 320–1920px layouts, doubled text, aligned header/add/member rows, long group names, access-ended recovery, internal scrolling, edge prevention, outside-tap suppression and the next tap reaching Settings. Mobile WebKit does not expose Playwright mouse-wheel input, so WebKit touch/edge cancellation uses synthetic events; Chromium also checks real browser wheel behavior. Phone and desktop previews were visually inspected with isolated synthetic data. The shared 5173 review preview is retained. Human feedback and physical-iPhone gesture validation remain open; nothing in this follow-up is published.

Compact membership access (3 November 2026, local/unpublished): active groups show the localized member count as a muted subtitle beneath the selected group name, replacing the separate Members row. One Manage group / Hantera grupp action manages only the currently selected active group, for owners and members; changing the selected library changes its target. Private and retained read-only libraries omit this shortcut and subtitle. The action is available in the same menu from the top selector and bottom destination and preserves the existing focused Members settings route.

Formatting, static checks and integrated build pass. Seven focused Chromium/WebKit checks pass for phone/desktop/doubled-text/long-name layouts, two-tap focused management, private-library omission, access-ended recovery, scroll isolation and outside-dismissal behavior. The two-account sharing flow passes after its label/count assertions were separated to accommodate the member subtitle; owner/member access rules, photos, offline synchronization and removal remain covered. The local preview was visually reviewed at phone and desktop sizes with synthetic data, including two groups and a single management action. Human design feedback and physical-device validation remain open. No publication was performed.

Adaptive membership label and themed popup scrollbars (3 November 2026, local/unpublished): the selected group name retains 18px semibold text and its membership label retains 14px regular muted text. A measured, accessibility-hidden probe enables the inline middle-dot layout only when both complete labels fit; otherwise the member count is a second line without the separator. ResizeObserver tracks available width and measured text changes, including font loading, localized labels and enlarged text. Both group-menu placements and Save options share the existing sheet scrollbar rules: thin themed rounded thumbs, transparent tracks and hidden system arrow buttons where the browser supports styling.

Formatting, static checks and integrated build pass. Both Chromium/WebKit popup checks pass with inline/wrapped transitions, unchanged 18px/14px fonts, enlarged-text fallback, focused group management and scroll/dismissal behavior. The two group-menu placements were inspected in the shared preview; Chromium computed styles confirm an 8px scrollbar, the current muted thumb color and hidden arrow buttons. Physical-device and native overlay-scrollbar rendering remain separate from these checks. Changes remain local and unpublished.

## Release 0.2.4 review, 3 November 2026

The owner requested independent review and fixes of all pending changes followed by publication. Two independent static passes reviewed the unified library header, compact membership access, adaptive labels, custom Save options and shared overlay scrolling. The first found that a secondary-button outside press could leave a click blocker and swallow the next keyboard activation. Dismissal now handles only primary-button/touch presses; the second pass found no further actionable issues. The popup browser checks cover right-click followed by Escape and keyboard reopening. A stale long-group assertion now allows the adaptive decorative separator before the member count.

All 395 unit tests, formatting, static/architecture/document checks and the integrated build pass. The expanded browser run passed 85 of 91 scenarios initially; all six remaining cases pass after correcting stale GPS/filter labels, access-loss expectations and the right-click regression's focus setup. Coverage includes both popup engines, two-account photo/offline sharing, access loss, durable draft recovery, nested sheets, fullscreen photos, route recording and 320–1920px layouts. The shared 5173 preview was visually inspected and remains available. Publication uses the exact reviewed clean-main commit and repeats the API authorization, data-integrity and runtime release gates. Browser emulation does not establish physical-device gesture behavior.

## Picker touch scrolling, 3 November 2026

The shared overlay scroll lock allows gestures on an open customizable select's picker, whose scrolling surface is a browser pseudo-element rather than a DOM ancestor. Picker overscroll is contained where supported. This applies to selections throughout the app and leaves native system pickers unchanged.

Formatting, static checks, the integrated build, 401 unit tests and 64 focused settings/theme/popup browser tests pass. In the shared preview, mobile Chromium touch input scrolls the theme menu from its left, middle and right rows in both directions, with the sheet stationary at the menu's edges; touch scrolling also works on Settings content and category-icon buttons in a nested editor. WebKit iPhone emulation accepts synthetic touch moves on picker rows and blocks them on the background. The Pink Panther menu was visually inspected in both engines. These checks do not verify a physical iPhone gesture.
