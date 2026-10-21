# সাতটা ছোট-বড় ঠিক করা

Prices and old saves never change except where currency symbol is shown.

1. **অন্যান্য খরচ রঙিন** — every job type (Single Job, Gang, Auto, Magazine, Notebook, Calendar, Box, Digital, Laser): each added extra-cost line gets its own colour border/label (খরচ ১, খরচ ২...) like product/part cards, using the same colour cycle.
2. **"(লেমিনেশনের জন্য)" বাদ** — Magazine, Notebook, Single Job, Gang, Auto Layout: only "মেশিনে যাওয়া কাগজের মাপ 23×36 ইঞ্চি".
3. **"কপি বদলালে প্রতি কপির দাম" বাদ** from Magazine bottom (the bottom per-copy button stays).
4. **মোট ফর্মা বক্সের লেখা** — "16 পৃষ্ঠার 12টা ফর্মা DOUBLE DEMAI-এ এবং 8 পৃষ্ঠার 1টা ফর্মা DOUBLE DEMAI-এ" (word "ফর্মা" added, last joiner "এবং"); Notebook/Calendar same.
5. **কালার লেজার ছাপার শুরুর মাপ** — চারপাশে খালি / গ্যাপ / নষ্ট শিট start empty for new work (no hidden 0.2 default); old saves unchanged.
6. **মুদ্রা (Currency) সেটিং** — new section at top of Settings: ৳ টাকা, $ ডলার, ₹ রুপি, € ইউরো, £ পাউন্ড, নিজের চিহ্ন. Default ৳. Admin's new-member defaults also get it (default ৳). All screens and PDFs show the chosen symbol instead of fixed ৳/Tk; numbers stay same. Synced across devices.
7. **ক্যাশ মেমো লাইন** — each row reads: পণ্যের নাম (নিচে ছোট ধূসর লেখায় ওজন/জিএসএম, ঐচ্ছিক) → পরিমাণ × দর = মোট, with visible × and = signs. Weight box moves under the product name as a small field; in PDF it prints small under the name, not its own column.

## Technical
- Extra cost colours in CostLinesEditor (shared) — one change covers all segments.
- Currency: new key in settings (DEFAULT_KEYS + app_defaults), helper `currencySymbol()` used by price formatters and pdfText (PDF font fallback: symbols not in font print as code like "USD").
- Run existing price tests (bun) to confirm totals unchanged.
