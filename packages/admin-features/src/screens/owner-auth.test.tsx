import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import AdminLoginPage from './login';
import OwnerLoginPage from './owner-login';
import OwnerRegisterPage from './owner-register';
import ForgotPasswordPage from './forgot-password';
import { AuthProvider } from '../context/auth-context';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe('Unified SmartQuote Auth UI', () => {
  it('renders unified Sign In with SmartQuote header navigation and register link', () => {
    const ownerHtml = renderToStaticMarkup(
      <NotificationProvider>
        <OwnerLoginPage />
      </NotificationProvider>,
    );
    expect(ownerHtml).toContain('Sign In');
    expect(ownerHtml).toContain('Register your shop');
    expect(ownerHtml).toContain('Home');
    expect(ownerHtml).toContain('Storefronts');
    expect(ownerHtml).toContain('About Us');
    expect(ownerHtml).toContain('Contact Us');
    expect(ownerHtml).toContain('Support');
    expect(ownerHtml).toContain('6-Digit Security PIN');
    expect(ownerHtml).not.toContain('Platform Administrator Sign In');

    const adminHtml = renderToStaticMarkup(
      <NotificationProvider>
        <AuthProvider>
          <AdminLoginPage />
        </AuthProvider>
      </NotificationProvider>,
    );
    expect(adminHtml).toContain('Platform Admin Sign In');
    expect(adminHtml).toContain('type="password"');
    expect(adminHtml).not.toContain('6-Digit Security PIN');
  });

  it('renders registration and forgot-password forms inside the unified SmartQuote navigation shell', () => {
    const html = renderToStaticMarkup(
      <NotificationProvider>
        <OwnerRegisterPage />
      </NotificationProvider>,
    );
    expect(html).toContain('Create Your SmartQuote Shop');
    expect(html).toContain('/terms');
    expect(html).toContain('/privacy');
    expect(html).toContain('Storefronts');

    const forgotHtml = renderToStaticMarkup(<ForgotPasswordPage />);
    expect(forgotHtml).toContain('Reset Your 6-Digit PIN');
    expect(forgotHtml).toContain('Support');
    expect(html).toContain('6-Digit Security PIN');
  });
});
