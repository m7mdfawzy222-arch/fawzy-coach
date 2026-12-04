# Fawzy Coach (rebuild at /fawzy-coach/next/) - notes and changelog

Nothing here is secret. No keys, passwords or client data. Old versions and the old app at /fawzy-coach/ are kept as rollback.

## Versions (APK files in this folder, all kept)
- 2.1 / 2.2: first APKs of the rebuild. 2.2 crashed on Google sign-in (plugin never initialised).
- 2.3: fixes the crash (GoogleAuth initialize before signIn). Opens and no longer crashes. Same signing key as every release.
- 2.4: built, not recommended (missing later fixes).
- 2.5: auto-upload of plan changes, invite-open fix (meals, carb, fat), Google picker always shown, Today card, floating add-food button, link status card, history card.
- 2.6: 2.5 plus: invite card first, long link demoted, link decoding tolerant, target 0 treated as unset, invite keeps existing local logs, redesigned history card.
- 2.7-2.14: see earlier notes below.
- 2.15: personal page "برنامجي" (own program, own meals, done ticks), meals logging fix for plan items without database fields, weight box fix for clients with no weight.
- 2.16: import file can now UPDATE existing clients and programs. A file with "update":true replaces the program days, meals, kcal/protein targets and goal of clients whose id already exists; weights, sessions, foods and measures are kept. Without the flag it still only adds new clients. Also a guard so a session without a sets array cannot break the deload card.
- 2.17: import from file is tolerant and tells you why it failed. It strips a UTF-8 BOM (the usual reason a .txt copy sent on WhatsApp read as "الملف مش سليم"), trims, and accepts extra text before/after the JSON. A file that still will not parse now shows its size, name and first characters; a JSON that is not a client file lists its keys. The More page shows the app version.
- 2.18: imported clients own their program. An import now gives a client its own copy of the imported program when the link is unambiguous, so the client page shows the program (days and exercise counts) and the edit button works on it instead of "مرتبط بقالب" plus an empty "ابنِ برنامج". The client page also lists each day with its exercise count for any linked program. Importing the same file again fills in programs for clients that already exist, without duplicates.
- 2.19: client link is compressed. The long #c= link carried the whole plan as base64: 4,000 chars for a normal client and 13,000 for one with form notes, and WhatsApp or an in-app browser can cut a URL that long, which drops the client on the coach screen. The app now sends #k=, the same plan deflated and base64url encoded: 1,086 to 2,259 chars for the same clients. The client decodes it in the browser (DecompressionStream, iOS 16.4+ / Chrome 80+); an older browser shows a clear message instead of the coach page. Also: the async decode now calls render(), so the client page actually draws after the plan is applied.
- 2.20: brand renamed from "Fawzy Coach" to "Coach Fawzy" everywhere it is shown: page title, header, landing card, client page header, the WhatsApp message text, the workout footer, the More page version line, and the Android launcher label (strings.xml). Package id, signing key and every URL are unchanged, so the APK installs over the old one and links still work.
- 2.23: warm-up vs dynamic split fixed everywhere (his note: drills are not warm-up). Template days and the "املا افتراضي" default-fill buttons now put light cardio in Warm-up ("Treadmill - 10 min (light cardio)") and the movement-prep drills (Arm Circles, Band Pull-Aparts, Scap Push-Ups, Cat-Cow, Thoracic Rotations / Leg Swings, Walking Lunges, Bodyweight Squats) in Dynamic, which was always empty before. The upper/lower default-fill buttons now actually fill the Dynamic field too (they never did). Program exercises, stretches and cardio are unchanged, and no template outside his own program carries sections. Note: programs already saved on a device (including his برنامجي copy) keep their old section layout; this changes templates/defaults only.
- 2.22: coach daily-structure tools and client done ticks. (a) The program editor now has a stretch picker: a built-in list of 23 static stretches (English names, grouped upper/lower/full body), each row is name + hold seconds + sets, saved as a plain string ("Name - 30 sec x2") so links, sync and the client page stay compatible; existing strings round-trip unchanged, including "each arm/leg/side" suffixes. (b) Cardio is structured the same way: type (with a suggestion list), duration in minutes, speed in km/h, saved as "Type: 30 min · 8 km/h"; old free-text cardio lines are kept as-is. (c) Done ticks now work for normal clients, not only the personal page: every client device initialises its ticks store, so warm-up (fixed 10 minutes), dynamic, stretches and cardio each get a "تم" checkbox that persists on the device across reloads. (d) "New client from template": the add-client form has an optional template picker (built-in templates plus saved ones); picking one builds the client's own program from it on the spot (with the weekly schedule) and lands on the client page; leaving it empty keeps the old build-it-yourself flow. Headless tests: 27 checks pass, including exact round-trip of untouched template days and tick persistence across reloads. Not tested on a device.
- 2.21: the landing page says "التطبيق ده لكوتش فوزي وعملائه" and the coach Google sign-in button only appears on the bare app URL. When the page is opened with any client link (hash present), the coach sign-in is hidden and the client guidance shows instead, so a client never sees a coach login even when a link arrives broken.
Not tested on a device: 2.3 onward (no emulator available). Web copy is tested in headless Chrome.

