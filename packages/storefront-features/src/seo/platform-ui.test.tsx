import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SmartQuoteAboutPage, SmartQuoteContactPage } from '@palnadu/ui/smartquote-info-pages';
import { SmartQuoteLanding } from '@palnadu/ui/smartquote-landing';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { StorefrontsDirectory } from '@palnadu/ui/smartquote-storefronts';

describe('Simplified SmartQuote public platform UI', () => {
  it('renders desktop-only header Sign In, mobile drawer auth actions, and Storefronts last', () => {
    const html = renderToStaticMarkup(
      <SmartQuotePageShell currentPath="/about">
        <div>Body</div>
      </SmartQuotePageShell>,
    );
    expect(html).toContain('Home');
    expect(html).toContain('Storefronts');
    expect(html).toContain('About Us');
    expect(html).toContain('Contact Us');
    expect(html).toContain('Support');
    expect(html).toContain('aria-current="page"');
    expect(html.match(/>Sign In</g)?.length).toBe(2);
    expect(html).toContain('lg:inline-flex');
    expect(html).toContain('lg:hidden');
    expect(html).toContain('aria-label="Open navigation menu"');
    expect(html.indexOf('>Support<')).toBeLessThan(html.indexOf('>Storefronts<'));
    expect(html.lastIndexOf('>Support<')).toBeLessThan(html.lastIndexOf('>Storefronts<'));
  });

  it('keeps Home page concise without FAQs and places customer FAQs on Contact Us', () => {
    const homeHtml = renderToStaticMarkup(<SmartQuoteLanding />);
    expect(homeHtml).toContain('Online Product Catalogues');
    expect(homeHtml).toContain('How It Works');
    expect(homeHtml).toContain('Before SmartQuote vs. After SmartQuote');
    expect(homeHtml).toContain('Key Features');
    expect(homeHtml).not.toContain('Frequently Asked Questions');
    expect(homeHtml).not.toContain('Sign In');

    const contactHtml = renderToStaticMarkup(<SmartQuoteContactPage />);
    expect(contactHtml).toContain('Frequently Asked Questions');
    expect(contactHtml).toContain(
      'How are shop data and customer details kept secure and private?',
    );
    expect(contactHtml).toContain(
      'Does SmartQuote work on mobile phones and support accessibility?',
    );
  });

  it('includes How It Works inside About Us', () => {
    const aboutHtml = renderToStaticMarkup(<SmartQuoteAboutPage />);
    expect(aboutHtml).toContain('About Us');
    expect(aboutHtml).toContain('How It Works');
    expect(aboutHtml).toContain('Create your shop');
    expect(aboutHtml).toContain('Send PDF quotes');
  });

  it('renders clean storefront directory links without slug pills', () => {
    const html = renderToStaticMarkup(
      <StorefrontsDirectory
        shops={[
          {
            slug: 'apex-cctv',
            name: 'Apex CCTV',
            isDefault: false,
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ]}
      />,
    );
    expect(html).toContain('Apex CCTV');
    expect(html).toContain('href="/s/apex-cctv"');
    expect(html).not.toContain('/s/apex-cctv</span>');
  });
});
