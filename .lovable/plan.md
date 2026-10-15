# সেভ করা কাজ — ব্ল্যাংক হিসাব ঠিক করা

## কী বদলাবে (দোকানদারের চোখে)

1. **"ব্ল্যাংক হিসাব খুলুন" বোতাম সরানো হবে** — সেভ করা কাজ পাতার উপরের ওই বড় বোতামটা আর থাকবে না (প্রথম ছবিতে কাটা দাগ দেওয়া জায়গা)।
2. **কাজের ধরনের সারিতে নতুন বাছাই "ব্ল্যাংক হিসাব (সংখ্যা)"** — "কালার লেজার / ফটোকপি"-এর ঠিক পাশে বসবে (দ্বিতীয় ছবির লাল দাগ দেওয়া জায়গা)। এতে চাপ দিলে শুধু আগে সেভ করা ব্ল্যাংক হিসাবগুলো দেখাবে।
3. **ব্ল্যাংক হিসাবেও সেভ করা যাবে** — ব্ল্যাংক হিসাবের নিচে PDF বোতামের পাশে আসবে:
   - "সেভ (ড্রাফট)"
   - "সেভ (ফাইনাল)"
   সেভ করলে কাজটা সেভ করা কাজের তালিকায় "ব্ল্যাংক হিসাব" লেবেলসহ আসবে, ড্রাফট/ফাইনাল চিহ্নসহ। ধাপ ১-এর কাস্টমার ও কাজের নাম দিয়েই নাম দেখাবে; ধাপ ১-এর "সেভ করুন" বোতামও ব্ল্যাংকে কাজ করবে।
4. **শুধু দেখা বা লেখা মানেই সেভ নয়** — বোতাম না চাপলে কিছুই অনলাইনে সেভ হবে না (আগের মতো শুধু এই ডিভাইসে খসড়া থাকবে)।
5. **তালিকা থেকে খুললে** আগের সেভ করা ব্ল্যাংক হিসাব সব লাইন, লাভ %, পিস সহ খুলবে; আবার সেভ করলে সেই একই কাজ আপডেট হবে, নতুন কপি হবে না। "নতুন হিসাব"/Reset করলে আবার নতুন কাজ শুরু।
6. **মুছলে রিসাইকেল বিনে যাবে** — অন্য কাজের মতোই ৩০ দিন ফেরত আনা যাবে।
7. ড্রাফট/ফাইনাল ফিল্টার ব্ল্যাংক হিসাবেও কাজ করবে। অন্য কোনো হিসাব, দাম বা পুরোনো সেভ বদলাবে না। অর্ডারের ভেতরের "রাফ হিসাব" আগের মতোই সেভের বাইরে থাকবে।

## Technical details

- Storage: reuse `digital_jobs` (owner-scoped RLS, trash RPC kind "digital") with `data.engine = "blank"`, `data.status = "draft" | "final"`, `data.sheets = BlankSheet[]`; no migration. Add `isBlank()` and exclude blank from `isLaser`/digital typing.
- `src/lib/digital/saves.ts`: `listDigital` engine filter gains "blank".
- `BlankCalc.tsx`: optional `onSave(stage, sheets, total)` prop shown only when not `rough`; one-shot `sessionStorage "pf-open-blank"` loads `{id, data}` into sheets (and the device draft) and remembers saved id.
- `Job.tsx`: blank mode passes jobName/customer + save handler; step-1 Save button includes blank; Reset clears the remembered blank id.
- `Quotes.tsx`: remove the button; add WorkType "blank" (after laser) with label/tone; map digital rows with blank engine to type "blank" with status; open via `pf-open-blank` → `/job?mode=blank`.
- Add a small test that a saved blank record is classified as "blank" (not digital/laser) and keeps its draft/final status. Update `src/lib/job/AGENTS.md` saved-work rule to mention `pf-open-blank`.
- Verify in browser: save draft + final from blank, see them under the new chip, reopen, delete to recycle bin.
