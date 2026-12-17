export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Nén ảnh trên trình duyệt trước khi upload để tiết kiệm dung lượng Supabase Storage và tải nhanh hơn
 */
export async function compressImage(
  file: File,
  maxWidth = 1600,
  quality = 0.82
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

/**
 * Chuyển Blob/File thành DataURL khi chạy ở chế độ Local Demo (chưa kết nối Supabase)
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Tạo Google Maps Embed URL từ tọa độ hoặc địa chỉ
 */
export function buildMapEmbedUrl(lat?: string, lng?: string, address?: string): string {
  if (lat?.trim() && lng?.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(lat.trim())},${encodeURIComponent(lng.trim())}&z=16&output=embed`;
  }
  if (address?.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(address.trim())}&z=16&output=embed`;
  }
  return '';
}

export function buildMapShareUrl(lat?: string, lng?: string, address?: string): string {
  if (lat?.trim() && lng?.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lat.trim())},${encodeURIComponent(lng.trim())}`;
  }
  if (address?.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  }
  return '';
}

/**
 * Trích xuất src từ đoạn HTML <iframe src="..."> nếu người dùng dán nguyên thẻ iframe
 */
export function extractIframeSrc(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/src=["']([^"']+)["']/i);
  return match ? match[1] : trimmed;
}
