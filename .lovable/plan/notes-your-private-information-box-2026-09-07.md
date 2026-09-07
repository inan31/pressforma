# Notes — your private information box

A new "Notes" tab where you keep all your reference information: paper rates, machine rates, lamination, binding rates, foil rates — text notes plus photos/screenshots. Only visible after you log in, and only to your own account.

## How it will work

**1. Notes list (main page)**
- A list of folders, e.g. "মেশিন — সাইজ ও দাম", "লেমিনেশন সমস্ত রকম", "কাগজ ও কাটিং".
- "নতুন ফোল্ডার" button. Each row has edit (rename) and delete buttons, and opens on tap.
- A search box at the top that finds a folder by its name or by text inside its notes.

**2. Inside a folder**
- **Photos:** upload from phone, or paste a screenshot straight from the clipboard. Each photo can have a short caption. Tap a photo to see it full screen with download and delete.
- **Notes:** "নতুন নোট" button opens a simple text box. Each saved note shows its date and has copy, edit and delete buttons. Long notes keep their line breaks, so a rate list stays readable exactly as typed.
- Notes and photos both stay inside that folder.

**3. Where it lives**
- New tab "নোট" in the top menu and in the mobile bottom bar, at the address `/notes`.
- Login required, same as Job and Saved.
- Everything is saved to your account in the cloud, so the same notes show up on phone and computer.

## What I will not add (unless you ask later)
- Sharing notes with other people or public links.
- Video uploads and file attachments — photos and text only for now, to keep it fast and simple.

## Technical section

- Migration adds two tables in the public schema, both owner-scoped:
  - `note_folders` (`user_id`, `title`, `subtitle`, `sort_order`, timestamps)
  - `notes` (`user_id`, `folder_id` → folders on delete cascade, `kind` = `text` | `image`, `body` text, `image_path` text, `sort_order`, timestamps)
  - Each `CREATE TABLE` is followed by `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated` and `GRANT ALL ... TO service_role`, then RLS enabled with `auth.uid() = user_id` policies for all four operations, plus the existing `update_updated_at_column` trigger.
- A new **private** storage bucket `note-images` with `storage.objects` policies limiting each user to their own `user_id/...` prefix; images displayed through signed URLs.
- New code:
  - `src/lib/notes/store.ts` — folder and note CRUD, image upload/delete, signed-URL helper.
  - `src/pages/Notes.tsx` — folder list + folder detail (driven by `/notes` and `/notes/:folderId`).
  - `src/components/notes/NoteCard.tsx`, `NoteEditor.tsx`, `ImageGrid.tsx`, `ImageLightbox.tsx`.
  - Paste support via a `paste` listener on the folder page reading `event.clipboardData.files`.
- `src/App.tsx`: `/notes` and `/notes/:folderId` added inside `ProtectedRoute`; `src/components/layout/Layout.tsx` gets the nav entry.
- Verification: TypeScript check, then a signed-in browser pass creating a folder, saving a text note, uploading an image, and deleting each.
