import { useRef, useState } from "react";
import JSZip from "jszip";
import { Download, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminCall, type Customer } from "@/lib/admin";
import { addPerson, adminSource, buildBackup, saveBlob } from "@/lib/backup";
import { ALL_SECTIONS, safeName, uniqueNamer } from "@/lib/backupText";

/** One member's full folder-wise ZIP (server checks admin role and records it). */
export function AdminBackupButton({ id, name }: { id: string; name: string }) {
  const [status, setStatus] = useState("");
  const run = async () => {
    setStatus("Starting...");
    try {
      const r = await buildBackup(adminSource(id), ALL_SECTIONS, name, setStatus);
      saveBlob(r.blob, r.name);
      toast.success(r.missing.length ? `Downloaded (${r.missing.length} file(s) could not be fetched)` : "Backup downloaded");
    } catch (e) { toast.error((e as Error).message || "Backup failed"); }
    finally { setStatus(""); }
  };
  return <Button variant="outline" disabled={!!status} onClick={run}><Download />{status || "Download Member Backup"}</Button>;
}

const PER_ZIP = 100;
/** Every member, one folder each; split into parts of 100 members so the browser memory holds. */
export function AllBackupButton() {
  const [status, setStatus] = useState("");
  const stop = useRef(false);
  const run = async () => {
    if (!window.confirm("Download a backup of all members? This may take a while — keep this page open.")) return;
    stop.current = false; setStatus("Loading member list...");
    try {
      const people: Customer[] = [];
      for (let page = 1; ; page++) {
        const r = await adminCall<{ rows: Customer[]; total: number }>("list", { page, search: "", filter: "all", sort: "oldest" });
        people.push(...r.rows);
        if (!r.rows.length || people.length >= r.total) break;
      }
      const day = new Date().toISOString().slice(0, 10);
      const parts = Math.ceil(people.length / PER_ZIP);
      let failed = 0;
      for (let p = 0; p < parts && !stop.current; p++) {
        const zip = new JSZip(), nm = uniqueNamer();
        const group = people.slice(p * PER_ZIP, (p + 1) * PER_ZIP);
        for (let i = 0; i < group.length && !stop.current; i++) {
          const m = group[i], n = p * PER_ZIP + i + 1;
          const who = nm(safeName(m.full_name || m.email));
          try { await addPerson(zip, who, adminSource(m.id), ALL_SECTIONS, (t) => setStatus(`${n}/${people.length} — ${who}: ${t}`)); }
          catch { failed++; zip.file(`${who}/backup-failed.txt`, "Could not fetch this member's data. Try backing up this member individually later."); }
        }
        setStatus(`Creating ZIP (${p + 1}/${parts})...`);
        saveBlob(await zip.generateAsync({ type: "blob" }), `PressForma-all-backups-${day}${parts > 1 ? `-part-${p + 1}` : ""}.zip`);
      }
      toast[stop.current ? "info" : "success"](stop.current ? "Cancelled — completed parts were downloaded" : failed ? `Done (${failed} member(s) failed)` : `Downloaded backup for ${people.length} member(s)`);
    } catch (e) { toast.error((e as Error).message || "Backup failed"); }
    finally { setStatus(""); }
  };
  return <div className="flex flex-wrap items-center gap-2">
    <Button variant="outline" disabled={!!status} onClick={run}><Download />{status || "Backup All Members"}</Button>
    {status && <Button size="sm" variant="ghost" onClick={() => { stop.current = true; }}><X />Cancel</Button>}
  </div>;
}
