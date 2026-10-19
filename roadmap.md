# Roadmap

## Current: language switching
- [x] Translate Account/PIN and missed fixed labels on member/admin pages; preserve user text and calculations.
- [x] Verified signed-in English/Bangla switching, unchanged Bengali input and member/admin page coverage; public bilingual subtitles and editable quotation terms retained.

## Current: Home work icons and job entry
- [x] Replace four work-list shortcuts with one green Job link; restore Home-only multicolour icons, keeping Job unchanged.
- [x] Bengali/English light/dark Home at 320/390/1280px checked with no overflow or runtime errors; signed-out gate, login return and authenticated Job navigation verified; preview build OK.

## Current: approved menus, work sequence, support requests and digital orders
- [x] Shared Home/Job work sequence and icon colors, desktop menus and larger shortcuts.
- [x] Password support requests with owner/admin permissions and audited resolution.
- [x] Independent digital orders and layout-before-cost presentation, legacy drafts preserved.
- [x] Authenticated desktop/mobile flows and rule tests.

## Current: media compression and simple navigation
- [x] Quality-first image preparation and private note/order video compression, preview and download; sample image 86% smaller, video 22% smaller, stored video fully decoded with audio.
- [x] Desktop navigation, shared Job shortcuts, combined policies and page-specific supplied OG image.
- [x] Rule tests, authenticated image/video read-back/download, unsigned access denial and 320/390/1280px width checks.
- [ ] In-browser MP4 playback confirmation: sandbox Chromium lacks H.264 support (both original and compressed samples fail); requires a browser with MP4 playback support.

## Current: shop-friendly laser and blank navigation
- [x] Remove redundant laser controls; reorganize book information, selected-plan screen/PDF counts and fit errors without changing pricing.
- [x] Keep the Job blank pad prominent on Home/Job and accessible from Saved Work; hide Box filter with legacy URLs showing All and record reopen mapping untouched.
- [x] Rule regressions pass; authenticated 32-page cut simplex/duplex and folded sections, PDF preview with zero cloud writes, Home/Saved Work blank links and 320/390/1280 widths checked with no runtime errors; preview build OK. Existing laser/box record reopen was not exercised because no matching records were available in this session; legacy engine/order tests pass.

## Current: mobile settings, home and explicit saves
- [x] Repair mobile settings; inspect 17 primary pages/modes at 320/360/384/390/430/1280px, with no offscreen controls or runtime errors after fixes.
- [x] Home blank/saved shortcuts, clean sign-in contact and menu version; Bengali screenshots and blank sign-in gate verified.
- [x] Explicit saves/PDF reuse without layout/preview autosaves; five approved records verified in trash. Laser save/PDF/list reopen and repeated banner PDF checked; temporary test saves trashed.
- [x] Four-public-page sitemap and rule tests checked; latest preview build OK. Existing sunprinting.lovable.app hostname unchanged; final publishing-domain match remains unverified until publication.

## Current: Home disclaimer
- [x] Add bilingual, scrollable notice with delayed opening and explicit entry acceptance scoped to the browser session.
- [x] Rule tests and controlled-clock delay pass; 320/390/607/1280px notice, scroll, entry, Escape/outside blocking, return/reload suppression and fresh-tab reopening verified in light/dark with no runtime errors; preview build OK.

## Current: Bengali SEO and public home
- [x] Restrict public content to four pages; preserve calculator modes after sign-in.
- [x] Bilingual metadata, bounded admin editor and keyword defaults; private pages excluded from indexing and sitemap.
- [x] Subscription contact; banner/laser home links and three-column mobile work cards.
- [x] Rule tests and preview build pass; anonymous gates, authenticated banner/laser home links, admin SEO save/reopen and 320/390/588/1280px layouts verified without runtime errors.

## Current: saved-work filters, bill separators and admin/laser presentation
- [x] Keep every saved-work category visible, including empty categories; source-specific reopen logic unchanged.
- [x] Strengthen full-width bill PDF row separators; three-product and four-page long-description PDFs visually checked with bounded signature.
- [x] Return from admin to the previous work page, add embedded My Account, and compact member filters; real member counts read back.
- [x] Align laser order width and move layouts before detailed pricing, with save/PDF last.
- [x] Authenticated desktop/mobile admin return, reload and browser Back verified; laser cloud save/reopen and cost-PDF verified, test saves trashed. All category chips and 384px no-overflow verified; navigation/account, PDF geometry, laser orders and engine regressions pass; preview build OK. Other source-specific reopen branches were unchanged, not individually re-saved in this turn.

