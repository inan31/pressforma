import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { compressImage, formatBytes } from '@/utils/imageCompression';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  bucket: string;
  folder?: string;
  label?: string;
  aspectRatio?: 'square' | 'cover' | 'auto';
}

export default function ImageUploader({
  value,
  onChange,
  bucket,
  folder = '',
  label = 'ছবি আপলোড করুন',
  aspectRatio = 'auto',
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const original = e.target.files?.[0];
    if (!original) return;

    // Validate file type
    if (!original.type.startsWith('image/')) {
      toast({
        title: 'ত্রুটি',
        description: 'শুধুমাত্র ছবি ফাইল আপলোড করা যাবে',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 20MB raw — will be compressed)
    if (original.size > 20 * 1024 * 1024) {
      toast({
        title: 'ত্রুটি',
        description: 'ছবির সাইজ ২০ মেগাবাইটের বেশি হতে পারবে না',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);

    try {
      // Compress in browser before upload
      const file = await compressImage(original, { maxDimension: 1600, targetBytes: 180 * 1024 });
      const saved = Math.max(0, original.size - file.size);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = folder ? `${folder}/${fileName}` : fileName;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { contentType: file.type });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      onChange(urlData.publicUrl);
      toast({
        title: 'সফল!',
        description: saved > 50 * 1024 ? `ছবি আপলোড হয়েছে (সেভ ${formatBytes(saved)})` : 'ছবি আপলোড হয়েছে',
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'ত্রুটি',
        description: 'ছবি আপলোড ব্যর্থ হয়েছে',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = () => {
    onChange('');
  };

  const aspectClasses = {
    square: 'aspect-square',
    cover: 'aspect-video',
    auto: '',
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className={`relative rounded-lg overflow-hidden border ${aspectClasses[aspectRatio]}`}>
          <img
            src={value}
            alt="Uploaded"
            className="w-full h-full object-cover"
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 h-8 w-8"
            onClick={handleRemove}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors ${aspectClasses[aspectRatio]}`}
        >
          {uploading ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-2">আপলোড হচ্ছে...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full">
              <ImageIcon className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-2">{label}</p>
              <p className="text-xs text-muted-foreground">সর্বোচ্চ ৫MB</p>
            </div>
          )}
        </div>
      )}

      {!value && !uploading && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          className="w-full"
        >
          <Upload className="h-4 w-4 mr-2" />
          {label}
        </Button>
      )}
    </div>
  );
}
