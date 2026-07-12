import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Package, AlertTriangle, Calendar, Users, BarChart3, Bell, Settings as SettingsIcon, Wrench, LogOut, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase.js';
import { cn } from '../lib/constants.js';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assets', label: 'Assets', icon: Package },
  { id: 'issues', label: 'Issues', icon: AlertTriangle },
  { id: 'scheduled', label: 'Scheduled Maintenance', icon: Calendar },
  { id: 'technicians', label: 'Technicians', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export function Layout({ currentPage, onNavigate, children, user, onSignOut, notificationCount = 0 }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { setMobileOpen(false); }, [currentPage]);
  const handleSignOut = async () => { await supabase.auth.signOut(); onSignOut(); };
  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'U';
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <AnimatePresence>{mobileOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
      )}</AnimatePresence>
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 lg:static',
        collapsed ? 'lg:w-20' : 'lg:w-64', mobileOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full lg:translate-x-0')}>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-md"><Wrench size={18} /></div>
            {!collapsed && <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-lg font-black text-slate-900">AssetCare</motion.span>}
          </div>
          <button className="hidden lg:block rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <Menu size={18} /> : <X size={18} />}</button>
          <button className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item, idx) => {
            const Icon = item.icon; const active = currentPage === item.id;
            const showBadge = item.id === 'notifications' && notificationCount > 0;
            return (
              <motion.button key={item.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.03 }}
                whileHover={{ x: 2 }} onClick={() => onNavigate(item.id)}
                className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors relative',
                  active ? 'bg-teal-50 text-teal-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700')}>
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {showBadge && !collapsed && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{notificationCount}</span>}
                {showBadge && collapsed && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />}
              </motion.button>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-teal-600 text-sm font-bold text-white">{initials}</div>
            {!collapsed && <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-700">{user?.email || 'User'}</p>
              <button onClick={handleSignOut} className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-500"><LogOut size={12} /> Sign out</button>
            </div>}
          </div>
        </div>
      </aside>
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Menu size={20} /></button>
          <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 text-white"><Wrench size={16} /></div><span className="font-black text-slate-900">AssetCare</span></div>
          <div className="h-8 w-8 rounded-full bg-teal-100" />
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div key={currentPage} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
