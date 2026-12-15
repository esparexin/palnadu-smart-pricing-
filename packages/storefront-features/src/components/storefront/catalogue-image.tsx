import React, { useState } from 'react';
import Image from 'next/image';

interface CatalogueImageProps {
  src: string;
  alt: string;
  className: string;
  sizes: string;
  priority?: boolean;
}

export function CatalogueImage({
  src,
  alt,
  className,
  sizes,
  priority = false,
}: CatalogueImageProps) {
  const [failed, setFailed] = useState<string>();
  // Only public local uploads are eligible for server-side resizing.
  if (failed !== src && /^\/uploads\/[a-zA-Z0-9_/-]+\.(?:webp|png|jpe?g|avif)$/i.test(src)) {
    return (
      <Image
        onError={() => setFailed(src)}
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
      />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  );
}
