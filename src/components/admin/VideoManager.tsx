import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save, Video,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface FaqVideo {
  id: string;
  title: string;
  youtube_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const extractYoutubeId = (url: string): string | null => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
};

const VideoManager = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: "", youtube_url: "" });

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ["admin-faq-videos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq_videos")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as FaqVideo[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async (video: { title: string; youtube_url: string }) => {
      const maxOrder = videos.length > 0 ? Math.max(...videos.map((v) => v.sort_order)) : 0;
      const { error } = await supabase
        .from("faq_videos")
        .insert({ ...video, sort_order: maxOrder + 1 });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-videos"] });
      setShowForm(false);
      setFormData({ title: "", youtube_url: "" });
      toast.success("ভিডিও যোগ করা হয়েছে");
    },
    onError: () => toast.error("ভিডিও যোগ করতে সমস্যা হয়েছে"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; title?: string; youtube_url?: string; is_active?: boolean }) => {
      const { error } = await supabase.from("faq_videos").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-videos"] });
      setEditingId(null);
      toast.success("ভিডিও আপডেট হয়েছে");
    },
    onError: () => toast.error("আপডেট করতে সমস্যা হয়েছে"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("faq_videos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-videos"] });
      toast.success("ভিডিও ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const handleSwap = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= videos.length) return;
    const current = videos[index];
    const target = videos[targetIndex];
    await Promise.all([
      supabase.from("faq_videos").update({ sort_order: target.sort_order }).eq("id", current.id),
      supabase.from("faq_videos").update({ sort_order: current.sort_order }).eq("id", target.id),
    ]);
    queryClient.invalidateQueries({ queryKey: ["admin-faq-videos"] });
  };

  const videoId = extractYoutubeId(formData.youtube_url);

  if (isLoading) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Video className="h-5 w-5" /> ভিডিও ম্যানেজমেন্ট
        </h2>
        <Button size="sm" onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          {showForm ? <><X className="h-4 w-4 mr-1" /> বাতিল</> : <><Plus className="h-4 w-4 mr-1" /> নতুন ভিডিও</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <div className="space-y-2">
            <Label>ভিডিওর শিরোনাম</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="যেমন: কীভাবে অর্ডার করবেন"
            />
          </div>
          <div className="space-y-2">
            <Label>YouTube লিংক</Label>
            <Input
              value={formData.youtube_url}
              onChange={(e) => setFormData({ ...formData, youtube_url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          {videoId && (
            <div className="rounded-lg overflow-hidden border border-border">
              <img
                src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                alt="থাম্বনেইল প্রিভিউ"
                className="w-full max-w-xs"
              />
            </div>
          )}
          <Button
            size="sm"
            onClick={() => addMutation.mutate(formData)}
            disabled={!formData.title || !formData.youtube_url || !videoId || addMutation.isPending}
          >
            <Save className="h-4 w-4 mr-1" /> সংরক্ষণ করুন
          </Button>
        </div>
      )}

      <div className="space-y-2">
        {videos.map((video, index) => {
          const vid = extractYoutubeId(video.youtube_url);
          return (
            <div key={video.id} className="bg-card border border-border rounded-lg p-3">
              {editingId === video.id ? (
                <EditVideoForm
                  video={video}
                  onSave={(data) => updateMutation.mutate({ id: video.id, ...data })}
                  onCancel={() => setEditingId(null)}
                  isPending={updateMutation.isPending}
                />
              ) : (
                <div className="flex items-center gap-3">
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleSwap(index, "up")} disabled={index === 0}>
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleSwap(index, "down")} disabled={index === videos.length - 1}>
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>
                  {vid && (
                    <img
                      src={`https://img.youtube.com/vi/${vid}/default.jpg`}
                      alt={video.title}
                      className="w-16 h-12 object-cover rounded"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm truncate">{video.title}</p>
                    <p className="text-muted-foreground text-xs truncate">{video.youtube_url}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={video.is_active}
                      onCheckedChange={(checked) => updateMutation.mutate({ id: video.id, is_active: checked })}
                    />
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingId(video.id)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>নিশ্চিত করুন</AlertDialogTitle>
                          <AlertDialogDescription>এই ভিডিওটি স্থায়ীভাবে মুছে ফেলা হবে।</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>বাতিল</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(video.id)}>ডিলিট</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {videos.length === 0 && (
          <p className="text-center text-muted-foreground py-4 text-sm">কোনো ভিডিও নেই। উপরের বাটনে ক্লিক করে যোগ করুন।</p>
        )}
      </div>
    </div>
  );
};

const EditVideoForm = ({
  video,
  onSave,
  onCancel,
  isPending,
}: {
  video: FaqVideo;
  onSave: (data: { title: string; youtube_url: string }) => void;
  onCancel: () => void;
  isPending: boolean;
}) => {
  const [title, setTitle] = useState(video.title);
  const [url, setUrl] = useState(video.youtube_url);
  const vid = extractYoutubeId(url);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>শিরোনাম</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>YouTube লিংক</Label>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      {vid && (
        <img src={`https://img.youtube.com/vi/${vid}/mqdefault.jpg`} alt="প্রিভিউ" className="w-40 rounded" />
      )}
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave({ title, youtube_url: url })} disabled={isPending || !vid}>
          <Save className="h-4 w-4 mr-1" /> সংরক্ষণ
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>বাতিল</Button>
      </div>
    </div>
  );
};

export default VideoManager;
