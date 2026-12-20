import React from 'react';
import type { Viewport } from 'next';
import './globals.css';
import '@palnadu/ui/storefront-motion.css';
import Providers from './providers';

export { privateMetadata as metadata } from '@palnadu/storefront-features/seo/site';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
