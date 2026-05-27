import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface QuickMediaGroup {
  id: string;
  title: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuickMediaItem {
  id: string;
  group_id: string;
  type: "image" | "video" | "voice" | "file";
  url: string;
  storage_path: string | null;
  caption: string | null;
  mime_type: string | null;
  file_size: number | null;
  sort_order: number;
  created_at: string;
}

export const useQuickMediaGroups = (includeInactive = false) => {
  return useQuery({
    queryKey: ["quick-media-groups", includeInactive],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      let q = supabase.from("quick_media_groups").select("*").order("sort_order").order("created_at");
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as QuickMediaGroup[];
    },
  });
};

export const useQuickMediaItems = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ["quick-media-items", groupId],
    enabled: !!groupId,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quick_media_items")
        .select("*")
        .eq("group_id", groupId!)
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return (data || []) as QuickMediaItem[];
    },
  });
};

export const useAllQuickMediaItems = () => {
  return useQuery({
    queryKey: ["quick-media-items-all"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quick_media_items")
        .select("*")
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return (data || []) as QuickMediaItem[];
    },
  });
};
