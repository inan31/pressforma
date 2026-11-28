# Admin Panel: always full English

## Goal
Every word in the Admin Panel (/badmin) shows in English, always, no matter which language the app is set to. Only the admin screens change; member-facing screens, calculations and saved data stay as they are.

## What changes
1. Left menu: all items in English (User Applications, Users, Account Support, Plans Page, Info Pages, Notice Board, Banners, Clients, Videos, Tutorial Videos, FAQ, Market Rates, Defaults, SEO, Backup, Security History, etc.).
2. Every admin screen: headings, buttons, field labels, hints, empty messages, status badges (Active, Trial, Expired, On hold, Email verified...), confirm pop-ups and success/error messages in English.
3. Content fields that hold Bangla text for the public site (e.g. "Title (Bangla)") keep their box, only the label becomes English, so Bangla content the owner writes still works.
4. Text the owner or members typed (names, notes, page content) is never translated or changed.

## Order of work
1. Main admin page and menu (Admin.tsx).
2. Members: list, member detail, status card, notes, payments, trial rules, sign-up managers, SMS log, email box.
3. Content: banners/clients/videos/FAQ (ContentManager), notice board, info pages, business info, disclaimers, tutorials, plans pages.
4. Market rates (CentralManager), defaults, SEO, backup, overview, extras, code help.
5. Final sweep: search all admin files for any remaining Bangla letters and fix them.

## Checks
- Open every admin tab in the preview, desktop and mobile, with the app language on Bangla and on English; confirm no Bangla UI text remains.
- Existing tests (member state, English coverage) still pass; no change to how anything saves.

## Technical details
- Replace hardcoded Bangla strings in src/pages/admin/* and src/components/admin/* with English literals (not autoTx), so admin is English independent of uiLang.
- Shared pieces shown inside admin (embedded Settings in Defaults tab, Account embed) keep their normal language behaviour; only admin-own wrappers change.
- STATE_LABEL / planLabel used by admin get English admin variants; member-facing copies untouched.
- Add AGENTS.md rule in src/pages/admin: admin UI text is English-only literals.
