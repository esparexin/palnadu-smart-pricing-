import React from 'react';
import { ImageResponse } from 'next/og';
import { SlugSchema } from '@palnadu/contracts';
import { readShop } from './catalogue';
import { siteName } from './site';

export async function GET(request: Request) {
  let heading: string = siteName;
  try {
    const slug = new URL(request.url).searchParams.get('shopSlug');
    if (slug && SlugSchema.safeParse(slug).success) {
      const shop = await readShop(slug);
      if (shop) heading = shop.tradingName || shop.name;
    }
  } catch {
    // Fall back to default branding
  }

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        padding: 96,
        background: '#0f172a',
        color: 'white',
        fontSize: 76,
      }}
    >
      <div style={{ color: '#93c5fd', fontSize: 44, marginBottom: 36 }}>{heading}</div>
      Commercial equipment
      <div>Catalogue &amp; quotations</div>
    </div>,
    { width: 1200, height: 630 },
  );
}

export function Icon() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        background: '#2563eb',
        fontSize: 46,
        width: 64,
        height: 64,
        borderRadius: 12,
      }}
    >
      P
    </div>,
    { width: 64, height: 64 },
  );
}
