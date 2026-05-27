import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface QuickSnippet {
  id: string;
  title: string;
  content: string;
  category: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useQuickSnippets = (includeInactive = false) => {
  return useQuery({
    queryKey: ["quick-snippets", includeInactive],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      let q = supabase.from("quick_snippets").select("*").order("sort_order").order("created_at");
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as QuickSnippet[];
    },
  });
};
