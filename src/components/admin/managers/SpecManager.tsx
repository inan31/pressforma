import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Loader2, X, Save } from "lucide-react";
import { toast } from "sonner";

interface Props { productId: string | undefined; }

const SEP = "|";
const splitVals = (v: string | null | undefined) =>
  (v || "").split(SEP).map((s) => s.trim()).filter(Boolean);
const joinVals = (arr: string[]) => arr.map((s) => s.trim()).filter(Boolean).join(SEP);

function SpecRow({ spec, onChanged }: { spec: any; onChanged: () => void }) {
  const [nameBn, setNameBn] = useState(spec.spec_name_bn || "");
  const [nameEn, setNameEn] = useState(spec.spec_name || "");
  const [valsBn, setValsBn] = useState<string[]>(splitVals(spec.spec_value_bn));
  const [valsEn, setValsEn] = useState<string[]>(splitVals(spec.spec_value));
  const [newBn, setNewBn] = useState("");
  const [newEn, setNewEn] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameBn(spec.spec_name_bn || "");
    setNameEn(spec.spec_name || "");
    setValsBn(splitVals(spec.spec_value_bn));
    setValsEn(splitVals(spec.spec_value));
  }, [spec.id]);

  const dirty =
    nameBn !== (spec.spec_name_bn || "") ||
    nameEn !== (spec.spec_name || "") ||
    joinVals(valsBn) !== joinVals(splitVals(spec.spec_value_bn)) ||
    joinVals(valsEn) !== joinVals(splitVals(spec.spec_value));

  const addChip = () => {
    if (!newBn.trim() && !newEn.trim()) return;
    setValsBn((p) => [...p, newBn.trim() || newEn.trim()]);
    setValsEn((p) => [...p, newEn.trim() || newBn.trim()]);
    setNewBn(""); setNewEn("");
  };

  const removeChip = (i: number) => {
    setValsBn((p) => p.filter((_, idx) => idx !== i));
    setValsEn((p) => p.filter((_, idx) => idx !== i));
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("product_specifications").update({
      spec_name_bn: nameBn,
      spec_name: nameEn || nameBn,
      spec_value_bn: joinVals(valsBn),
      spec_value: joinVals(valsEn.length ? valsEn : valsBn),
    }).eq("id", spec.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("সেভ");
    onChanged();
  };

  const del = async () => {
    if (!confirm("ডিলিট?")) return;
    await supabase.from("product_specifications").delete().eq("id", spec.id);
    onChanged();
  };

  return (
    <div className="p-3 border rounded-lg space-y-3 bg-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">Label (গ্রুপ নাম)</span>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={del}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="যেমন: কাপড়ের ধরন" className="h-8" />
        <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Eg: Fabric Type" className="h-8 text-xs" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground">Values (chip)</span>
        {valsBn.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {valsBn.map((v, i) => (
              <span key={i} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 border rounded-md bg-muted/40 text-xs">
                <span>{v}</span>
                {valsEn[i] && valsEn[i] !== v && <span className="text-muted-foreground">/ {valsEn[i]}</span>}
                <button onClick={() => removeChip(i)} className="hover:text-destructive p-0.5"><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Input value={newBn} onChange={(e) => setNewBn(e.target.value)} placeholder="Value (বাংলা)" className="h-8"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip(); } }} />
          <Input value={newEn} onChange={(e) => setNewEn(e.target.value)} placeholder="Value (English)" className="h-8 text-xs"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip(); } }} />
          <Button size="sm" variant="outline" onClick={addChip} disabled={!newBn.trim() && !newEn.trim()}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={save} disabled={!dirty || saving}>
          {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1" />}সেভ
        </Button>
      </div>
    </div>
  );
}

export default function SpecManager({ productId }: Props) {
  const qc = useQueryClient();

  const { data: specs = [], isLoading } = useQuery({
    queryKey: ["specs", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_specifications").select("*").eq("product_id", productId!).order("sort_order");
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["specs", productId] });

  const add = async () => {
    const { error } = await supabase.from("product_specifications").insert({
      product_id: productId, spec_name: "", spec_value: "", sort_order: specs.length,
    });
    if (error) toast.error(error.message); else refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" onClick={add}><Plus className="h-4 w-4 mr-1" /> নতুন spec যোগ</Button>

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : specs.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো spec নেই।</p>
      ) : (
        <div className="space-y-3">
          {specs.map((s: any) => (
            <SpecRow key={s.id} spec={s} onChanged={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}
