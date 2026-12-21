'use client';

import React, { useState } from 'react';
import { preload } from 'react-dom';

interface CatalogueImageProps {
  src: string;
  alt: string;
  className: string;
  sizes: string;
  priority?: boolean;
}

const LOCAL_UPLOAD_RE = /^\/uploads\/[a-zA-Z0-9_/-]+\.(?:webp|png|jpe?g|avif)$/i;

function nextImageUrl(src: string, width: number, quality: number): string {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

function selectWidthsAndQuality(sizes: string): {
  widths: number[];
  fallbackWidth: number;
  quality: number;
} {
  if (sizes === '64px') {
    return { widths: [64, 128], fallbackWidth: 128, quality: 70 };
  }
  if (sizes.includes('600px')) {
    return { widths: [480, 640, 750, 1080, 1200], fallbackWidth: 750, quality: 75 };
  }
  return { widths: [320, 480, 640, 750], fallbackWidth: 640, quality: 70 };
}

export function CatalogueImage({
  src,
  alt,
  className,
  sizes,
  priority = false,
}: CatalogueImageProps) {
  const [failed, setFailed] = useState<string>();
  const [directFailed, setDirectFailed] = useState<string>();
  const isUnresolvable =
    directFailed === src || src.startsWith('https://media.smartquote.example/');
  const isOptimizable = !isUnresolvable && failed !== src && LOCAL_UPLOAD_RE.test(src);

  if (isOptimizable) {
    const { widths, fallbackWidth, quality } = selectWidthsAndQuality(sizes);
    const srcSet = widths.map((w) => `${nextImageUrl(src, w, quality)} ${w}w`).join(', ');
    const fallbackSrc = nextImageUrl(src, fallbackWidth, quality);
    if (priority) {
      preload(fallbackSrc, {
        as: 'image',
        imageSrcSet: srcSet,
        imageSizes: sizes,
        fetchPriority: 'high',
      });
    }
    return (
      <img
        onError={() => setFailed(src)}
        src={fallbackSrc}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        className={className}
      />
    );
  }

  if (isUnresolvable) {
    return (
      <span
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-slate-50 text-slate-300"
      >
        <svg
          className="h-8 w-8"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </span>
    );
  }

  if (priority) {
    preload(src, { as: 'image', fetchPriority: 'high' });
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setDirectFailed(src)}
      className={`absolute inset-0 ${className}`}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'sync' : 'async'}
    />
  );
}
