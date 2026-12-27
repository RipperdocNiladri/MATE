import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  HelpCircle,
  Home,
  LayoutDashboard,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { ImportModal } from './ImportModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/planner', label: 'Planner', icon: Calendar },
  { to: '/notes', label: 'Notes', icon: BookOpen },
  { to: '/progress', label: 'Progress', icon: BarChart2 },
  { to: '/focus', label: 'Focus', icon: Clock },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/focus', label: 'Focus', icon: Clock },
  { to: '/planner', label: 'Planner', icon: Calendar },
  { to: '/settings', label: 'Profile', icon: User },
];

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  hideSearch?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ children, title, hideSearch = false }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, playlists, notes, sidebarCollapsed, setSidebarCollapsed } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { playlists: [], notes: [] };
    return {
      playlists: playlists
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.channelName.toLowerCase().includes(q) ||
            p.lectures.some((l) => l.title.toLowerCase().includes(q))
        )
        .slice(0, 4),
      notes: notes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, playlists, notes]);

  const hasResults = searchResults.playlists.length > 0 || searchResults.notes.length > 0;

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-border bg-surface sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[236px]'
        }`}
      >
        <div className={`h-16 px-4 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <Link to="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg">
            {sidebarCollapsed ? (
              <span className="h-9 w-9 inline-flex items-center justify-center rounded-[10px] bg-pastel-sage-soft border border-pastel-sage/50 text-pastel-sage-ink font-display font-bold text-sm">
                M
              </span>
            ) : (
              <BrandLogo subtitle />
            )}
          </Link>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || (to === '/library' && pathname.startsWith('/playlist/'));
            return (
              <Link
                key={to}
                to={to}
                title={sidebarCollapsed ? label : undefined}
                className={`flex items-center gap-3 px-3 h-10 rounded-btn text-sm font-medium transition-colors ${
                  active
                    ? 'bg-pastel-sky-soft text-pastel-sky-ink'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2 : 1.75} />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-border space-y-1">
          <Link
            to="/settings"
            title={sidebarCollapsed ? 'Settings' : undefined}
            className={`flex items-center gap-3 px-3 h-10 rounded-btn text-sm font-medium transition-colors ${
              pathname === '/settings'
                ? 'bg-pastel-sky-soft text-pastel-sky-ink'
                : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
            } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
          >
            <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            {!sidebarCollapsed && <span>Settings</span>}
          </Link>
          <Link
            to="/help"
            title={sidebarCollapsed ? 'Help & Support' : undefined}
            className={`flex items-center gap-3 px-3 h-10 rounded-btn text-sm font-medium transition-colors ${
              pathname === '/help'
                ? 'bg-pastel-sky-soft text-pastel-sky-ink'
                : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
            } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            {!sidebarCollapsed && <span>Help & Support</span>}
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 md:px-6 border-b border-border bg-canvas/95 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-secondary transition-colors shrink-0"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <Link to="/" className="md:hidden shrink-0">
              <BrandLogo size="sm" />
            </Link>

            {title && (
              <h1 className="hidden lg:block font-display font-semibold text-base text-ink truncate mr-2">
                {title}
              </h1>
            )}

            {!hideSearch && (
              <div className="relative flex-1 max-w-md hidden sm:block">
                <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved videos, playlists, and notes"
                  className="w-full h-9 pl-9 pr-3 rounded-btn border border-border bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
                {searchOpen && searchQuery.trim() && (
                  <div className="absolute left-0 right-0 mt-1.5 rounded-card border border-border bg-surface shadow-popover p-2 z-40">
                    {!hasResults ? (
                      <p className="text-xs text-ink-muted px-2.5 py-2">No matching lectures or notes.</p>
                    ) : (
                      <div className="space-y-2">
                        {searchResults.playlists.length > 0 && (
                          <div>
                            <p className="text-[11px] font-medium text-ink-muted px-2.5 py-1">Library</p>
                            {searchResults.playlists.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onMouseDown={() => navigate(`/playlist/${p.id}`)}
                                className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-surface-secondary text-sm text-ink flex items-center justify-between gap-2"
                              >
                                <span className="truncate">{p.title}</span>
                                <span className="text-xs text-ink-muted shrink-0">{p.lectures.length} lec</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.notes.length > 0 && (
                          <div>
                            <p className="text-[11px] font-medium text-ink-muted px-2.5 py-1">Notes</p>
                            {searchResults.notes.map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                onMouseDown={() => navigate(`/notes?note=${n.id}`)}
                                className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-surface-secondary text-sm text-ink truncate block"
                              >
                                {n.title}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Import</span>
              <span className="sm:hidden">Import</span>
            </button>
            <ThemeToggle />
            <Link
              to="/settings"
              aria-label="Account and settings"
              className="h-9 w-9 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              {user.initials}
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 pb-20 md:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-border bg-surface grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {MOBILE_NAV.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-primary' : 'text-ink-muted'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.1 : 1.75} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
};
