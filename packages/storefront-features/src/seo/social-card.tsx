import React from 'react';
import { ImageResponse } from 'next/og';
import { siteName } from './site';

export function GET() {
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
      <div style={{ color: '#93c5fd', fontSize: 44, marginBottom: 36 }}>{siteName}</div>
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
