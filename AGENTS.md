- /job owns all modes; /gang redirects to auto; gang packing stays separate from Job costing.
- Before Magazine/Diary edits, read src/lib/{magazine,diary}/AGENTS.md.
- Job orders/landing/gang/box/paste: read src/lib/job/AGENTS.md. Subdirectories have AGENTS.md; read before edits.
- Job work-and-turn uses equal A/B cells on one plate; an odd cell stays blank, excluded from yield, but both sides still need two press passes.
- Job, Magazine and Gang share ProductionSummary and StepUI for one shop-friendly presentation.
- Printing charge everywhere = plates × printBlocks(per-plate sheets, min 1000) × rate via printBlocks/printCharge in src/lib/press/sides.ts; only the 1000-block count may be overridden (old free multipliers printCount/impressions are ignored).
- Spine: size-only, no pricing.
- Presets use settings/presets.ts and magazine/machines.ts, edited on /settings; PresetSelect/PlatePick only fill editable W×H/price inputs, never settings/engines. "নিজের মাপ/দাম" clears inputs.
- Display English digits, including PDFs; parse Bengali input/legacy digits.
- Selling percentages affect only presentation: profit on cost, VAT/extra on post-profit price; engines exclude them, PDFs distinguish selling price.
- Rough blank calculations use order-scoped local drafts via RoughParts in Job, Auto Gang, and Magazine — never priced segments, so they stay out of totals, saved quotes, and PDFs; the standalone blank pad is unchanged.

- Paper presets: sheet price = price/qty; legacy ream/sheet = 500/1.
- Cutting fit: enabled machines, 3mm bleed, 10mm gripper.
- autoTx: full strings first; user text uses data-no-tx.

- Job uses page links and saved/settings shortcuts, no autosave.
- Orders are task-only: products in `shop_orders.items` (note, photos, localStorage step list); money tables hidden. Staff use dated `party_notes` + printable history.
- Groups: Parties localStorage/group_label; Notes cloud groups. Shared media preparation reviews sizes; cancellable lazy ffmpeg handles video. MP4 in image_path/order images uses private work-videos; other media retains old buckets.
- Diary ordered parts own page/leaf count, paper, colours and artwork; old unequal colours stay explicit and design IDs control reuse.
- Manual/Auto Gang share ProductLegendCard and JobPriceList for numbered entries/prices; presentation never changes math.
- Info never changes costing/terms; refund redirects to combined policy fragment; Home uses enabled home-content; private URLs are signed; admin-control checks server roles.
- Account access is manual: account_access.status plus optional subscription_start/subscription_end; account_is_active() (status active and not expired, admin bypass) guards only writes via restrictive INSERT/UPDATE/DELETE policies, so held or expired users keep read access to their old work.
- Paused members: readOnlyRules allow-list (saved cash memo via ?id) + ReadOnlyZone blocks edit taps (mark safe view/download buttons data-ro-ok); server RLS stays the real guard.
- Public visuals follow REAL PRINTINGSUN; logo/icons keep white circles; dark surfaces use invariant light tokens for contrast.
- Cutting: PaperCutting.

- Trash: owner RPCs/server deleted_at; active reads/updates exclude it; expiry leaves orders/media. Saved Work/bin share savedWork taxonomy and subtype metadata for parity.
- SEO_PAGES supplies editable metadata; only PUBLIC_PAGES is indexable to protect shop data.
- Admin backup: audited admin-control "export" returns 13 work tables as backup-<email>-<date>.json; never passwords/auth data.
- Admin uses database-paginated admin_members_list, atomic admin_save_member and request-idempotent admin_extend_membership; MemberDetail separates editing, payments and work. URL filters preserve list position.
- Central uses atomic, concurrency-checked admin_publish_market plus history. Members explicitly copy independent own presets; auto-merge is retired. Cache survives offline/expiry; grouped legacy costs stay intact.
- Digital roll and colour laser rules live in src/lib/laser/AGENTS.md.
- Digital/laser: mode snapshots, legacy upgrades, ID-free copies; layouts first, engines unchanged. data.status defaults draft; PDF finalizes/reuses ID to prevent duplicates.
- Home/Job share workTypes order, not icon palettes, to avoid navigation drift.
- Account support is owner-scoped with one pending request; admin-only resolve RPC audits actions and never handles passwords.

- Settings sections use URL hashes, preserving preset storage.
- Quotation PDF geometry helpers bound signatures and paginate content without changing amounts.
- Admin exit uses WorkNavigation's validated same-app working-page target with home fallback; this session-only hint never authorizes access. Admin embeds Account without its redundant admin link.
- PUBLIC_PAGES allowlists public content; other content stays in ProtectedRoute. Auth/recovery are public utilities. Login returns keep validated paths/query/hash to preserve modes.

- UnitInput stores inches; StoredUnitInput adapts legacy mm/feet without changing storage.
- app_defaults: copied once to new members; admin edits it in /badmin?tab=defaults (embedded Settings swap).
- Area PIN locks: app_locks + RPCs + PinGate; deters staff only, never replaces RLS.
