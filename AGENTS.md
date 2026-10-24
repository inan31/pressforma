- /job owns all modes; /gang redirects to auto; gang packing stays separate from Job costing.
- Before Magazine/Diary edits, read src/lib/{magazine,diary}/AGENTS.md.
- Job orders/landing/gang/box/paste: read src/lib/job/AGENTS.md. Subdirectories have AGENTS.md; read before edits.
- Job work-and-turn uses equal A/B cells on one plate; an odd cell stays blank, excluded from yield, but both sides still need two press passes.
- Printing charge everywhere = plates × printBlocks(per-plate sheets, min 1000) × rate via printBlocks/printCharge in src/lib/press/sides.ts; only the 1000-block count may be overridden (old free multipliers printCount/impressions are ignored).
- Spine: no pricing.
- Presets use settings/presets.ts and magazine/machines.ts, edited on /settings; PresetSelect/PlatePick only fill editable W×H/price inputs, never settings/engines. "নিজের মাপ/দাম" clears inputs.
- English digits everywhere; inputs refuse Bengali digits, legacy parses. Cutting tool: PaperCutting.
- Selling percentages affect only presentation: profit on cost, VAT/extra on post-profit price; engines exclude them, PDFs distinguish selling price.
- Rough blank calculations are order-scoped RoughParts drafts (Job, Auto Gang, Magazine), never priced segments, so they stay out of totals, saves and PDFs.

- Paper presets: sheet price = price/qty; legacy ream/sheet = 500/1.
- Cutting fit: enabled machines, 3mm bleed, 10mm gripper.
- autoTx: full strings first; user text uses data-no-tx.

- Job uses page links and saved/settings shortcuts, no autosave.
- Orders are task-only: products in `shop_orders.items` (note, photos, localStorage step list); money tables hidden. Staff use dated `party_notes` + printable history.
- Groups: Parties localStorage/group_label; Notes cloud groups. Shared media preparation reviews sizes; cancellable lazy ffmpeg handles video. MP4 in image_path/order images uses private work-videos; other media retains old buckets.
- Diary ordered parts own page/leaf count, paper, colours and artwork; old unequal colours stay explicit and design IDs control reuse.
- Job, Magazine and Gang share ProductionSummary/StepUI; Manual/Auto Gang share ProductLegendCard and JobPriceList for numbered entries/prices; presentation never changes math.
- Info never changes costing/terms; refund redirects to combined policy fragment; Home uses enabled home-content; private URLs are signed; admin-control checks server roles.
- Account access is manual (status + optional subscription dates); account_is_active() guards only writes via restrictive RLS, so paused users keep read access. UI: readOnlyRules allow-list + ReadOnlyZone blocks edit taps (safe buttons use data-ro-ok).
- Public visuals follow REAL PRINTINGSUN; logo/icons keep white circles; dark surfaces use invariant light tokens for contrast.

- Trash: owner RPCs/server deleted_at; active reads/updates exclude it; expiry leaves orders/media. Saved Work/bin share savedWork taxonomy and subtype metadata for parity.
- SEO_PAGES supplies editable metadata; only PUBLIC_PAGES is indexable to protect shop data.
- Backup: lib/backup.ts builds folder-wise ZIPs (Notepad .txt + media + restore JSON, no CSV) for notes/orders/staff/memos only, never layout calculations; admins use audited admin-control backup-data/backup-links via the same builder, so formats stay identical.
- Admin uses database-paginated admin_members_list, atomic admin_save_member and request-idempotent admin_extend_membership; MemberDetail separates editing, payments and work. URL filters preserve list position.
- Central uses atomic, concurrency-checked admin_publish_market plus history. Members explicitly copy independent own presets; auto-merge is retired. Cache survives offline/expiry; grouped legacy costs stay intact.
- Digital roll and colour laser rules live in src/lib/laser/AGENTS.md.
- Home/Job share workTypes order.
- Account support is owner-scoped with one pending request; admin-only resolve RPC audits actions and never handles passwords.

- Settings sections use URL hashes, preserving preset storage.
- Quotation PDF geometry helpers bound signatures and paginate content without changing amounts.
- Admin exit uses WorkNavigation's validated same-app working-page target with home fallback; this session-only hint never authorizes access. Admin embeds Account without its redundant admin link.
- PUBLIC_PAGES allowlists public content; the rest is ProtectedRoute. Auth/recovery are public; login returns keep validated path/query/hash.

- UnitInput stores inches; StoredUnitInput adapts legacy mm/feet without changing storage.
- app_defaults: copied once to new members; admin edits it in /badmin?tab=defaults (embedded Settings swap).
- Area PIN locks: app_locks + RPCs + PinGate; deters staff only, never replaces RLS.
- Speed work reuses only identical results; never prune or approximate.
- Layout keys only the page so header/sync never remount; pages lazy + preloaded.
- settingsSync mirrors DEFAULT_KEYS (incl. currency.tsx key; screen swaps ৳, PDFs pdfCur()).
- English: fixed Bangla labels need autoTxDict entries (PDF text via txPdf); keep englishCoverage.test.ts passing.
- Backup ZIP v3: restore JSON indexes media (bucket/path→zip file), photos saved as JPEG; ZIP restore re-uploads media under the new user and rewrites paths so backups survive a new server. RECOVERY.md documents the format.
- Quick tasks (`quick_tasks`): no user delete, not backed up; done items purge after 30 days inside purge_expired_quotations.
- Admin roles change only via admin_set_admin (server-checked, audited, no self/last-admin removal); device IPs come from the device-seen function once per session.
- Market sections include digitalBoards; adding a central kind needs the central_presets check, admin_publish_market loop, central.ts kinds and both UIs.
- Admin member notes live in admin_member_notes (admin-only RLS); daily-log photos use private admin-files bucket; device removal/admin list go through audited admin-control actions.