## How it works
- Coach = only Google account m7md.fawzy222@gmail.com. Clients never sign in with Google.
- Invite link (#j=CODE): short, single use, valid 7 days. The client device signs in anonymously, binds to the client record, then reads the plan and writes its logs.
- Long link (#c=...): carries the whole plan inside the URL. Can be thousands of characters and WhatsApp can cut it ("اللينك مش سليم"). Use the invite link instead.
- The client keeps everything in the browser (localStorage). Opening the plain URL later works. A new link is needed after switching browser/device, clearing site data, private mode, or the coach disconnecting the device.
- Coach app uploads plan changes (meals, targets, program) about 2.5 s after each change for clients that are cloud-linked, only while signed in with Google. The meal page save button reads the cloud back and shows how many meals arrived.
- Logs (weights, sessions, foods) are append-style: foods are versions of the same id, the newest version wins, delete is sticky.

## Firestore rules
- Published: coach full access, client may only update weights, sessions, foods and updated of its own doc, never targets or the plan. Logs may only grow.
- Drafted, NOT published: stricter append-only (old entries must stay identical, max 500 new entries per write). Draft file is kept outside the repo. Live test script exists. Publish only after the test passes.
- Free Spark plan only, no billing.

## Open / on hold
- Rules append-only upgrade (see above).
- API key HTTP-referrer restriction and App Check: on hold until the phone app is confirmed working. Do not enforce App Check before that.
- GitHub secret-scanning alert #1 is about the public Firebase web key. Not a secret by design. Close it after the key restriction.
- App name and logo are parked. Rejected names: Kaptin, Tamrin. Candidates: Zelzal, Haybah, Gabbar, Jabbar.

## Known issues
- Google sign-in in the APK: the cause of "nothing happens" is not confirmed. 2.5+ clears the cached account so the picker always appears.
- A client opened through the long link is not cloud-linked until it opens an invite.
- The coach's local data lives on the phone/browser it was entered in (APK and web are separate copies).

## 2026-12-01 evening: coach backup/sync + reset (APK 2.7)
- Coach backup: Firestore `coach/*` (c_<clientId>, p_<programId>, meta) readable/writable only by the coach Google account. Rule published 5:34 PM (current rules + `match /coach/{doc} { allow read, write: if isCoach(); }`). Verified by REST: anon write/read/list 403, coach write/read/list 200.
- Merge never deletes local data: remote-only clients added unless in `gone`; logs unioned; scalars latest-wins by `mod`; programs by `mod`. Safety copy (last 3) in localStorage `fc_coach_backup_*` before each merge.
- `ابدأ من جديد` button (sync/send card): downloads a clients backup file, then clears clients only (programs/libraries/settings kept). Removed ids go to `gone`.
- Cloud client docs + invites wiped on user's request after a private export (not in repo). Stricter append-only rules still NOT published (draft proposed2/3).
- Nothing was deleted from repo or APK history. Untested on a physical device.

## 2026-12-01 6 PM: logs not showing + sign-in not sticking (APK 2.8)
- Cloud check: the client's weights/sessions/foods DID reach Firestore (client push works, 1 member bound). Coach side did not show them because the live listener was only attached at app start for clients that existed then, and there was no manual pull.
- Fix: `ensureWatch()` attaches a listener for every client (also new ones, called from save(), after sign-in and on resume); the client page has "هات تسجيلات العميل دلوقتي" and pulls once on open, showing cloud vs local counts.
- Sign-in: native app now uses explicit local persistence and a silent re-login (`GoogleAuth.refresh()`) when Firebase has no session but this device signed in as coach before (flag `fc_coach_google`). Cleared by explicit sign-out. UNTESTED on a device.

## 2026-12-01 6:20 PM: workout draft, last-session reference, tap feedback (APK 2.9)
- Workout page: typed weights/reps are saved as a draft on every input (localStorage `fc_drafts`, per program+day, no expiry), restored when he comes back, cleared when the session is saved. Ignored if the coach changed that day's exercises. Flushed on back, pagehide and when the app goes to background.
- Each exercise shows a line "آخر مرة (date): 80 كجم × 10 · ..." from the newest saved session (stays until a newer session is saved). Not a grey placeholder on purpose (he misreads those as filled values).
- Tap feedback: :active pressed state, touch-action: manipulation (no 300 ms tap delay), vibrate on tap, "✓ تم" toast on weight/food/measure/session save.
- Measured headless (desktop, 300 sessions x 32 sets, 500 weights, 1500 foods, 500 KB stored): open workout 26->30 ms, back 5->3 ms, save session 16->19 ms, weight + 55->53 ms, food add 15->21 ms. Not throttled to phone speed.

## 2026-12-01 6:28 PM: progress insights (goes into APK 3.0, web only for now)
- New `insights()` / `insightsHTML()` / `bindInsights()`: last 4 weeks vs the 4 before (sessions, sets, volume), latest session vs previous (estimated strength change per common exercise), stalled exercises (3 sessions without a heavier weight), per-exercise progress chart. Shown on the client Progress tab and on the coach client page.
- Planned next: new-client-from-template, visual refresh (calm dark cool theme), design review with TEST screenshots only.

## 2026-12-01 6:35 PM: prefilled last-session values (APK 2.10)
- Workout page: weight/reps boxes are prefilled per set from the newest saved session (extra sets stay empty). Select-on-focus, teal border until edited. A saved in-progress draft takes priority. Untouched prefilled values are not stored as a draft. Pressing save without changes logs every prefilled set (all sets with weight and reps), same as typed ones. "آخر مرة" line kept.
- Known edge: sync de-duplicates sessions by date + day + exercise/set ids (not values), so two sessions the same day with identical structure collapse to one.

## 2.11 (2026-12-01 evening)
- Program days can carry warm (warm-up), dyn (dynamic stretches), stat (static stretches), cardio: arrays of text lines. Client workout page shows warm/dyn collapsed ABOVE the exercises and stat/cardio collapsed BELOW them. Empty sections are hidden. No inputs inside them, so save and drafts are unchanged.
- Coach program editor: per day "إحماء وإطالات وكارديو" block (one line per item) with fill buttons for default upper-body / leg lists (from the owner's PDF v11).
- New built-in template "Mohamed own program (PDF v11)" (TPLS id tpl-own) with its weekly schedule (Sun=Shoulders+Arms, Mon=Legs, Wed/Sat=Chest+Back, Thu=Shoulders+Arms+Light Legs, Tue/Fri rest). Applying a template with a sched now uses it.
- New-client page: button "ضيف نفسي كعميل ببرنامجي" creates client "محمد (أنا)" with that program. Only touches the local coach data, adds one client.
- Source: /downloads/workout-plan-v11-final-f5f50b06.pdf. Gold-titled exercises in the PDF = last set to failure (read from page colours; verify).

## 2.12 (2026-12-01 evening)
- exdb.js: slim list (name, primary muscle, equipment) of 876 exercises from yuhonas/free-exercise-db (Unlicense, public domain), 42 KB, loaded async. muscleOf(name) uses overrides, then name match, then the app library group.
- Insights: new card "sets per muscle, last 4 weeks".
- Fix: weight box on the client progress tab showed "undefined" when the client had no weight yet.
- Survey: skipped Chart.js/uPlot (app has own small SVG chart), ApexCharts (not clearly permissive), wger (AGPL), Dexie/idb (later if localStorage limit becomes a problem), Workbox (the APK bundles files; web sw.js missing in /next).

## 2.13
- exdb data inlined in index.html (GitHub upload renamed exdb.js to 1-exdb.js / 3-exdb.js; those two stray files are in next/ and can be deleted later with the owner's OK).
- "Add myself" also adds the meals (training-day plan from the owner's nutrition notes) and targets 2650 kcal / 200 g protein. Chicken breast raw values (120 kcal, 22.5 g protein, 2.6 g fat per 100 g) are typical USDA figures typed in by hand, not read from the app's USDA file.

## 2.14
- Personal page "برنامجي" (button at the top of the coach home). Data in coach.own only (program PDF v11, meals, targets 2650/200, weights, sessions, foods, ticks). It reuses the client workout/food/progress screens by setting the in-memory `me` to coach.own; save() never writes it to fc_client; it is not a client, is not in coach.clients/programs, and is not uploaded by the coach backup (which only sends c_/p_/meta). "المدرب" tab returns to the coach and restores the previous `me`.
- Done ticks (warm-up 10 min, stretches, cardio) per day, stored in coach.own.ticks. Only on the personal page for now.
- Removed the "add myself as client" button.

## 2.15
- Fix: "log whole meal" and single "+" on plan items did nothing when the item had no food-database fields (nm/q/u), as in the personal-page meals and the 2.13 add-myself meals (calcFood threw). New planFood(it) logs such items by their own kcal/protein/carb/fat. Totals now update; tested whole meal 641 kcal, single + 300 kcal, re-log merges.

## 2.24 (2026-12-02)
- Visual polish pass across the whole app (same palette Mohamed picked 2026-11-30: near-black/teal/burnt-orange): orange gradient on primary buttons/logo/chips/nav indicator, blurred sticky header and nav bar, deeper cards with consistent 18px radius and shadows, larger touch targets, refined typography and stat numbers. No content or feature removed.
- Built-in templates (PPL, Arnold, Bro, Upper Lower, Full Body, Anterior Posterior, Mohamed own program PDF v11) are now ALSO seeded once as real editable programs in the Programs tab (marker p.tpl; idempotent, no duplicates). He can edit days/exercises/sets/reps/notes freely; "استعادة الأصلي" button re-copies the original template into the program. The template picker still offers the untouched originals.
- Sequence-based schedule replaces the weekday calendar (his instruction 2026-12-02 ~1:20 AM): client today view shows "ترتيب التمرين" (Day 1..N in order, next workout highlighted). Next workout = day after the most recently logged program day; missed days never skip a workout. Coach program editor now shows a sequence note instead of the weekday grid. Existing c.sched data kept (unused by the new UI).
- "اتريحت النهارده" rest-day logging on the client today view (toggle, stored as me.rests dates; rest never advances the sequence). Coach sees an "أيام الراحة" card per client. rests sync via clientPush/SYNC.merge.
- Progress photos (his instruction ~1:21 AM): 4 guided angle slots (front/back/right/left) in client تقدمي tab; photos downscaled (max 768px, JPEG .72), stored in IndexedDB on the device; latest per angle pushed to the private clients/{cid} Firestore doc (same path as all client data, no rules change); coach client page shows the 4 slots with dates, tap for full view; coach accumulates photo history in his device's IndexedDB via watch/pull. No links contain photos; coachPush carries photos/rests/photoMeta through so a plan update never wipes them.

## 2.25 (2026-12-02)
- Bug: client sync failed with permission-denied. Cause: published Firestore rules let a client update only weights, sessions, foods and updated. 2.24 also wrote rests, photoMeta (clientPush) and photos (photoPush), so the whole client write was rejected (logs too). Fix in app: clientPush tries the extra fields once, on permission-denied falls back to logs only (logs sync again). Photos and rest days stay on the device until the rules allow them. Rules NOT changed; proposal sent to parent.
- Back button: every screen change and every overlay is a history entry (popstate). Back goes one step inside the app, closes an overlay first, exits only from the first (home) screen. Works in the APK WebView too (Capacitor goes back in WebView history before exiting).

## 2.26 (2026-12-02) photos in higher quality + rules update
- Firestore rules changed (published 2:10 AM, with Mohamed's go-ahead relayed 2:07 AM): clients may now also update rests (list <=1000) and photoMeta (list <=400). New subcollection clients/{cid}/photos/{front|back|right|left}: only that client's bound device creates/updates it (fields d, angle, img only; img <=700000 chars), only the coach reads/deletes. Previous rules (the version published 5:34 PM Dec 1) are kept in the Firebase console history and as a copy outside the repo (rules-backup-2026-12-02-pre-2.26.txt).
- Photos: one Firestore doc per angle (latest), shrunk to max 1440px with adaptive JPEG quality so the text stays under 650000 chars. Client doc holds only photoMeta. Coach app fetches a photo on demand when the client page opens and caches it in IndexedDB.
- Verified end to end with a TEST client against real Firestore (headless client app, REST for the coach side): invite claim, photo save, client sync, coach reads photo and photoMeta, and 6 denial checks (client read, bad id, oversize, extra field, change kcal, rests>1000). TEST docs deleted afterwards.

## 2.27 (2026-12-02)
- Back fix: the Capacitor wrapper had no native Back handler, so Android Back always closed the app. Added an OnBackPressedCallback in MainActivity that calls window.__fcBack() and only exits at the root screen.
- Dated photo sets (new set every 30 days, coach can unlock earlier, old sets viewable). Cloud rules still keep only the latest photo per angle; older sets live on the device that took them and on the coach phone cache. Rules NOT changed.
- Save photo to phone (native MediaStore bridge on Android 10+, download fallback otherwise).
- Subscriptions page (coach only): start/end per client, +30d/+3m/+6m, renew keeps history.
- Login: on open the app now tries to restore the saved coach session automatically and shows who is signed in. Root cause of the earlier re-login not confirmed; untested on a device.
- Untested: APK on a real device, iPhone/WebKit.

## 2.28 (2026-12-02)
- Firestore rules published 3:31 AM (user asked to keep every photo set): client photo docs may now be created/updated under id `YYYY-MM-DD_angle` (set start date + angle) with keys d, angle, img, s only (s = set date, must match id), img <= 700000 chars. Legacy id = angle still allowed. Coach read/delete unchanged. Nothing else changed. Backup of the previous rules text: console history ("Today 2:10 AM") and a local copy rules-backup-pre-2.28.txt (kept out of the public repo).
- Photos: each set keeps its own cloud docs; coach prefetches all sets to the phone cache.
- Programs: templates get fixed ids (no more duplicates across devices); pristine duplicates are merged away, edited ones are never touched; "Delete all programs" button (programs assigned to clients are kept) and "Restore ready-made programs".
- App is fully English with English digits. Font: Inter (embedded, OFL).
- Nutrition: P/C/F on every logged item, remaining kcal/protein/carbs/fat for the day (carbs/fat targets suggested from calories when the coach has not set them).
- Ready-made meal plans 1900-3500 kcal in steps of 100 (coach picks on the client's food plan page). Approximate, not lab-verified.
- 22 Egyptian foods added (koshary baladi, samna baladi, taameya, fiteer, mahshi, hawawshi, etc.) flagged "Approximate, not lab-verified".
- Untested: APK on a real device, iPhone/WebKit.

## 2.29 (2026-12-02)
- Arabic UI text restored (as in 2.27). Digits are English numerals (dates use ar-EG-u-nu-latn: Arabic month names, Latin digits). Units kg, kcal, g, km/h in English. Exercise names English.
- Kept from 2.28: Inter font, merged programs + delete all, macros per food and remaining macros, meal plans 1900-3500, 22 Egyptian foods (Arabic names, approximate macros), per-set cloud photos.
- Untested: APK on device, iPhone/WebKit, RTL layout only checked headless.

## 2.30 (2026-12-02)
- Ready meal plans are now two sets: regular (1400-4000 kcal, +100) and athletes keeping muscle (1400-5000 kcal, +100; high protein, weighed in grams, no tuna, no white-flour bread; oats, brown rice, sweet potato, chicken, lean beef, Greek yogurt, cottage cheese). Quantities are solved per level (within 0.6% of target kcal). P/C/F per item are approximate averages, not lab-verified.
- Body fat % field + more circumferences (waist, abdomen, chest, shoulders, neck, arm, forearm, hips, thigh, calf). Dated entries, first-to-latest progress with change, body-fat chart, history list. Coach (client page) and client (progress tab) can both log. Syncs through the existing measures log.
- Untested: APK on device, iPhone/WebKit.

## 2.31 (2026-12-02)
- Fix: progress photos added in the coach's own profile (برنامجي) were saved to the device but never linked to a photo set, so the slots stayed empty. savePhoto now receives the host profile explicitly. Orphaned photos already on the device are re-linked automatically on the next open of the own progress tab.
- Toast moved to the top, ignores touches (no longer covers buttons).
- Units: numbers followed by kg, kcal, g, cm, km/h are wrapped in LTR isolates so they read "85.65 kg" in RTL.
- Untested: APK on device, iPhone/WebKit.

## 2.32 (2026-12-02)
- New look (CSS only): circular stat tiles, gradient-ring avatars, 28px glass cards, pill buttons, floating rounded nav with circular active tab, faint concentric circles in the background. Cool navy/slate/ice-blue palette. 2.31 is the fallback (APK 1-Coach-Fawzy-2.31.apk).
- Payments (coach-only), in Subscriptions: per client price / paid / remaining, status (paid, partial, unpaid, free), payment history with undo, totals box (collected, outstanding, clients, counts per status), per-month view (clients and EGP, by payment date). Stored in c.pay on the coach's client object; coach backup /coach/* only. Never in the client cloud doc (coachPush uses a fixed field list). No rules change.
- Untested: APK on device, iPhone/WebKit.

## 2.33 (2026-12-02)
- New logo (option D: dumbbell disc over FAWZY, two rings) for launcher icon, in-app header, icon.svg; manifest color #080D14.
- All checkboxes are round ice-blue toggles (CSS only).
- Readability: muted text #A9BDCE (8.9:1 on cards, was 6.7), stronger card/input borders, secondary text 14px, tap targets 44px+, one ice-blue accent (amber/red for warnings only).
- Optional Light theme in More (default dark; saved on device in fc_theme).
- Untested: APK on device, iPhone/WebKit, light theme only checked on Home/More/Subscriptions.

## 2.34 (2026-12-02)
- Launcher icon: FAWZY text larger and clearer; ring moved outward so it no longer crosses the text. Same in the in-app header and icon.svg.
- Web: icon.svg, icon-192.png, icon-512.png, manifest.webmanifest (theme #080D14) now hosted in next/; apple-touch-icon added. (They were never in the repo before.)
- Untested: APK on device, iPhone/WebKit.

## 2.35 (2026-12-02)
- Rest timer inside the workout screen: a small stopwatch button on every set row. One tap starts the countdown for that exercise's rest (parsed from the program: "90", "2 min", "1:30", "60 s"; default 90 s). Floating card with time, progress bar, -15 s / +15 s / skip. At zero: three beeps (WebAudio, no sound file) + vibration + "rest is over" message. Timer survives scrolling and page changes in the app; it uses the clock, so it is right after the screen was off, but a locked phone may not play the sound (browser/Android limit).
- Nothing else changed. index.html is 256 KB (editor upload limit 262144): next time move CSS/JS out before adding more.
- Untested: APK on device, audible sound on a real phone (headless test checked countdown, +15, skip, end state and the beep call only), iPhone/WebKit.

## 2.36 (versionCode 46): new exercise images
- Old 45 base64 images (1-images.js, 480x480) are no longer used by /next/. New AI-generated START/END pairs (50 pairs from the exercise library) ship as lazy-loaded bundles N-ex-<group>.js (GitHub upload adds the N- prefix) (window.EXI, 480x600 JPEG q74, 2.7 MB total). Cards show START and END side by side.
- Name matching: NEWI map in index.html (app exercise name, lowercased -> manifest slug). Programs are untouched; pictures are looked up by exercise name at render time, so every client's program gets them.
- Exercises without a new pair now show no picture. Added "High-to-Low Cable Fly" to the library.
- The old app at /fawzy-coach/ and its 1-images.js are removed after the new images were verified live (approved by Mohamed).
- Flagged by the library agent for later redo: ab, ad, aci, lc, lth, rd, ote, psh, con, wl, cr, tb, dip, fbp.

## 2.37 (versionCode 47): ready-made programs
- Built-in templates rebuilt (new ids tpl-ppl2, tpl-cbl3, tpl-split5, tpl-ul4, tpl-fb3, tpl-ap4) plus Beginner Machines, Low-Impact and Kids 6-12 (bodyweight, no fixed cardio time). Every day has warm-up, dynamic stretches, static stretches and flat cardio.
- migTpl(): unassigned, unedited copies of the old templates are replaced. Copies assigned to a client or edited by the coach are never touched.

## 2.38 (published): timers
- Static stretches: each stretch with "N sec" gets a play button that counts down N seconds (both sides run twice, sets repeat). Reuses the rest-timer bar.
- Timed holds (reps containing "sec", for example Plank, Wall Sit): a stopwatch button above the set rows. "Stop and save" writes the held seconds into the next empty set box, which is saved with the session like any other value (draft saved too).
- Built-in template data and the name map moved out of index.html into tpl.js (index.html was near the 262 KB editor limit). tpl.js loads before the main script.

## 2.39 (versionCode 49): stretch pictures and ready-made meal plans
- Dynamic and static stretch lists on the workout screen show START/END pictures under each stretch that has a pair. The countdown buttons stay.
- Ready-made meal plans: the regular plan no longer has baladi bread or tuna. Breakfast bread became oats (40 g dry), dinner tuna became grilled chicken breast with boiled potato in place of the half loaf. The athlete plan already had no flour or tuna. A scan of every kcal level (1400-5000) of both sets finds no bread, pasta, tuna or flour item.
- Protein swap: under the ready-made plan chooser there is one protein selector per meal with a swappable protein (chicken or beef): chicken, lean beef, turkey, tilapia, salmon, shrimp. Quantities are refitted to the calorie target. Approximate macros.
- Meals already assigned to clients are not touched. The plans only apply when the coach presses "use this plan".

## 2.40 (vc50)
- Client food page redesigned: numbered meal cards, kcal and P/C/F tiles, per-meal quick swaps (protein, carb, fat) kept in me.swaps (non-destructive, same grams of the swapped macro). Macros approximate.
- Ready-made plans and client meals: no oats by default (brown toast, توست بني), no baladi bread/flour/pasta, tuna replaced by grilled chicken. Oats only as a swap option.
- Existing clients (coach.mig239, runs once on coach open): warm-up/dynamic/static added only where missing, never touching exercises/sets/reps; bread items to brown toast, pasta/koshary to cooked rice, tuna to chicken. Original program and meals saved in coach.bk239 per client. More page has a button to restore everyone (sets mig239.undone, no rerun).
- Untested on a real device or iPhone.

## 2.41 (vc51)
- Warm-up card now draws START/END pictures for any move matching a library name (also strips quantities like "x30s"); "Treadmill" maps to Treadmill Flat Brisk Walk.
- Pictures Mohamed flagged as wrong are hidden until corrected ones arrive (HIDEI in index.html): Overhead Triceps Extension (Cable), Low-to-High Cable Fly, Rear Delt Cable Fly, Flat Barbell Bench Press. The image data stays in the bundles, so re-enabling is deleting the name from HIDEI. Untested on a real device or iPhone.

## 2.42 (vc52): rest timer alarm
- Android APK: when a rest or stretch timer starts, the app schedules an exact alarm (AlarmManager.setAlarmClock, no exact-alarm permission needed, works in Doze and with the screen off). At the end time, if the app is not on screen, a high-priority notification plays the phone's alarm sound on the alarm volume stream with vibration. If the app is open, the page plays its own (now louder, 5 pulses) sound instead. Android 13+ asks for the notifications permission the first time a timer starts. Code: RestAlarmReceiver.java, MainActivity.restSet/restCancel, JS rtNat().
- Limits: follows the phone's alarm volume and Do Not Disturb. A stretch queue (second side) does not auto-start while the screen is off; it starts when the app is opened. Web/iPhone version: no native alarm, sound only while the page is open. Untested on a real device.

## 2.43-A2 (vc66-75): A2 line, published on the live client link
- Look: warm black/brown, lifted backgrounds (page #14100c, cards #1d1611), orange #FF6B1A; set table clearly visible; timer orange; coach notes wrapped in bdi; dark exercise photos (2-dark-set.js in next/, HIDEI still hides the flagged ones).
- Editor: exercise-name suggestions are a custom opaque list (the native datalist popup was see-through and overlapped the sets/reps fields on the phone); exercises reorder with up/down buttons (swap keeps sets/reps/rest/note; sync() runs first so typed edits survive the move).
- Backup: downloadable backup file + restore from file (v73), and import from pasted code/link (v74) for WhatsApp where file picking is awkward.
- Mostafa: program made identical to Mohamed's own; old kept unassigned as p-mostafa-nasr.
- Sync: the page loads 13-sync-p.js (patched: verified-Google coach check, invite used/expiry checks, 3.2s push pacing, photo date/angle validation). Same Firebase project, same collections, no rules change.
- Published on the live client link /next/ on 2026-12-03: next/index.html is now the A2 build (was 2.42). 2.42 kept as next/archive-2.42-index.html and as a runnable copy at /next-242/1-rollback-242-index.html. Rollback = rename archive-2.42-index.html back to index.html (exact 2.42 bytes md5 c58ee28d43507abded3b8efa88149dfb).
- APK: next/1-Coach-Fawzy-2.43-A2-v75.apk (vc75, app id app.fawzycoach.coach, same signing identity as all A2 builds). Installs over the old app; never uninstall first.
- Untested on a real device and iPhone/WebKit; Google sign-in untested in the v75 build.

## 2.44 (vc76): second-round fixes

- Sessions saved twice in one day no longer collide. Each save stamps its own time into the session key: the page writes the sets with `t: Date.now()` and the sync module appends `#<t>` to `skey`. Sessions saved by older builds keep their existing key and are not touched. Side effect: editing a set that already synced arrives as a new entry, so the coach sees the corrected numbers instead of the old ones.
- P14 (cloud backup could stop halfway): the size test now counts UTF-8 bytes (Firestore's limit is 1 MiB of bytes, and Arabic is 2 bytes per character), and a doc that is too big is skipped by itself instead of aborting the loop, so the clients after it, the programs and `meta` still upload.
- P15 (safety copy could fill the device): the old backup copies are pruned before the new copy is written, so a full device cannot keep old copies and drop the live data.
- P16 (`store.get` returned stale data): `get` returns the in-memory value after a failed write, and `mem` is cleared once a write lands.
- P17 (last unescaped client-controlled values in the coach UI): the client card weight and last-workout line and the food rows are escaped, and the photo file name is validated (`YYYY-MM-DD` date, angle front/back/right/left) before it reaches the native save plugin.
- P19 (cryptic size error for clients): a client doc that reaches the limit now fails with a named `client-doc-full` error instead of `invalid-argument`, and the client sees an Arabic message telling them to ask the coach for an archive.
- P20: the refresh button gives up after about 20 seconds instead of spinning forever.
- P21: the photo fallback writes the legacy photo doc only when it does not exist yet, so it cannot overwrite an older one.
- Not in this build: P18 (two coach devices can overwrite each other's backup) is written and tested but held until Mohamed gives an explicit OK. P22 (a shared phone can lose the previous client's unsynced logs) is skipped because it needs a two-step claim flow.
- No Firestore rules changes in this build.
- APK: next/1-2-Coach-Fawzy-2.44-v76.apk (vc76, 8,002,026 bytes, md5 be5f9dc6395f9c067aa54ed317725500, same signing identity as v75). Installs over v75; never uninstall first. Web twin: next/index.html and next/13-sync-p.js. 2.43 is kept as next/archive-2.43-index.html and next/archive-2.43-sync-p.js for rollback.
- Upload note: the first upload of this APK landed in the repo as a 2-byte placeholder, so the phone said "problem parsing the package". The file was deleted and re-uploaded; the served copy is now 8,002,026 bytes and byte-identical to the signed build.
- Untested on a real device and on iPhone/WebKit.


## 2.45 / 2.46 (v77, v78) - client username/password login (LAB backend only)
- Client logs in with username + password (min 10 chars). Coach stays on Google. Invite-link path unchanged.
- Backend for client login = LAB project fawzy-coach-lab ONLY. Live project and its rules were not touched. Nothing sent to clients.
- v77 superseded by v78 after security review: APPVER bumped to 2.46, password min 10 on both lab page and app, photos hidden for lab clients (they called the production photo function), lab page no longer auto-creates the coach account (create it once by hand in Firebase Auth), lockout text now honest (60s speed bump on the device, not an account lockout).
- Lab rules: members/{uid} binding required (invite based create), clients get/update gated by isMember. A client who changes displayName reads nothing.
- Known: lab coach account coach@lab.fawzycoach.app must be created deliberately first, otherwise anyone could sign up that email in the lab project. Turn off self sign-up in lab Auth once clients are created from the lab page.
- LESSON: renaming a binary (APK) in GitHub's web editor empties it to 2 bytes (v76 failure). Keep the prefixed upload name (3-7-Coach-Fawzy-2.46-v78.apk). Always verify served bytes with sha256.
- Rollback: next/archive-2.45-index.html (v77 page), archive-2.44-index.html / archive-2.44-sync-p.js (v76). Old APKs kept.
- Untested: APKs on a real phone, iPhone/WebKit.

## 2.47 (v79)
- Photos for lab clients: guarded in three places (savePhoto early return, photoPush call needs !me.lab, SYNC.photoPush throws lab-no-photos while a lab session is signed in). Reviewer passed this path.
- TODO next build: call SYNC.lab.signOut() in tryClaim before the production client record is set. Without it, a device used as a lab client that later claims a real invite keeps the lab session and photoPush would throw.
- Lab write rules need the production hardening (append-only logs, entry caps, img/photoMeta/rests validation) before any real use.
- Files: next/3-8-Coach-Fawzy-2.47-v79.apk (keep the prefixed upload name, never rename an APK in the web editor). Rollback: archive-2.46-index.html / archive-2.46-sync-p.js.

## 2.48 (v80) - coach creates client username/password inside the app (LAB project only)
- Client page (coach only) has a card "دخول العميل بيوزرنيم وباسورد". It opens a sheet: create, reset (unbind devices + new login), revoke devices.
- Uses the LAB project only. The coach types the lab coach password (coach@lab.fawzycoach.app) each time. It is used for one sign-in on a throw-away auth instance, then cleared. The client password is typed or generated (12 chars, crypto random) and shown once. Nothing is stored or logged.
- Copies name, targets, program and meals to lab clients/lab-<id> (no logs, no photos). Use TEST clients only: lab self sign-up is open and the lab write rules are not production-hardened.
- Binding uses the invite-claim batch (same as the lab page). Old auth users cannot be deleted from a client SDK, so reset unbinds them (no reads) and picks a new username if needed.
- tryClaim now calls SYNC.lab.signOut() before the production client record is set.
- Untested on a phone. The create/reset/revoke path was NOT run end to end because the lab coach account did not exist yet (UI and the lab sign-in error path were smoke tested in a browser).
- Rollback: archive-2.47-index.html / archive-2.47-sync-p.js (v79).

## 2.49 (v81) - reviewer fixes for the coach-side login (LAB only). v80 is superseded: do not use it.
- create now sends the real program (progFor(c)), built in the page and passed to SYNC.labCoach as data. v80 sent c.prog, which is never set, so the client got no program.
- reset order: refresh the lab client doc, create the NEW login first, then delete every other member doc (all except the new uid). A failure never leaves the client with no binding.
- reset refreshes the lab client doc with the same body as create before making the login.
- revoke wording: it disconnects devices but does not delete the Auth account.
- Still untested end to end (lab coach account not created yet) and on a phone.
- Rollback: archive-2.48-index.html / archive-2.48-sync-p.js (v80), archive-2.47-* (v79).

## 2.50 (v82) - update client button + client refresh (LAB only)
- Why: program, meals and targets were copied to the lab client doc only at create/reset. Edits on the coach side never reached the client. That was a missing feature, not a client-path bug.
- Coach sheet: new button "حدّث بيانات العميل". Needs the lab coach password (typed, used once, not stored). SYNC.labCoach.update writes name, targets, program and meals only. It never touches logs, photos or logins. It fails with a clear message if the lab client does not exist.
- Client: open and resume already ran clientSync (it reads the lab doc and applies prog/meals/targets). v82 now also re-renders and shows a toast when that data changed, unless the client is typing in a field.
- Rollback: archive-2.49-index.html / archive-2.49-sync-p.js (v81).
- Untested end to end on a phone. Needs a real lab coach login to try the update button.