## Current: settings, laser presentation and bill PDFs
- [x] Classify Settings into offset, digital media and laser/photocopy without changing stored rates.
- [x] Make laser layouts readable and put save/PDF actions last.
- [x] Put bill description first; secondary weight, bounded signature and safe PDF pagination.
- [x] Verified mobile/desktop sections and no overflow, authenticated laser save/reopen, book cost PDF, wide/tall signature PDFs and six-page long-content bill; regression tests and preview build passed.

## Current: laser layouts and orders
- [x] Shared sheet/book/cover plans, fold/cut page numbering and spine-aware costing with regression tests.
- [x] End-of-page dimensioned layouts, independent laser order tabs and legacy draft/save preservation.
- [x] Matching cost PDF layouts and bill dimensions; authenticated save/open/PDF/bill and mobile checks passed.

## Current: digital print (sq ft) mode
- [x] Square-foot engine with inch/ft input, roll nesting, start/side/gap waste, joints, roll-width comparison; tests pass.
- [x] Cloud save/open/delete, customer PDF and cost PDF, roll layout drawing, single "add another job" button.
- [x] New Job card, media list in Settings with market sample rates, quotation hand-off and copy-to-WhatsApp; mobile checked.

## Current: restore market rates design
- [x] Restore earlier colorful bordered market-rate sections without changing prices or copy behavior; authenticated page screenshot checked, copy controls present, no runtime errors, preview build OK.

## Current: admin members and market rates cleanup
- [x] Reorganize member list/detail, URL filters and separate missing payment records from explicit arrears.
- [x] Add protected arrears fields, database pagination, atomic renewal/history and market publication.
- [x] Clarify market history, connection/cache states, sections/search and per-sheet prices.
- [x] Run rule tests and authenticated desktop/mobile read-back checks (member save, market copy/settings read-back, unchanged market publication); latest preview build OK.

- [x] Admin: provisioning, non-admin denial, role escalation denial and hold/reactivation tested with synthetic accounts.
- [ ] Admin: user details, customer work and profile/password change tested; recovery email-link end-to-end needs owner mailbox confirmation.
- [x] Admin: cloud-managed banners, customers, videos and FAQs; separate desktop/mobile uploads and thumbnail controls.
- [ ] Admin: authenticated flows, mobile layout and video reorder/navigation tested; private audio requires a test recording.

- [x] Fix dark Home text contrast; add own-quotation 30-day recycle bin, restore/permanent delete/empty, and daily expiry cleanup.
- [x] Add mobile/desktop recycle-bin navigation and a memory-usage coming-soon page; verify authenticated flows.

- [x] Restore the previous purple/pink theme and add the About, Contact, Terms, Refund, Account-coming-soon pages and shop-friendly mobile navigation.
- [x] Expand Home with promotional slides, work links, benefits, customer showcase, FAQ, CTA, and a full desktop footer while preserving mobile navigation.
- [x] Match REAL PRINTINGSUN more closely across Home banners, feature/customer/video-FAQ sections, social/WhatsApp/footer controls, and dark About/Terms pages.
- [x] Remove the news ticker and final Home CTA, widen the banner slider, keep the three mobile benefit cards in one row, limit the mobile footer to Home, restore the white-backed PressForma logo/favicon, and restyle Contact/Refund as dark information pages.
- [x] Standardize every app, quotation/PDF and browser icon on the user-supplied blue-ring PressForma logo; keep all four Home trust points in one mobile row.

- [x] Fix the Notebook/Diary mobile pages/leaves selector and number input so both remain tappable and editable; offer direct entry when book order controls the total.

- [x] Auto Gang: add a per-product copy button that duplicates all product details and own costs into an independent row.

- [x] Separate 8/16-page same-plate B2B and 8+8/16+16 Jury with matching fit, costs, diagrams, saves, and PDFs; preserve legacy saves.

- [ ] Add separate 4-page bi-fold and 8-page brochure guides with correct page order on screen and PDF.

- [x] Upgrade private Notes with cloud-backed custom groups, voice recording/upload, rich note actions, and a gesture-capable image viewer with share/download.

- [x] Remove the redundant "Saved layouts" button and its inline picker from Auto Gang; leave the main saved-quotes access and calculation intact.

- [x] Magazine step 5: show plate counts, real impressions, billable plate-thousands, editable rates, and subtotals for each selected machine; verify mixed-machine/mobile display.

- [x] Keep reset inside the current work type and active order; clarify the back-to-work-types button at the top and end.
- [x] Add a freely editable percentage after profit to selling-price displays across work types, without changing printing costs.
- [x] Remove Magazine's duplicate title/copy box, use the top job title, and place copies alongside page details in step 1.

