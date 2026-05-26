import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { ContentBlock } from '@/types/contentBlocks';

interface AIFormatterModalProps {
  open: boolean;
  onClose: () => void;
  onFormat: (blocks: ContentBlock[]) => void;
}

const AIFormatterModal = ({ open, onClose, onFormat }: AIFormatterModalProps) => {
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFormat = async () => {
    if (!rawText.trim()) {
      toast.error('টেক্সট লিখুন');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('format-article-content', {
        body: { rawText: rawText.trim() }
      });

      if (error) throw error;

      if (data?.blocks && Array.isArray(data.blocks)) {
        onFormat(data.blocks);
        toast.success(`${data.blocks.length}টি ব্লক তৈরি হয়েছে!`);
        setRawText('');
        onClose();
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error: any) {
      console.error('AI format error:', error);
      toast.error(error.message || 'ফরম্যাটিং ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            AI দিয়ে কন্টেন্ট ফরম্যাট করুন
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              Raw text পেস্ট করুন। AI স্বয়ংক্রিয়ভাবে structured content blocks এ convert করবে।
              <br />
              <span className="text-xs">বিশেষ instruction দিতে <code className="bg-muted px-1 rounded">((...))  </code> ব্যবহার করুন।</span>
            </p>
            <Textarea
              value={rawText}
              onChange={e => setRawText(e.target.value)}
              placeholder="আপনার raw text এখানে পেস্ট করুন..."
              rows={12}
              className="font-mono text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>বাতিল</Button>
            <Button onClick={handleFormat} disabled={loading || !rawText.trim()} className="bg-purple-600 hover:bg-purple-700 text-white">
              {loading ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />ফরম্যাট হচ্ছে...</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" />ফরম্যাট করুন</>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AIFormatterModal;
