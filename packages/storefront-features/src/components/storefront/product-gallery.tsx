'use client';

import React from 'react';
import { CatalogueImage } from './catalogue-image';
import { GalleryArrowButton, GalleryThumbnailsRow } from './product-gallery-controls';
import { ProductGalleryZoomModal } from './product-gallery-zoom';
import { useProductGallery } from './use-product-gallery';

export interface ProductGalleryProps {
  images: Array<{ url: string; altText: string; isPrimary: boolean }>;
  productName: string;
}

function EmptyGalleryPlaceholder() {
  return (
    <div className="flex h-full w-full items-center justify-center p-3 text-slate-300">
      <svg
        className="h-12 w-12"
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
    </div>
  );
}

/** Swipeable gallery with centered navigation arrows and separate thumbnail strip. */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const g = useProductGallery(images);

  return (
    <div className="space-y-2.5">
      <div className="relative aspect-[4/3] max-h-[320px] w-full overflow-hidden rounded-xl border border-line bg-white sm:max-h-[400px] lg:aspect-[5/4] lg:max-h-[440px]">
        {images.length === 0 ? (
          <EmptyGalleryPlaceholder />
        ) : (
          <div
            ref={g.hasMultiple ? g.trackRef : undefined}
            onScroll={g.hasMultiple ? g.handleTrackScroll : undefined}
            onKeyDown={g.hasMultiple ? g.handleKeyDown : undefined}
            tabIndex={g.hasMultiple ? 0 : undefined}
            role={g.hasMultiple ? 'region' : undefined}
            aria-roledescription={g.hasMultiple ? 'carousel' : undefined}
            aria-label={g.hasMultiple ? `${productName} image gallery` : undefined}
            className={
              g.hasMultiple
                ? 'sq-no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth motion-reduce:scroll-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus'
                : 'h-full w-full'
            }
          >
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => g.setZoomOpen(true)}
                aria-label={`Enlarge ${img.altText || `${productName}${g.hasMultiple ? ` image ${idx + 1}` : ''}`}`}
                className={`flex h-full w-full shrink-0 cursor-zoom-in items-center justify-center p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-focus ${g.hasMultiple ? 'snap-center' : ''}`}
              >
                <span className="relative block h-full w-full">
                  <CatalogueImage
                    priority={idx === g.primaryIdx}
                    sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 94vw"
                    src={img.url}
                    alt={img.altText || `${productName}${g.hasMultiple ? ` view ${idx + 1}` : ''}`}
                    className="h-full w-full object-contain"
                  />
                </span>
              </button>
            ))}
          </div>
        )}

        {g.hasMultiple && (
          <>
            <GalleryArrowButton
              direction="prev"
              onClick={() => g.selectSlide((g.selectedIndex - 1 + images.length) % images.length)}
            />
            <GalleryArrowButton
              direction="next"
              onClick={() => g.selectSlide((g.selectedIndex + 1) % images.length)}
            />
          </>
        )}
      </div>

      {g.hasMultiple && (
        <GalleryThumbnailsRow
          images={images}
          productName={productName}
          selectedIndex={g.selectedIndex}
          onSelect={g.selectSlide}
        />
      )}

      <ProductGalleryZoomModal
        open={g.zoomOpen}
        images={images}
        productName={productName}
        activeIndex={g.selectedIndex}
        onSelectIndex={g.selectSlide}
        onClose={() => g.setZoomOpen(false)}
      />
    </div>
  );
}