- [x] Restore the deeper purple/pink palette, strengthen borders, and add distinctly colored per-order rough blank pads in every work type without including them in priced totals or quotations.

- [x] Auto Gang: make the add-print-part button create an independent editable print part, retain it on reopen, and include its cost in total/save/PDF without changing the original gang plan.

- [x] Put the print part first in the many-jobs add list and part tabs, including older orders.
- [x] Make Auto Gang's print/material/cost part selector and add area match the Job sections, keeping its existing print plan as the primary part.

- [x] Rename Job parts and expose print, non-print material cutting, and extra-cost parts in the single, many, and auto sections; add non-print material cutting to Magazine with combined totals and PDF.

- [x] Job: separate part selection from add/copy controls and increase spacing between work and paper-machine steps

- [x] Gang auto: show only total pieces, convert old book × page saves and pasted orders without losing counts

- [x] Gang layout: compare straight and 90° arrangements in manual and automatic plans; clarify custom dimensions and verify front/back diagrams

- [x] Verify back-to-back and work-and-turn plate/pass rules
- [x] Correct mode-aware product, paper, plate, and printing calculations
- [x] Show the 1A/1B two-pass layouts clearly
- [x] Add method and press-pass details to the PDF
- [x] Verify example calculations and browser output- [x] Work & turn: never pick a piece that can't hold A + B (was showing 0 pcs)
- [x] Colors asked right under print sides; plate count shown on each method button
- [x] Magazine phase 1: auto machine comparison (GTO/Demai/Double Demai), per-machine rates
- [x] Magazine phase 2: mixed machines in one book (e.g. 16-page formas on a big press, 4-page remainder on GTO)
- [x] Magazine phase 3: copy hints, machine in PDF per forma, legacy saves
- [x] Gang auto: order list, paste text, auto groups + cheapest machine per group, alternatives
- [x] Gang auto: PDF preview/download + draft/final cloud save; manual edit (move jobs, ups +/-)
- [x] Gang auto: show separate width and length inputs for each job while retaining A-series shortcuts and old saved sizes
- [x] Gang: blank-rate machines skipped, smaller machine on tie, min impressions, two-side B2B/WT in auto + manual + PDF
- [x] Two-side: WT print charge = plates × per-plate (sheets×2) blocks (Job + Gang); gang two-side groups use fixed paired grid, A next to B
- [x] Gang old manual section: single/B2B/WT buttons, auto plates & print count, paired front/back pictures
- [x] Gang manual: choose layouts without drag-and-drop (orientation buttons, tap-to-turn, alternatives, reset)
- [x] Show the same clear sheet, cutting, press-run and cost summary in Job, Magazine, Gang auto and Gang manual
- [x] Printing charge per colour per 1000 (under 1000 = 1000) in Job, Gang manual/auto, Magazine + PDFs; tests with shop examples

## Cleanup (shop-friendly)
- [x] Gang automatic and manual: give numbered sections more breathing room, separate crowded inputs and summaries, and offer A-series size selection in manual jobs without changing saved calculations
- [x] Gang manual: 4 numbered steps, machine buttons, item cards, editable price list at end
- [x] Job page: same 4-step cleanup + editable price list at end (shared StepUI)
- [x] Magazine: same cleanup + forma options (all 4 / all 8 / mixed) and odd/non-4 page warning with nearest suggestion
- [x] Magazine: remove invalid 32-page forma; show real 4/8/16 page pairs, head direction and 16-page back-to-back / 8+8 jury choice on screen and PDF
- [x] Job leaflet guide: flat/bi-fold/tri-fold, roll/Z panel sizing, front/back fold marks and matching PDF without changing costing
- [x] Job step 2: paper and machine pickers in large bordered cards
- [x] Auto Gang: sheet picture on the left, info on the right; big total strip at the end
- [x] Gang manual: replace duplicate machine suggestion strip with directly editable settings-backed machine cards and custom machine; display numeric labels with English digits across app/PDF while preserving Bengali-digit input parsing
- [x] Gang manual: optionally fill leftover sheet space with real surplus cells, show exact extra pieces without claiming fewer press sheets, and preserve ordered-only saves

