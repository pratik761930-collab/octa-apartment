export function formatINR(amount: number | string | undefined): string {
  const num = Number(amount);
  if (!num || Number.isNaN(num)) return 'Upon Request';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num);
}

export function cleanPhoneForWhatsApp(rawNumber = ''): string {
  const digits = String(rawNumber).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(rawNumber: string, message: string): string {
  const formatted = cleanPhoneForWhatsApp(rawNumber);
  if (!formatted) return '#contact';
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}

export function isValidIndianMobile(value = ''): boolean {
  const cleaned = value.replace(/[\s\-+]/g, '');
  return /^(91)?[6-9]\d{9}$/.test(cleaned);
}

export function formatFirestoreDate(ts: unknown): string {
  if (!ts) return '—';
  let date: Date;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    date = (ts as { toDate: () => Date }).toDate();
  } else {
    date = new Date(ts as string | number);
  }
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (
    url.startsWith('/assets/') ||
    url.startsWith('/src/assets/') ||
    url.startsWith('/uploads/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePublicUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('#') || (url.startsWith('/') && !url.startsWith('//'))) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeEmbedUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname.endsWith('.google.com'))
    );
  } catch {
    return false;
  }
}

export function isSafeExternalMapUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'share.google' ||
        parsed.hostname === 'maps.app.goo.gl' ||
        parsed.hostname === 'goo.gl' ||
        parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname.endsWith('.google.com'))
    );
  } catch {
    return false;
  }
}

export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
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
          if (blob) resolve(blob);
          else resolve(file);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file'));
    };
    img.src = objectUrl;
  });
}
