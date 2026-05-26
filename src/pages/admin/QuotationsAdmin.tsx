import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Phone, Mail, Calendar, Package, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  contacted: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
};

const statusLabels: Record<string, string> = {
  pending: "পেন্ডিং",
  contacted: "যোগাযোগ হয়েছে",
  completed: "সম্পন্ন",
};

const QuotationsAdmin = () => {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ["admin-quotations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quotation_requests" as any)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("quotation_requests" as any)
        .update({ status } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-quotations"] });
      toast.success("স্ট্যাটাস আপডেট হয়েছে");
    },
  });

  const deleteQuotation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("quotation_requests" as any)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-quotations"] });
      toast.success("ডিলিট হয়েছে");
    },
  });

  const filtered = filterStatus === "all" ? quotations : quotations.filter((q: any) => q.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">কোটেশন রিকোয়েস্ট</h1>
          <p className="text-sm text-muted-foreground mt-1">মোট {quotations.length}টি রিকোয়েস্ট</p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব ({quotations.length})</SelectItem>
            <SelectItem value="pending">পেন্ডিং ({quotations.filter((q: any) => q.status === "pending").length})</SelectItem>
            <SelectItem value="contacted">যোগাযোগ হয়েছে ({quotations.filter((q: any) => q.status === "contacted").length})</SelectItem>
            <SelectItem value="completed">সম্পন্ন ({quotations.filter((q: any) => q.status === "completed").length})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-muted-foreground">লোড হচ্ছে...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>কোনো কোটেশন নেই</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q: any) => (
            <div key={q.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-foreground">{q.name}</h3>
                    <Badge className={`text-[10px] ${statusColors[q.status] || statusColors.pending}`}>
                      {statusLabels[q.status] || q.status}
                    </Badge>
                  </div>
                  {q.product_name && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Package size={11} /> {q.product_name}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Select
                    value={q.status}
                    onValueChange={(val) => updateStatus.mutate({ id: q.id, status: val })}
                  >
                    <SelectTrigger className="h-7 text-[10px] w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">পেন্ডিং</SelectItem>
                      <SelectItem value="contacted">যোগাযোগ হয়েছে</SelectItem>
                      <SelectItem value="completed">সম্পন্ন</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm("ডিলিট করতে চান?")) deleteQuotation.mutate(q.id);
                    }}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                {q.phone && (
                  <a href={`tel:${q.phone}`} className="flex items-center gap-1 hover:text-primary">
                    <Phone size={11} /> {q.phone}
                  </a>
                )}
                {q.email && (
                  <a href={`mailto:${q.email}`} className="flex items-center gap-1 hover:text-primary">
                    <Mail size={11} /> {q.email}
                  </a>
                )}
                {q.quantity && <span>পরিমাণ: {q.quantity}</span>}
                <span className="flex items-center gap-1">
                  <Calendar size={11} />
                  {new Date(q.created_at).toLocaleDateString("bn-BD")}
                </span>
              </div>

              {q.description && (
                <p className="text-xs text-foreground/70 bg-muted/30 rounded-lg p-2 whitespace-pre-line">{q.description}</p>
              )}

              {q.file_url && (
                <a href={q.file_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[11px] text-primary hover:underline bg-primary/5 border border-primary/20 rounded-lg px-2.5 py-1.5">
                  <FileText size={12} /> ফাইল দেখুন
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuotationsAdmin;
