# Clean the project for GitHub: only PressForma stays

Your downloaded ZIP backup is on your own computer, so nothing here can touch it.

## 1. Remove Book Studio completely
- Delete the 4 Book Studio pages (Book Studio 1–4) and the whole book folder (Bangla, English, Hindi, Urdu chapters, glossary, diagrams, author page).
- Remove their links from the menu, routes and any page that opens them. The address /book-studio will show the normal "page not found".
- Remove book-only tests and the book rules from the project notes.

## 2. Remove old project names everywhere in the code
- "Sun Printing & Packaging" / "Printingsun": remove from code, comments, project description file and notes. (Your old printingsun email stays only in the deleted book, so it goes too.)
- "BekarJobs": remove the old BekarJobs landing-page text from the project description file and code comments.
- "Design Bangla IT": remove from the code comment in the plate-size list (sizes stay the same, only the name goes).
- "Bipul Chandra Ray": scan found nothing in the code; will check again after cleanup.

## 3. Remove personal information
- Delete the old saved work plans that talk about the book, KDP, income, money goals and personal matters.
- Rewrite the project description file (README) to describe only PressForma.
- Check the hackathon note, task list and recovery guide; remove any personal/money/book lines, keep only PressForma.
- Final full scan for: old brand names, book, KDP, income, loan, personal names, your old email and phone.

## 4. Check
- App builds, all tests pass, PressForma pages (Job, Gang, Magazine, Diary, AI Estimator, Settings, Admin) open normally.

## Technical details
- Delete `src/pages/BookStudio*.tsx`, `src/lib/book/**`, related routes in `src/App.tsx`, nav/seo entries, book tests.
- `src/lib/i18n.tsx` context key `__printingsunI18nContext` → `__pressformaI18nContext`.
- `src/components/ListTable.tsx`, `src/lib/brain/plateClasses.ts` comments cleaned.
- AGENTS.md: replace "REAL PRINTINGSUN" rule wording; drop book references.
- Delete `.lovable/plan/*book*`, cover/KDP plans; `.lovable/cleanup-plan.md` reviewed.
- Old database history files (`supabase/migrations`) contain BekarJobs/Sun Printing text from the earlier project (column names like `bekarjobs_id`, old page titles). These are the applied history of the live database; editing them is unsafe, so they stay as-is. Optionally, a new migration can drop the unused old BekarJobs tables/columns and old site text rows after checking they are unused.
- Project memory (not part of GitHub) has old Sun Printing/BekarJobs entries; stale ones will be removed so they never come back.
- Git history: old commits on GitHub still contain past files. If the repository is new/created after cleanup, it will not; otherwise only a fresh repository removes history.