- [x] Phase 1: Job "many jobs on one sheet" part (gang inside Job)
- [x] Phase 2: gang part in Job save/open, Job PDF, per-job quotation lines helper; menu "Auto gang"
- [x] Remove manual section from old Gang page (waits for user OK)
- [x] Job page three-way classification (?mode=single|many|auto|blank): একক জব / এক শিটে অনেক কাজ / অটো গ্যাং inside /job, saved layouts moved from /gang
- [x] /gang redirects to /job?mode=auto; "গ্যাং (অটো)" menu entry removed
- [x] Job + manual gang all-in-one: manual section removed from Gang page, old manual saves open as Job gang part, menu "গ্যাং (অটো)", quotation button sends per-job lines
- [x] Job page simplified layout: order tabs on top, step 1 job info (customer/name/copies in one box), step 2 work-type cards, step 3 calculate
- [x] Job order tabs are per-mode: each work type (single/many/auto/magazine/blank) shows only its own orders; switching a type opens that type's last-used order via openMode — types never mix
- [x] Job: optional lamination/foil/extra-cost boxes folded under "আরও অপশন" in the print part; "আগের সেভ খুলুন" opens a picker that loads the saved quote as a new order tab; verified in browser on desktop and mobile (no sideways scroll)
- [x] Trim-to-machine ("ছেঁটে নেওয়া") for Auto Gang (Single Job, Many-on-one-sheet, Magazine, Diary done)
- [x] Simpler trim wording: polar-cutter line plus a paper-cost note, on screen and in PDFs; verified in browser in Bangla and English
- [x] Diary inner artwork: distinguish same, facing pair, 2/3/4 repeat, book sections, and unique/page-numbered designs in costing, layouts, saves, PDFs, and quotations.
- [x] Give Manual and Auto Gang clearly separated numbered, color-matched job cards and matching mobile-friendly per-job price cards without changing calculations.
- [x] Make Desk Calendar layout a simple month-by-month press-batch list with exact machine-sheet runs and mobile-friendly cards.

- [x] Audit Magazine, Notebook/Diary, Wall Calendar and Desk Calendar layouts, instructions, calculations and PDFs across broad job matrices; fix confirmed regressions and verify desktop/mobile output.
- [x] Settings: small optional "সর্বনিম্ন কাগজ" W×H inputs per machine (same style as other fields, no highlight); blank = half machine size; feeds Single Job cutting via engine minPieceW/H.
- [x] Universal cost box (own description, Settings cost list, fixed/piece/sheet/area/setup+run) in every work type
- [x] Measurement unit switch (inch default / cm / mm) — done: units.ts inch-canonical + readUnit(), UnitInput/UnitToggle in all size fields, settings/diagrams/PDFs (job, gang, magazine) converted; 9 engine tests + tsgo pass
- [x] Custom page-list mode: notebook book-order parts carry own colours/design (custom book)
- [x] Job single-side mixed fill (straight rows + turned strip in leftover space)
- [x] Gang "same back for all" option (count shared back once)
- [x] Top-3 comparison box (cut · method · machine → sheets, plates, total)

- [x] Unify cutting rules: Job and Gang now share one cut-candidate list and min-feed rule (cutCandidates in press/engine.ts), so one product gives the same plan on both pages; gang respects settings min W/H. Parity test added.
- [x] Shared all-job cost box (universal 4-box) in Manual + Auto Gang, split across products, in totals/save/PDF; legacy lines unchanged.
- [x] Desk calendar: show repeated real designs instead of false blanks on the final partial plate, and compare mixed-machine plans for contiguous sheet groups.
- [x] Notebook section designs: named page ranges with A/B/C order and exact unequal-range costing, preserving legacy saves.
- [x] Magazine: remove print-method buttons; app compares B2B/Jury per forma on every machine and picks the cheapest
- [x] Magazine same-plate B2B: show a full 8-page 4×2 or 16-page 4×4 plate and its turned second pass on screen/PDF, never two half-empty plates.
- [x] Notebook/Diary full custom book, phase 1: one reading-order list with design identity/reuse, colours, legacy conversion, and mobile controls.
- [x] Notebook/Diary full custom book, phase 2: each paper's sheet size/rate in the same flow; verify mixed-paper/machine screen and PDF output.

## Current: pre-publish security + SEO
- [x] Closed open storage read rules; security scan clean except intended public SEO read.
- [x] Public home/info/11 calculator intro pages with own title/description/keywords; private pages noindex; sitemap/robots; JSON-LD; production build strips console and source maps.

## Current: classified trash, units and simple saves
- [x] Shared saved-work/trash classification and notes groups; note, folder, laser and banner restore flows verified.
- [x] Unit selectors and legacy-safe dimension display in all requested modes; mm/cm/inch input round trips verified.
- [x] Laser/banner Draft/Final/customer PDF; stable machine settings disclosure.
- [x] Rule tests and authenticated mobile/desktop verification.
- [x] Mobile hang: Auto Layout calculation moved to background, waits for typing pause, repeats reused; results verified identical. Magazine measured (300 pages ~0.15s/machine) — left unchanged.
