import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, AlertTriangle, CalendarClock, Activity, ArrowRight, Plus, Wrench, Bell } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, formatDateTime, timeAgo, getAssetStatusMeta } from '../lib/constants.js';

const stagger = { animate: { transition: { staggerChildren: 0.08 } } };
const item = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

const activityIcons = {
  created: Plus, updated: Activity, status_changed: Activity, issue_reported: AlertTriangle,
  maintenance_scheduled: CalendarClock, note_added: Activity, deleted: AlertTriangle,
};

export function DashboardPage({ onNavigate, onOpenAsset }) {
  const [stats, setStats] = useState({ total: 0, openIssues: 0, scheduled: 0, operational: 0 });
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ count: total }, { count: openIssues }, { count: scheduled }, { count: operational }, { data: act }] = await Promise.all([
        supabase.from('assets').select('*', { count: 'exact', head: true }),
        supabase.from('issues').select('*', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
        supabase.from('scheduled_maintenance').select('*', { count: 'exact', head: true }).in('status', ['upcoming', 'overdue']),
        supabase.from('assets').select('*', { count: 'exact', head: true }).eq('status', 'operational'),
        supabase.from('activity_log').select('id, type, description, created_at, asset_id, assets(name, code)').order('created_at', { ascending: false }).limit(8),
      ]);
      setStats({
        total: total || 0,
        openIssues: openIssues || 0,
        scheduled: scheduled || 0,
        operational: total ? Math.round((operational / total) * 100) : 0,
      });
      setActivity(act || []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Spinner size="lg" /></div>;

  const statCards = [
    { label: 'Total Assets', value: stats.total, icon: Package, color: 'from-teal-500 to-teal-600', bg: 'bg-teal-50', text: 'text-teal-600' },
    { label: 'Open Issues', value: stats.openIssues, icon: AlertTriangle, color: 'from-rose-500 to-rose-600', bg: 'bg-rose-50', text: 'text-rose-600' },
    { label: 'Scheduled Tasks', value: stats.scheduled, icon: CalendarClock, color: 'from-amber-500 to-amber-600', bg: 'bg-amber-50', text: 'text-amber-600' },
    { label: 'Operational Rate', value: `${stats.operational}%`, icon: Activity, color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-50', text: 'text-emerald-600' },
  ];

  const quickActions = [
    { label: 'Add Asset', icon: Package, page: 'assets', color: 'bg-teal-50 text-teal-600 hover:bg-teal-100' },
    { label: 'Report Issue', icon: AlertTriangle, page: 'issues', color: 'bg-rose-50 text-rose-600 hover:bg-rose-100' },
    { label: 'Schedule Task', icon: CalendarClock, page: 'scheduled', color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
    { label: 'View Analytics', icon: Activity, page: 'analytics', color: 'bg-violet-50 text-violet-600 hover:bg-violet-100' },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2">
        <h1 className="text-2xl font-black text-slate-900">Welcome back 👋</h1>
        <p className="text-sm text-slate-500">Here's what's happening with your assets today.</p>
      </motion.div>

      <motion.div variants={stagger} initial="initial" animate="animate" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={item} whileHover={{ y: -4 }} transition={{ type: 'spring', damping: 20 }}>
              <Card className="overflow-hidden p-5">
                <div className="flex items-center justify-between">
                  <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', s.bg, s.text)}>
                    <Icon size={20} />
                  </div>
                  <div className={cn('h-1.5 w-12 rounded-full bg-gradient-to-r', s.color)} />
                </div>
                <p className="mt-4 text-3xl font-black text-slate-900">{s.value}</p>
                <p className="mt-1 text-sm font-medium text-slate-500">{s.label}</p>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-2">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Activity size={18} className="text-teal-600" /> Recent Activity
              </h2>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('assets')}>View all <ArrowRight size={14} /></Button>
            </div>
            {activity.length === 0 ? (
              <EmptyState icon={<Activity size={28} />} title="No activity yet" description="Actions on your assets will appear here." />
            ) : (
              <motion.ul variants={stagger} initial="initial" animate="animate" className="space-y-1">
                {activity.map((a) => {
                  const Icon = activityIcons[a.type] || Activity;
                  return (
                    <motion.li key={a.id} variants={item} whileHover={{ x: 4 }}>
                      <button onClick={() => a.asset_id && onOpenAsset(a.asset_id)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">{a.description}</p>
                          <p className="truncate text-xs text-slate-400">
                            {a.assets?.name || 'System'} · {timeAgo(a.created_at)}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-300">{formatDateTime(a.created_at)}</span>
                      </button>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
              <Wrench size={18} className="text-teal-600" /> Quick Actions
            </h2>
            <motion.div variants={stagger} initial="initial" animate="animate" className="grid grid-cols-2 gap-3">
              {quickActions.map((q) => {
                const Icon = q.icon;
                return (
                  <motion.button key={q.label} variants={item} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={() => onNavigate(q.page)}
                    className={cn('flex flex-col items-start gap-3 rounded-xl p-4 text-left transition-colors', q.color)}>
                    <Icon size={20} />
                    <span className="text-sm font-bold">{q.label}</span>
                  </motion.button>
                );
              })}
            </motion.div>
            <div className="mt-5 rounded-xl bg-gradient-to-br from-slate-50 to-teal-50/50 p-4">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-teal-600" />
                <p className="text-sm font-bold text-slate-700">Need help?</p>
              </div>
              <p className="mt-1 text-xs text-slate-500">Scan asset QR codes to quickly report issues from the field.</p>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => onNavigate('notifications')}>View Notifications</Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
