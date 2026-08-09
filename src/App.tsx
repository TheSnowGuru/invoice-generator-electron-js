import { Suspense, lazy, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppSidebar, readSidebarCollapsed, writeSidebarCollapsed } from './components/AppSidebar';
import { useAppStore } from './store';

// Route-level code splitting: each page (and its dependencies, e.g. the
// charting library used by the dashboard) loads on demand instead of
// being bundled into the initial startup payload.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const InvoicesPage = lazy(() => import('./pages/InvoicesPage'));
const OffersPage = lazy(() => import('./pages/OffersPage'));
const ClientsPage = lazy(() => import('./pages/ClientsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));

const titles: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Dashboard',
    subtitle: 'UK VAT overview and revenue at a glance',
  },
  '/invoices': {
    title: 'Invoices',
    subtitle: 'Create, track, and export branded PDF invoices',
  },
  '/offers': {
    title: 'Offers',
    subtitle: 'Professional quotations and proposals',
  },
  '/clients': {
    title: 'Clients',
    subtitle: 'Contacts and billing addresses',
  },
  '/reports': {
    title: 'Reports',
    subtitle: 'CSV exports for bookkeeping and analysis',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Company profile, branding, and bank details',
  },
};

export default function App() {
  const load = useAppStore((s) => s.load);
  const loaded = useAppStore((s) => s.loaded);
  const toast = useAppStore((s) => s.toast);
  const company = useAppStore((s) => s.company);
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarCollapsed);

  useEffect(() => {
    writeSidebarCollapsed(sidebarCollapsed);
  }, [sidebarCollapsed]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const theme = company?.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (company?.accentColor) {
      document.documentElement.style.setProperty('--accent', company.accentColor);
      document.documentElement.style.setProperty(
        '--accent-soft',
        `${company.accentColor}26`
      );
    }
  }, [company?.accentColor, company?.theme]);

  const meta = titles[location.pathname] ?? titles['/'];

  if (!loaded) {
    return (
      <div className="content" style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
        <div>
          <div className="brand-mark" style={{ margin: '0 auto 12px' }}>
            MF
          </div>
          <p style={{ color: 'var(--text-muted)' }}>Loading MyFinance…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-shell${sidebarCollapsed ? ' app-shell--sidebar-collapsed' : ''}`}>
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
        companyName={company.name || ''}
      />

      <div className="main">
        <header className="topbar">
          <div>
            <h2>{meta.title}</h2>
            <p className="subtitle">{meta.subtitle}</p>
          </div>
        </header>
        <main className="content">
          <Suspense fallback={<div className="empty">Loading…</div>}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
