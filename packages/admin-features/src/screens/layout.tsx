'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ErrorBoundary } from '@palnadu/ui/error-boundary';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';
import { LoadingState } from '@palnadu/ui/loading-state';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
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

        {/* Mobile Sidebar Drawer */}
        <MobileNavDrawer
          id="mobile-sidebar"
          side="left"
          open={isMobileMenuOpen}
          title="Menu"
          onClose={() => setIsMobileMenuOpen(false)}
        >
          <AdminNav showMobileStorefront onItemClick={() => setIsMobileMenuOpen(false)} />
        </MobileNavDrawer>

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
