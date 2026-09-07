// Private notes: folders of rate lists, screenshots and reference info.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  NotebookPen, Plus, Trash2, Pencil, ChevronRight, ArrowLeft, Search,
  Upload, ClipboardPaste, Copy, X, Loader2, Check,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import NoteImage from "@/components/notes/NoteImage";
import {
  listFolders, createFolder, updateFolder, deleteFolder,
  listNotes, createTextNote, updateNote, deleteNote, uploadImage,
  type NoteFolder, type Note,
} from "@/lib/notes/store";

/* ============================ folder list ============================ */

function FolderList({ bn }: { bn: boolean }) {
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    setLoading(true);
    listFolders()
      .then(setFolders)
      .catch(() => toast.error(bn ? "নোট আনা গেল না" : "Could not load notes"))
      .finally(() => setLoading(false));
  }, [bn]);

  useEffect(refresh, [refresh]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter(
      (f) => f.title.toLowerCase().includes(q) || f.subtitle.toLowerCase().includes(q)
    );
  }, [folders, query]);

  async function add() {
    const t = newTitle.trim();
    if (!t) return;
    try {
      const f = await createFolder(t);
      setFolders((old) => [...old, f]);
      setNewTitle("");
      setAdding(false);
      navigate(`/notes/${f.id}`);
    } catch {
      toast.error(bn ? "যোগ করা গেল না" : "Could not add");
    }
  }

  async function rename(id: string) {
    const t = editTitle.trim();
    if (!t) return;
    try {
      await updateFolder(id, { title: t });
      setFolders((old) => old.map((f) => (f.id === id ? { ...f, title: t } : f)));
      setEditId(null);
    } catch {
      toast.error(bn ? "বদলানো গেল না" : "Could not rename");
    }
  }

  async function remove(f: NoteFolder) {
    if (!confirm(bn ? `"${f.title}" মুছে ফেলবেন?` : `Delete "${f.title}"?`)) return;
    try {
      await deleteFolder(f.id);
      setFolders((old) => old.filter((x) => x.id !== f.id));
      toast.success(bn ? "মুছে ফেলা হয়েছে" : "Deleted");
    } catch {
      toast.error(bn ? "মোছা গেল না" : "Could not delete");
    }
  }

  return (
    <div className={`container py-6 ${bn ? "font-bn" : ""}`}>
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary text-primary-foreground">
          <NotebookPen className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold leading-tight">
            {bn ? "নোট" : "Notes"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {bn
              ? "রেট, দাম, মেশিনের তথ্য — শুধু আপনি দেখতে পাবেন"
              : "Rates, prices, machine info — visible only to you"}
          </p>
        </div>
      </div>

      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={bn ? "ফোল্ডার খুঁজুন..." : "Search folders..."}
          className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>

      {adding ? (
        <div className="mb-3 flex gap-2">
          <input
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder={bn ? "ফোল্ডারের নাম" : "Folder name"}
            className="flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button onClick={add} className="rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
            <Check className="h-4 w-4" />
          </button>
          <button onClick={() => setAdding(false)} className="rounded-xl border border-border px-4">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="mb-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" />
          {bn ? "নতুন ফোল্ডার" : "New folder"}
        </button>
      )}

      {loading ? (
        <div className="grid place-items-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : shown.length === 0 ? (
        <p className="py-14 text-center text-sm text-muted-foreground">
          {bn ? "এখনো কোনো নোট নেই।" : "No notes yet."}
        </p>
      ) : (
        <div className="space-y-2">
          {shown.map((f) => (
            <div key={f.id} className="flex items-center gap-2 rounded-xl border border-border bg-card p-3">
              {editId === f.id ? (
                <>
                  <input
                    autoFocus
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && rename(f.id)}
                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button onClick={() => rename(f.id)} className="rounded-lg border border-border p-2">
                    <Check className="h-4 w-4" />
                  </button>
                  <button onClick={() => setEditId(null)} className="rounded-lg border border-border p-2">
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <Link to={`/notes/${f.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{f.title}</p>
                    {f.subtitle && (
                      <p className="truncate text-xs text-muted-foreground">{f.subtitle}</p>
                    )}
                  </Link>
                  <button
                    onClick={() => { setEditId(f.id); setEditTitle(f.title); }}
                    className="rounded-lg border border-primary/40 p-2 text-primary"
                    aria-label="Rename"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => remove(f)}
                    className="rounded-lg border border-destructive/40 p-2 text-destructive"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Link to={`/notes/${f.id}`} className="rounded-lg border border-border p-2 text-muted-foreground">
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================ folder detail ============================ */

function FolderDetail({ bn, folderId }: { bn: boolean; folderId: string }) {
  const [folder, setFolder] = useState<NoteFolder | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [writing, setWriting] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [lightbox, setLightbox] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    Promise.all([
      import("@/lib/notes/store").then((m) => m.getFolder(folderId)),
      listNotes(folderId),
    ])
      .then(([f, n]) => { setFolder(f); setNotes(n); })
      .catch(() => toast.error(bn ? "নোট আনা গেল না" : "Could not load notes"))
      .finally(() => setLoading(false));
  }, [folderId, bn]);

  useEffect(refresh, [refresh]);

  const addFiles = useCallback(
    async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (!images.length) return;
      setBusy(true);
      try {
        for (const file of images) {
          const n = await uploadImage(folderId, file);
          setNotes((old) => [n, ...old]);
        }
        toast.success(bn ? "ছবি যোগ হয়েছে" : "Image added");
      } catch {
        toast.error(bn ? "ছবি যোগ করা গেল না" : "Could not add image");
      } finally {
        setBusy(false);
      }
    },
    [folderId, bn]
  );

  // Paste a screenshot straight into the folder.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) { e.preventDefault(); void addFiles(files); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  async function saveDraft() {
    const b = draft.trim();
    if (!b) return;
    try {
      const n = await createTextNote(folderId, b);
      setNotes((old) => [n, ...old]);
      setDraft("");
      setWriting(false);
    } catch {
      toast.error(bn ? "সেভ করা গেল না" : "Could not save");
    }
  }

  async function saveEdit(id: string) {
    try {
      await updateNote(id, editBody);
      setNotes((old) => old.map((n) => (n.id === id ? { ...n, body: editBody } : n)));
      setEditId(null);
    } catch {
      toast.error(bn ? "সেভ করা গেল না" : "Could not save");
    }
  }

  async function remove(note: Note) {
    if (!confirm(bn ? "মুছে ফেলবেন?" : "Delete this?")) return;
    try {
      await deleteNote(note);
      setNotes((old) => old.filter((n) => n.id !== note.id));
    } catch {
      toast.error(bn ? "মোছা গেল না" : "Could not delete");
    }
  }

  const images = notes.filter((n) => n.kind === "image");
  const texts = notes.filter((n) => n.kind === "text");

  return (
    <div className={`container py-6 ${bn ? "font-bn" : ""}`}>
      <Link to="/notes" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft className="h-4 w-4" />
        {bn ? "ফিরে যান" : "Back"}
      </Link>

      <h1 className="mb-1 font-display text-lg font-bold leading-tight">
        {folder?.title || (bn ? "নোট" : "Notes")}
      </h1>
      <p className="mb-5 text-xs text-muted-foreground">
        {bn ? "শুধু আপনি দেখতে পাবেন" : "Private to your account"}
      </p>

      {/* photos */}
      <section className="mb-6 rounded-2xl border border-border bg-card p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-bold">
            {bn ? "ছবি" : "Photos"}{" "}
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{images.length}</span>
          </h2>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary/40 px-3 py-2 text-xs font-semibold text-primary">
            <Upload className="h-3.5 w-3.5" />
            {bn ? "আপলোড" : "Upload"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }}
            />
          </label>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground">
            <ClipboardPaste className="h-3.5 w-3.5" />
            {bn ? "স্ক্রিনশট পেস্ট করুন" : "Paste screenshot"}
          </span>
          {busy && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
        </div>

        {images.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {bn ? "কোনো ছবি নেই" : "No photos yet"}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {images.map((n) => (
              <div key={n.id} className="overflow-hidden rounded-xl border border-border">
                <NoteImage
                  path={n.imagePath!}
                  alt={n.body || "note image"}
                  className="h-32 w-full cursor-zoom-in object-cover"
                  onClick={(u) => setLightbox(u)}
                />
                <div className="flex items-center gap-1 p-1.5">
                  <input
                    defaultValue={n.body}
                    placeholder={bn ? "ক্যাপশন" : "Caption"}
                    onBlur={(e) => {
                      if (e.target.value !== n.body) void updateNote(n.id, e.target.value);
                    }}
                    className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-xs outline-none focus:bg-muted"
                  />
                  <button onClick={() => remove(n)} className="p-1 text-destructive" aria-label="Delete photo">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* text notes */}
      <section className="rounded-2xl border border-border bg-card p-3">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="mr-auto text-sm font-bold">
            {bn ? "নোট" : "Notes"}{" "}
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{texts.length}</span>
          </h2>
          {!writing && (
            <button
              onClick={() => setWriting(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              {bn ? "নতুন নোট" : "New note"}
            </button>
          )}
        </div>

        {writing && (
          <div className="mb-3">
            <textarea
              autoFocus
              rows={6}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={bn ? "এখানে লিখুন..." : "Write here..."}
              className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
            />
            <div className="mt-2 flex gap-2">
              <button onClick={saveDraft} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
                {bn ? "সেভ" : "Save"}
              </button>
              <button onClick={() => { setWriting(false); setDraft(""); }} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold">
                {bn ? "বাতিল" : "Cancel"}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid place-items-center py-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : texts.length === 0 && !writing ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {bn ? "কোনো নোট নেই" : "No notes yet"}
          </p>
        ) : (
          <div className="space-y-2">
            {texts.map((n) => (
              <div key={n.id} className="rounded-xl border border-border bg-background p-3">
                {editId === n.id ? (
                  <>
                    <textarea
                      autoFocus
                      rows={6}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background p-2.5 text-sm outline-none focus:border-primary"
                    />
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => saveEdit(n.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                        {bn ? "সেভ" : "Save"}
                      </button>
                      <button onClick={() => setEditId(null)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold">
                        {bn ? "বাতিল" : "Cancel"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="whitespace-pre-line text-sm leading-relaxed">{n.body}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="mr-auto text-[11px] text-muted-foreground">
                        {new Date(n.updatedAt).toLocaleString()}
                      </span>
                      <button
                        onClick={() => { void navigator.clipboard.writeText(n.body); toast.success(bn ? "কপি হয়েছে" : "Copied"); }}
                        className="p-1.5 text-muted-foreground hover:text-foreground"
                        aria-label="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => { setEditId(n.id); setEditBody(n.body); }}
                        className="p-1.5 text-primary"
                        aria-label="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(n)} className="p-1.5 text-destructive" aria-label="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/90 p-3"
          onClick={() => setLightbox(null)}
        >
          <div className="flex justify-end">
            <button className="rounded-lg bg-white/10 p-2 text-white" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <img src={lightbox} alt="note" className="mx-auto my-auto max-h-full max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}

/* ============================ route entry ============================ */

export default function Notes() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const { folderId } = useParams();
  return folderId ? <FolderDetail bn={bn} folderId={folderId} /> : <FolderList bn={bn} />;
}
