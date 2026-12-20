import { describe, expect, it } from 'vitest';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import { extractClipboardImageFiles, filterValidImageFiles } from './image-clipboard.js';

describe('image-clipboard helpers', () => {
  it('filters unsupported formats, oversized files, and excess slots', () => {
    const validPng = new File([new Uint8Array(100)], 'cam.png', { type: 'image/png' });
    const badMime = new File([new Uint8Array(100)], 'doc.pdf', { type: 'application/pdf' });
    const tooBig = new File([new Uint8Array(11 * 1024 * 1024)], 'huge.jpg', {
      type: 'image/jpeg',
    });

    const result = filterValidImageFiles(
      [validPng, badMime, tooBig],
      PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT - 1,
    );
    expect(result.validFiles).toHaveLength(1);
    expect(result.validFiles[0]?.name).toBe('cam.png');
    expect(result.notice).toContain('doc.pdf (unsupported format)');
    expect(result.notice).toContain('huge.jpg (exceeds 10 MB)');
  });

  it('extracts image files from clipboard items and ignores non-image text items', () => {
    const imgFile = new File([new Uint8Array(50)], 'paste.png', { type: 'image/png' });
    const fakeTransfer = {
      items: [
        { kind: 'string', type: 'text/plain', getAsFile: () => null },
        { kind: 'file', type: 'image/png', getAsFile: () => imgFile },
      ],
      files: [],
    } as unknown as DataTransfer;

    const files = extractClipboardImageFiles(fakeTransfer);
    expect(files).toHaveLength(1);
    expect(files[0]).toBe(imgFile);
  });
});
