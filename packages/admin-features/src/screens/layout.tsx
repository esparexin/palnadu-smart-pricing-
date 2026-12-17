'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ErrorBoundary } from '@palnadu/ui/error-boundary';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';
import { LoadingState } from '@palnadu/ui/loading-state';
import { AdminHeader } from '../components/admin-header';
import { AdminNav } from '../components/admin-nav';
import { CatalogueTabs } from '../components/admin/catalogue-tabs';
import { AuthProvider, useAuth } from '../context/auth-context';
import { canAccessAdminPath } from '../lib/admin-route-permissions';

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isLoading,
    isAuthenticated,
    authError,
    sessionExpired,
    refreshUser,
    activeShopId,
    hasAnyPermission,
  } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !authError && !isLoginPage) {
      router.replace(sessionExpired ? '/login?reason=session_expired' : '/login');
    }
  }, [isLoading, isAuthenticated, authError, sessionExpired, isLoginPage, router]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  if (isLoginPage) {
    return <main className="min-h-screen bg-slate-100">{children}</main>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoadingState
          label="Authenticating session..."
          description="Verifying credentials and permissions with Palnadu backend."
        />
      </div>
    );
  }

  if (authError) {
    return (
      <HttpErrorPage
        error={authError}
        variant="admin"
        homeHref="/admin"
        homeLabel="Retry Workspace"
        loginHref="/login"
        onRetry={() => void refreshUser()}
      />
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const hasRouteAccess = canAccessAdminPath(pathname, hasAnyPermission);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <AdminHeader
        isMobileMenuOpen={isMobileMenuOpen}
        onMobileMenuToggle={() => setIsMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 bg-white p-4">
          <div className="sticky top-20">
            <h2 className="mb-3 px-3 font-semibold text-xs text-slate-400 uppercase tracking-wider">
              Management
            </h2>
            <AdminNav />
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              id="mobile-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              className="fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-white p-4 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="font-bold text-slate-900 text-lg">Menu</span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="touch-target inline-flex items-center justify-center rounded-md p-2 text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  aria-label="Close navigation menu"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <AdminNav showMobileStorefront onItemClick={() => setIsMobileMenuOpen(false)} />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 focus:outline-none"
        >
          <div key={activeShopId ?? 'default'}>
            {hasRouteAccess ? (
              <>
                <CatalogueTabs />
                <ErrorBoundary title="Module rendering error">{children}</ErrorBoundary>
              </>
            ) : (
              <HttpErrorPage
                status={403}
                variant="admin"
                embedded
                homeHref="/admin"
                homeLabel="Return to Dashboard"
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminShell>{children}</AdminShell>
    </AuthProvider>
  );
}
