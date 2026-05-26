import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Props { productId: string | undefined; }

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

  const update = async (id: string, patch: any) => {
    const { error } = await supabase.from("product_specifications").update(patch).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  };

  const del = async (id: string) => {
    if (!confirm("ডিলিট?")) return;
    await supabase.from("product_specifications").delete().eq("id", id);
    refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" onClick={add}><Plus className="h-4 w-4 mr-1" /> নতুন spec</Button>

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : specs.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো spec নেই।</p>
      ) : (
        <div className="space-y-2">
          {specs.map((s: any) => (
            <div key={s.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <div className="space-y-1">
                <Input defaultValue={s.spec_name_bn || ""} placeholder="নাম (বাংলা)" className="h-8" onBlur={(e) => update(s.id, { spec_name_bn: e.target.value })} />
                <Input defaultValue={s.spec_name || ""} placeholder="Name (English)" className="h-8 text-xs" onBlur={(e) => update(s.id, { spec_name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Input defaultValue={s.spec_value_bn || ""} placeholder="মান (বাংলা)" className="h-8" onBlur={(e) => update(s.id, { spec_value_bn: e.target.value })} />
                <Input defaultValue={s.spec_value || ""} placeholder="Value (English)" className="h-8 text-xs" onBlur={(e) => update(s.id, { spec_value: e.target.value })} />
              </div>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => del(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
