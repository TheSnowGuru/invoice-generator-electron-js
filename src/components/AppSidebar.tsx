import { NavLink } from 'react-router-dom';
import {
  IconClients,
  IconDashboard,
  IconInvoices,
  IconOffers,
  IconReports,
  IconSettings,
  IconSidebarCollapse,
  IconSidebarExpand,
} from './icons';

const STORAGE_KEY = 'mf.sidebarCollapsed';

const navItems = [
  { to: '/', end: true, label: 'Dashboard', Icon: IconDashboard },
  { to: '/invoices', label: 'Invoices', Icon: IconInvoices },
  { to: '/offers', label: 'Offers', Icon: IconOffers },
  { to: '/clients', label: 'Clients', Icon: IconClients },
  { to: '/reports', label: 'Reports', Icon: IconReports },
  { to: '/settings', label: 'Settings', Icon: IconSettings },
] as const;

export function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
  } catch {
    /* ignore */
  }
}

type AppSidebarProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  companyName: string;
};

export function AppSidebar({ collapsed, onToggleCollapsed, companyName }: AppSidebarProps) {
  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`} aria-label="Main">
      <div className="sidebar-top">
        <div className="brand">
          <div className="brand-mark" title="MyFinance">
            MF
          </div>
          <div className="brand-text">
            <h1>MyFinance</h1>
            <p>{companyName || 'Offline · UK'}</p>
          </div>
        </div>
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <IconSidebarExpand /> : <IconSidebarCollapse />}
        </button>
      </div>

      <nav className="nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? item.end : undefined}
            title={collapsed ? item.label : undefined}
          >
            <span className="nav-icon" aria-hidden>
              <item.Icon />
            </span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-footer-text">
          Data stored locally as JSON
          <br />
          PDFs → Documents/MyFinance
        </span>
      </div>
    </aside>
  );
}
