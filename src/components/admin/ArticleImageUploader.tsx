import { useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';

interface ArticleImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  aspectRatio?: 'square' | 'video' | 'wide';
  maxSizeMB?: number;
}

const ArticleImageUploader = ({
  value,
  onChange,
  folder = 'general',
  placeholder = 'ইমেজ আপলোড করুন',
  aspectRatio = 'video',
  maxSizeMB = 5
}: ArticleImageUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const aspectClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    wide: 'aspect-[21/9]'
  };

  const handleUpload = useCallback(async (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      toast.error('শুধুমাত্র JPG, PNG, WEBP, GIF ফরম্যাট সাপোর্টেড');
      return;
    }

    const maxSize = maxSizeMB * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`ফাইল সাইজ ${maxSizeMB}MB এর বেশি হতে পারবে না`);
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const fileName = `${folder}/${timestamp}-${randomStr}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('article-images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('article-images')
        .getPublicUrl(data.path);

      onChange(publicUrl);
      toast.success('ইমেজ আপলোড সফল!');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploading(false);
    }
  }, [folder, maxSizeMB, onChange]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  }, [handleUpload]);

  const handleRemove = async () => {
    if (value) {
      try {
        const url = new URL(value);
        const pathParts = url.pathname.split('/');
        const bucketIndex = pathParts.findIndex(p => p === 'article-images');
        if (bucketIndex !== -1) {
          const filePath = pathParts.slice(bucketIndex + 1).join('/');
          await supabase.storage.from('article-images').remove([filePath]);
        }
      } catch (error) {
        console.error('Error removing file:', error);
      }
    }
    onChange('');
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2">
          <div className={`relative ${aspectClasses[aspectRatio]} rounded-lg overflow-hidden border border-border bg-muted`}>
            <img
              src={value}
              alt="Uploaded"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
              }}
            />
            <div className="absolute top-2 right-2 flex gap-1">
              <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading}>
                পরিবর্তন
              </Button>
              <Button size="sm" variant="destructive" onClick={handleRemove}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground truncate">{value}</p>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`
            relative ${aspectClasses[aspectRatio]} rounded-lg border-2 border-dashed cursor-pointer
            transition-colors flex flex-col items-center justify-center gap-2
            ${dragActive ? 'border-primary bg-primary/5' : 'border-border bg-muted/50 hover:border-muted-foreground hover:bg-muted'}
            ${uploading ? 'pointer-events-none opacity-70' : ''}
          `}
        >
          {uploading ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">আপলোড হচ্ছে...</span>
            </>
          ) : (
            <>
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              </div>
              <span className="text-sm font-medium text-foreground">{placeholder}</span>
              <span className="text-xs text-muted-foreground">ড্র্যাগ করুন বা ক্লিক করুন</span>
              <span className="text-xs text-muted-foreground">(Max {maxSizeMB}MB, JPG/PNG/WEBP/GIF)</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ArticleImageUploader;
