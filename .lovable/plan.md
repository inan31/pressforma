# Quotation v2 — Bangla font, optional signature, editable terms, new design

## 1. Bangla text in PDF (root fix)
Right now the PDF uses jsPDF's built-in Helvetica, which has no Bengali glyphs — so any Bangla text comes out broken/blank. Fix: embed a real Bengali font (Noto Sans Bengali, Regular + Bold) into the PDF generator.

- Font files are bundled as project assets and registered with jsPDF at PDF build time.
- Every text call switches to the Bengali font when the string contains Bangla characters, otherwise stays on the clean Latin font — so English stays crisp and Bangla renders correctly.
- Applies to: client name/address, line descriptions, notes/terms, footer.
- The on-screen page already renders Bangla fine (browser font), no change needed there.

## 2. Signature — opt in, not automatic
- New toggle in the Quotation sidebar: "Add signature" (off by default).
- When ON, the pre-saved signature image is placed above the "Authorized Signature" line in the PDF.
- When OFF, only the blank signature line prints — nothing else shifts.
- The toggle is saved with the quotation draft and with saved quotations, so reopening keeps the choice.
- Optional: also allow uploading a different signature image (same pattern as the logo upload) — kept simple, one image slot.

## 3. Terms & conditions — preset list, fully editable
A new "Terms" section with checkbox items. Three defaults ship pre-written (bilingual, printed small in the PDF):

1. কাজ কনফার্ম করার সময় অবশ্যই ৫০% অগ্রিম প্রদান করতে হবে। বাকি টাকা ডেলিভারির সময় পরিশোধ করতে হবে। (50% advance payment must be given when confirming the order. The remaining amount is payable at delivery.)
2. স্ক্রিনের কালার ও প্রিন্টের কালারের মধ্যে সামান্য ১৯–২০ পার্থক্য হতে পারে বা নাও পারে। (There may or may not be a slight difference between screen color and printed color.)
3. প্রিন্টের আগে বানান, লেখা ও ডিজাইন চেক করার দায়িত্ব সম্পূর্ণভাবে কাস্টমারের। (The customer is fully responsible for checking spelling, text and design before printing.)

Behaviour:
- Each term has a checkbox (include/exclude in this quotation) and is editable inline.
- "Add term" button for new custom lines; delete button per line.
- Edits persist as your defaults for future quotations, with a "Reset to default terms" button.
- In the PDF they print as a compact numbered list in small type under the totals.

## 4. Design overhaul (page + PDF)
PDF:
- Cleaner letterhead: logo left, brand block, and a tinted "QUOTATION" card on the right with number / date / validity in a small key-value grid.
- Bill-To in a soft rounded panel next to a "Quotation summary" panel.
- Table: lighter header bar, zebra rows, aligned numeric columns, rounded outer border.
- Totals card on the right with a strong Grand Total band.
- Terms in small type in two-column-safe wrapping, then the signature row.
- Slimmer footer strip with brand + page numbers.

Page UI:
- Sticky summary card refresh, section cards with clearer headers, better spacing on mobile.
- Company logo: send me the file (or upload it in the Press section) and it becomes the default letterhead logo instead of an upload each time.

## Technical notes
- `src/lib/quotation/index.ts`: add font registration helper, Bangla-aware `text()` wrapper, `showSignature: boolean` and `terms: {id,text,enabled}[]` on `QuotationData`, redesigned layout code.
- New `src/lib/quotation/fonts.ts` for the base64 Bengali font + jsPDF VFS registration (lazy, so it doesn't slow initial load).
- New `src/components/quotation/TermsEditor.tsx` for the checkbox/edit list; defaults stored in localStorage.
- `src/pages/Quotation.tsx`: signature toggle, terms section, restyled layout.
- Backward compatible: older saved quotations without `terms`/`showSignature` fall back to defaults (signature off).

## Need from you
Send the company logo file and I'll wire it in as the fixed letterhead logo.
