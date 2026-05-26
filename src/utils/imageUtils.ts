export const getImageUrl = (imagePath: string | null | undefined): string | null => {
  if (!imagePath || imagePath.trim() === '') return null;
  
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  
  if (imagePath.includes('/src/assets/') || imagePath.includes('src/assets/')) {
    console.warn(`Invalid image path detected: ${imagePath}. Use proper URLs or upload to storage.`);
    return null;
  }
  
  if (imagePath.startsWith('/')) {
    return imagePath;
  }
  
  return imagePath;
};

export const isValidImageUrl = (imagePath: string | null | undefined): boolean => {
  if (!imagePath) return false;
  
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return true;
  }
  
  if (imagePath.includes('/src/assets/') || imagePath.includes('src/assets/')) {
    return false;
  }
  
  if (imagePath.startsWith('/')) {
    return true;
  }
  
  return false;
};

export const normalizeUrl = (url: string | null | undefined): string | null => {
  if (!url || url.trim() === '') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `https://${trimmed}`;
};
