import React from 'react';
import { ImageResponse } from 'next/og';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        background: '#047857',
        fontSize: 32,
        fontWeight: 700,
        width: 64,
        height: 64,
        borderRadius: 12,
      }}
    >
      SQ
    </div>,
    { width: 64, height: 64 },
  );
}
