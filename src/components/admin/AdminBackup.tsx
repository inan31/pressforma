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
    setStatus("শুরু হচ্ছে...");
    try {
      const r = await buildBackup(adminSource(id), ALL_SECTIONS, name, setStatus);
      saveBlob(r.blob, r.name);
      toast.success(r.missing.length ? `ডাউনলোড হয়েছে, ${r.missing.length}টা ফাইল আনা যায়নি` : "ব্যাকআপ ডাউনলোড হয়েছে");
    } catch (e) { toast.error((e as Error).message || "ব্যাকআপ হয়নি"); }
    finally { setStatus(""); }
  };
  return <Button variant="outline" disabled={!!status} onClick={run}><Download />{status || "এই সদস্যের ব্যাকআপ"}</Button>;
}

const PER_ZIP = 100;
/** Every member, one folder each; split into parts of 100 members so the browser memory holds. */
export function AllBackupButton() {
  const [status, setStatus] = useState("");
  const stop = useRef(false);
  const run = async () => {
    if (!window.confirm("সব সদস্যের ব্যাকআপ নেবেন? অনেক সময় লাগতে পারে, এই পাতা খোলা রাখুন।")) return;
    stop.current = false; setStatus("তালিকা আনা হচ্ছে...");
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
          try { await addPerson(zip, who, adminSource(m.id), ALL_SECTIONS, (t) => setStatus(`${n}/${people.length} জন — ${who}: ${t}`)); }
          catch { failed++; zip.file(`${who}/ব্যাকআপ হয়নি.txt`, "এই সদস্যের তথ্য আনা যায়নি। পরে আলাদা করে চেষ্টা করুন।"); }
        }
        setStatus(`ZIP বানানো হচ্ছে (${p + 1}/${parts})...`);
        saveBlob(await zip.generateAsync({ type: "blob" }), `PressForma সবার ব্যাকআপ ${day}${parts > 1 ? ` অংশ-${p + 1}` : ""}.zip`);
      }
      toast[stop.current ? "info" : "success"](stop.current ? "বাতিল করা হয়েছে, যতটুকু হয়েছে ডাউনলোড হয়েছে" : failed ? `শেষ, ${failed} জনের হয়নি` : `${people.length} জনের ব্যাকআপ ডাউনলোড হয়েছে`);
    } catch (e) { toast.error((e as Error).message || "ব্যাকআপ হয়নি"); }
    finally { setStatus(""); }
  };
  return <div className="flex flex-wrap items-center gap-2">
    <Button variant="outline" disabled={!!status} onClick={run}><Download />{status || "সবার ব্যাকআপ"}</Button>
    {status && <Button size="sm" variant="ghost" onClick={() => { stop.current = true; }}><X />বাতিল</Button>}
  </div>;
}
