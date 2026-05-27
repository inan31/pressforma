## 1. Source Files → Download only (no share)

**`src/components/admin/managers/SourceFileManager.tsx`**
- Remove all Share buttons (per-row, bulk, selected).
- Remove `ShareComposer` import + state.
- Keep only Download (per-row + bulk + selected).

## 2. Voices → Download only (no share)

**`src/components/admin/managers/VoiceManager.tsx`**
- Remove "Share All" button and per-row `Share2` button.
- Replace with a Download button (creates signed URL, calls `downloadFromUrl`).
- Remove `ShareComposer` import + state.

## 3. Notes: fix duplicate display

The image shows the same note appearing twice — the top box is the `<Textarea>` (editable raw text) and the bottom box is the `<LinkedText>` preview (so links become clickable). User finds this confusing.

**Fix in `NotesManager.tsx` (and `VendorQuoteManager.tsx` `NoteRow`):**
- Remove the separate `LinkedText` preview block entirely.
- Show **only** the textarea when editing/empty.
- When the note has saved content AND is not currently being edited (no dirty state), render only the `LinkedText` view inside a clickable area; switch to textarea on click/focus. Single visual block, no duplication.

## 4. Vendor → Voice support (NEW)

Add voice notes per vendor entry. Mirror product voices.

**Database (new migration):**
```sql
CREATE TABLE public.vendor_voices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_entry_id uuid NOT NULL,
  url text NOT NULL,            -- storage path in vendor-voices bucket
  caption text,
  mime_type text,
  file_size bigint,
  duration_seconds int,
  sort_order int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_voices TO authenticated;
GRANT ALL ON public.vendor_voices TO service_role;
ALTER TABLE public.vendor_voices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vendor_voices" ON public.vendor_voices
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Authenticated read vendor_voices" ON public.vendor_voices
  FOR SELECT TO authenticated USING (true);
```
- New private storage bucket `vendor-voices` with admin-only insert/delete/read policies.

**New component: `src/components/admin/managers/VendorVoiceManager.tsx`**
- Same pattern as `VoiceManager`: upload audio file OR record via `VoiceRecorder`.
- List with player, caption edit, reorder, delete, **Download** button (no share).

**Wire into `VendorQuoteManager.tsx`** inside `VendorDetail`:
- Add a new bordered card section "🎙 Voice Notes" between the media and notes sections, rendering `<VendorVoiceManager vendorId={vendor.id} />`.

## Notes
- No changes to `ShareComposer.tsx` itself (still used elsewhere if needed; will become unused after these changes — leave file in place to avoid scope creep).
- No business-logic changes elsewhere.