import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { isSafeImageUrl } from '../utils/formatters';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export default function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  eager = false
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = isSafeImageUrl(src);

  if (failed || !validSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3EFEA] to-[#E4DDD3] text-[#4F524F] p-6 text-center ${className}`}
      >
        <Building2 className="w-8 h-8 text-[#B68D40] mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#1C1E1C]/80 max-w-[200px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
