- Digital roll printing (/job?mode=digital) is a standalone page with its own pure engine in src/lib/digital (sq-ft sell price separate from roll media cost; lengths in inches), a local working draft and owner-only cloud saves in public.digital_jobs; layout drawing and PDF are presentation-only; it never touches press/segment engines so offset costing and old saves stay unchanged.
- Colour laser / photocopy (/job?mode=laser) has its own pure engine in src/lib/laser (per-sheet one/two-side rates, books: pages→sheets, cover, binding); saves reuse digital_jobs with data.engine="laser" so trash, usage and admin export cover it automatically; never touches press/segment engines.
- geometry/bookPlan/layout feed both screen and cost PDF; fold plans use complete two-page spreads, duplex page order and width-mirrored back cells. Legacy cut/count-only mixed saves retain their old charge; unknown page identities are never shown as confirmed numbers.
- Manual spine and bleed affect cover fit; GSM spine uses the existing estimate helper. Missing legacy fields default to cut layout and zero spine/bleed.

- Book packing "repeat" steps one form per sheet (sheets/form = ceil(copies/ups)); missing packing = legacy sequential. Paper ranking is display-only until the user picks.
- bookSummary derives screen/PDF sheet counts from the selected plan; mixed sheets belong to color once, never to both count groups, so presentation cannot contradict repeat packing.

- Digital/laser layouts and previews never save to cloud; explicit saves and PDF downloads require a job/customer name and reuse savedId to avoid duplicate records.

- Digital/laser: mode snapshots, legacy upgrades, ID-free copies; layouts first, engines unchanged. data.status defaults draft; PDF finalizes/reuses ID to prevent duplicates.
- Laser sheet jobs: packing "together" (new drafts) shelf-packs items onto shared sheets; one-sided items join two-sided sheets only when the total is cheaper, never dearer than "separate"; saves without packing stay "separate" so old prices never change.
- Laser orders are a list of parts (sheet/book) plus order-level extras/profit/VAT; legacy {tab, sheet, book} saves normalize to one part with identical numbers. Layout text/PDF sizes use the user's unit via a Fmt callback.
- Digital orders are a list of parts (media + items + optional PVC/foam board pasting via pure lib/digital/board.ts, fewest boards, never worse than per-item separate) plus order extras/profit/VAT; legacy single-part drafts/saves normalize to one part with identical totals.
- Laser parts may carry own extras (and book cover extras); a part with only extras is ready and costs just those lines; a named part shows only its name. Missing fields = none, so old saves keep totals.
- Digital banner: without a roll width the page prices sq ft × customer rate only (no roll layout); the "which media wastes least" box is advice only.
