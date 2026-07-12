import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Package,
  AlertTriangle,
  Calendar,
  Users,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/constants';

export type Page = 'dashboard' | 'assets' | 'issues' | 'analytics' | 'scheduled' | 'notifications';

interface LayoutProps {
  current: Page;
  onNavigate: (page: Page) => void;
  children: ReactNode;
}

const navItems: { id: Page | string; label: string; icon: typeof LayoutDashboard; page?: Page }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
  { id: 'assets', label: 'Assets', icon: Package, page: 'assets' },
  { id: 'issues', label: 'Issues', icon: AlertTriangle, page: 'issues' },
  { id: 'scheduled', label: 'Scheduled Maintenance', icon: Calendar, page: 'scheduled' },
  { id: 'technicians', label: 'Technicians', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, page: 'analytics' },
  { id: 'notifications', label: 'Notifications', icon: Bell, page: 'notifications' },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({ current, onNavigate, children }: LayoutProps) {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleNav = (item: typeof navItems[0]) => {
    if (item.page) onNavigate(item.page);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0d1b2e] text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500 text-white font-bold text-sm shadow-lg shrink-0">
          MQ
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white leading-tight">MaintainIQ</p>
          <p className="text-[10px] text-teal-400/70 font-medium tracking-wide">Scan. Report. Maintain.</p>
        </div>
      </div>

      {/* Workspace card */}
      <div className="mx-3 mt-3 mb-2 rounded-xl bg-white/8 border border-white/10 px-4 py-3">
        <p className="text-xs font-bold text-white leading-tight">SMIT Technology Campus</p>
        <p className="text-[11px] text-slate-400 mt-0.5">Every asset deserves a complete digital maintenance history.</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.page && current === item.page;
          const hasPage = !!item.page;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all',
                active
                  ? 'bg-white/15 text-white font-semibold'
                  : hasPage
                    ? 'text-slate-400 hover:bg-white/8 hover:text-white font-medium'
                    : 'text-slate-500 hover:bg-white/8 hover:text-slate-300 font-medium cursor-not-allowed opacity-70'
              )}
              disabled={!hasPage}
            >
              <Icon size={17} className={active ? 'text-teal-400' : ''} />
              <span className="flex-1 text-left text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-white/10 p-3">
        <div className="rounded-xl bg-white/5 px-3 py-2.5 mb-2">
          <p className="text-xs text-slate-400">Signed in</p>
          <p className="text-sm font-medium text-white truncate">{user?.email}</p>
        </div>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-col fixed inset-y-0 left-0 z-40 shadow-2xl">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 animate-fadeIn">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-2xl animate-slideIn">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-white/50 hover:bg-white/10 z-10"
            >
              <X size={20} />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 px-4 lg:px-6 py-3">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu size={22} />
            </button>

            {/* Search */}
            <div className="flex-1 relative max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search assets, asset codes, issues, or issue number:"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 transition-all"
              />
            </div>

            <div className="flex-1" />

            {/* Org + user */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2.5 text-right">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-teal-600 text-white text-xs font-bold shadow">
                  {initials}
                </div>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-800">SMIT Technology Campus</p>
                  <p className="text-xs text-slate-400">Administrator view</p>
                </div>
              </div>
              <button className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
                Admin Menu <ChevronDown size={14} />
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
