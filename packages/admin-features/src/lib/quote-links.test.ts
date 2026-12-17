import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildShopProductPath, buildShopStorefrontPath } from '@palnadu/contracts';
import { buildAbsolutePublicUrl, buildStorefrontHref, copyPublicQuoteLink } from './quote-links.js';

describe('Get Quote links helper', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('builds canonical storefront and product paths for default and non-default shops', () => {
    expect(buildShopStorefrontPath('palnadu-default', true)).toBe('/');
    expect(buildShopStorefrontPath('laptop-world', false)).toBe('/s/laptop-world');
    expect(buildShopProductPath('palnadu-default', 'dome-camera', true)).toBe(
      '/products/dome-camera',
    );
    expect(buildShopProductPath('laptop-world', 'thinkpad-t14', false)).toBe(
      '/s/laptop-world/products/thinkpad-t14',
    );
  });

  it('resolves configured public origin without trailing slashes', () => {
    expect(buildStorefrontHref('/s/laptop-world')).toBe('/s/laptop-world');
    vi.stubEnv('NEXT_PUBLIC_STOREFRONT_URL', 'https://quotes.example.com///');
    expect(buildStorefrontHref('/s/laptop-world')).toBe(
      'https://quotes.example.com/s/laptop-world',
    );
    expect(buildAbsolutePublicUrl('/s/laptop-world/products/thinkpad-t14')).toBe(
      'https://quotes.example.com/s/laptop-world/products/thinkpad-t14',
    );
  });

  it('copies the link and notifies on clipboard success or failure', async () => {
    vi.stubEnv('NEXT_PUBLIC_STOREFRONT_URL', 'https://quotes.example.com');
    const writeText = vi.fn().mockResolvedValueOnce(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const notify = vi.fn().mockReturnValue('n-1');

    const ok = await copyPublicQuoteLink('/s/laptop-world', notify, 'Storefront link');
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('https://quotes.example.com/s/laptop-world');
    expect(notify).toHaveBeenCalledWith({
      type: 'success',
      message: 'Storefront link copied to clipboard.',
    });

    vi.stubGlobal('navigator', {});
    const failNotify = vi.fn().mockReturnValue('n-2');
    const failed = await copyPublicQuoteLink('/s/laptop-world', failNotify, 'Storefront link');
    expect(failed).toBe(false);
    expect(failNotify).toHaveBeenCalledWith({
      type: 'error',
      message: 'Unable to copy automatically. URL: https://quotes.example.com/s/laptop-world',
    });
  });
});
