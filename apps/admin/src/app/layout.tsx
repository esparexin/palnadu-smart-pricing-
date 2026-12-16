import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { ConnectivityBanner } from '@palnadu/ui/connectivity-banner';
import { NotificationBanner } from '@palnadu/ui/notification-banner';
import { NotificationProvider } from '@palnadu/ui/notification-context';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'SmartQuote — Powered by Palnadu.dev | Administration Portal',
  description: 'Authenticated administration portal for SmartQuote — Powered by Palnadu.dev.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <NotificationProvider>
          <ConnectivityBanner />
          <NotificationBanner variant="floating" />
          {children}
        </NotificationProvider>
      </body>
    </html>
  );
}
