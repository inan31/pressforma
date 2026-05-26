import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Props { productId: string | undefined; }

export default function PricingSlabManager({ productId }: Props) {
  const qc = useQueryClient();
  const { data: slabs = [], isLoading } = useQuery({
    queryKey: ["pricing-slabs", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_pricing_slabs").select("*").eq("product_id", productId!).order("min_qty");
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["pricing-slabs", productId] });

  const add = async () => {
    const { error } = await supabase.from("product_pricing_slabs").insert({
      product_id: productId, min_qty: 1, max_qty: null, price: 0, unit: "piece", sort_order: slabs.length,
    });
    if (error) toast.error(error.message); else refresh();
  };

  const update = async (id: string, patch: any) => {
    const { error } = await supabase.from("product_pricing_slabs").update(patch).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  };

  const del = async (id: string) => {
    if (!confirm("ডিলিট?")) return;
    await supabase.from("product_pricing_slabs").delete().eq("id", id);
    refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" onClick={add}><Plus className="h-4 w-4 mr-1" /> নতুন slab</Button>

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : slabs.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো slab নেই।</p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs">
              <tr>
                <th className="p-2 text-left">Min Qty</th>
                <th className="p-2 text-left">Max Qty</th>
                <th className="p-2 text-left">Price</th>
                <th className="p-2 text-left">Unit</th>
                <th className="p-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {slabs.map((s: any) => (
                <tr key={s.id}>
                  <td className="p-1"><Input defaultValue={s.min_qty} type="number" className="h-8" onBlur={(e) => update(s.id, { min_qty: parseInt(e.target.value) || 0 })} /></td>
                  <td className="p-1"><Input defaultValue={s.max_qty ?? ""} type="number" className="h-8" onBlur={(e) => update(s.id, { max_qty: e.target.value ? parseInt(e.target.value) : null })} /></td>
                  <td className="p-1"><Input defaultValue={s.price} type="number" step="0.01" className="h-8" onBlur={(e) => update(s.id, { price: parseFloat(e.target.value) || 0 })} /></td>
                  <td className="p-1"><Input defaultValue={s.unit || ""} className="h-8" onBlur={(e) => update(s.id, { unit: e.target.value || null })} /></td>
                  <td className="p-1"><Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => del(s.id)}><Trash2 className="h-3.5 w-3.5" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
