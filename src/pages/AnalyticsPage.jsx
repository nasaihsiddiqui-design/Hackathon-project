import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, TrendingUp, Package, AlertTriangle, Wrench, Activity, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, getAssetStatusMeta, getAssetConditionMeta, getIssueStatusMeta, getIssueSeverityMeta, getScheduledTypeMeta } from '../lib/constants.js';

function AnimatedBar({ label, value, max, color, delay = 0, suffix = '' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs font-semibold text-slate-600">{label}</span>
      <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-slate-100">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay, ease: 'easeOut' }}
          className={cn('flex h-full items-center justify-end rounded-lg px-2 text-xs font-bold text-white', color)}>
          <AnimatePresence>
            {pct > 15 && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + 0.4 }}>
                {value}{suffix}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        {pct <= 15 && <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-600">{value}{suffix}</span>}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, delay }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} whileHover={{ y: -4 }}>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', color)}>
            <Icon size={20} />
          </div>
        </div>
        <p className="mt-4 text-3xl font-black text-slate-900">{value}</p>
        <p className="mt-1 text-sm font-medium text-slate-500">{label}</p>
      </Card>
    </motion.div>
  );
}

export function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: assets }, { data: issues }, { data: maint }] = await Promise.all([
        supabase.from('assets').select('*'),
        supabase.from('issues').select('*'),
        supabase.from('scheduled_maintenance').select('*'),
      ]);
      setData({ assets: assets || [], issues: issues || [], maint: maint || [] });
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!data) return <EmptyState icon={<BarChart3 size={28} />} title="No data available" description="Add assets and issues to see analytics." />;

  const { assets, issues, maint } = data;

  // Asset status distribution
  const statusCounts = ['operational', 'under_maintenance', 'decommissioned', 'lost'].map((s) => ({
    label: getAssetStatusMeta(s).label,
    value: assets.filter((a) => a.status === s).length,
    color: { operational: 'bg-emerald-500', under_maintenance: 'bg-amber-500', decommissioned: 'bg-slate-400', lost: 'bg-rose-500' }[s],
  }));
  const maxStatus = Math.max(...statusCounts.map((s) => s.value), 1);

  // Asset condition distribution
  const condCounts = ['excellent', 'good', 'fair', 'poor'].map((c) => ({
    label: getAssetConditionMeta(c).label,
    value: assets.filter((a) => a.condition === c).length,
    color: { excellent: 'bg-emerald-500', good: 'bg-sky-500', fair: 'bg-amber-500', poor: 'bg-rose-500' }[c],
  }));
  const maxCond = Math.max(...condCounts.map((c) => c.value), 1);

  // Issue status distribution
  const issueStatusCounts = ['open', 'in_progress', 'resolved', 'closed'].map((s) => ({
    label: getIssueStatusMeta(s).label,
    value: issues.filter((i) => i.status === s).length,
    color: { open: 'bg-rose-500', in_progress: 'bg-amber-500', resolved: 'bg-emerald-500', closed: 'bg-slate-400' }[s],
  }));
  const maxIssue = Math.max(...issueStatusCounts.map((s) => s.value), 1);

  // Issue severity distribution
  const sevCounts = ['low', 'medium', 'high', 'critical'].map((s) => ({
    label: getIssueSeverityMeta(s).label,
    value: issues.filter((i) => i.severity === s).length,
    color: { low: 'bg-sky-500', medium: 'bg-amber-500', high: 'bg-orange-500', critical: 'bg-rose-500' }[s],
  }));
  const maxSev = Math.max(...sevCounts.map((s) => s.value), 1);

  // Maintenance by type
  const typeCounts = ['quarterly_inspection', 'monthly_maintenance', 'emergency_repair', 'preventive_maintenance', 'cleaning', 'annual_service', 'weekly_check', 'custom'].map((t) => ({
    label: getScheduledTypeMeta(t).label,
    value: maint.filter((m) => m.type === t).length,
    color: 'bg-teal-500',
  })).filter((t) => t.value > 0);
  const maxType = Math.max(...typeCounts.map((t) => t.value), 1);

  // Monthly issues trend (last 6 months)
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const count = issues.filter((iss) => {
      const cd = new Date(iss.created_at);
      return cd >= d && cd < next;
    }).length;
    months.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), value: count });
  }
  const maxMonth = Math.max(...months.map((m) => m.value), 1);

  const operationalRate = assets.length ? Math.round((assets.filter((a) => a.status === 'operational').length / assets.length) * 100) : 0;
  const openIssueRate = issues.length ? Math.round((issues.filter((i) => ['open', 'in_progress'].includes(i.status)).length / issues.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">Insights into your asset performance and maintenance trends</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Assets" value={assets.length} icon={Package} color="bg-teal-50 text-teal-600" delay={0} />
        <StatCard label="Total Issues" value={issues.length} icon={AlertTriangle} color="bg-rose-50 text-rose-600" delay={0.08} />
        <StatCard label="Maintenance Tasks" value={maint.length} icon={Wrench} color="bg-amber-50 text-amber-600" delay={0.16} />
        <StatCard label="Operational Rate" value={`${operationalRate}%`} icon={TrendingUp} color="bg-emerald-50 text-emerald-600" delay={0.24} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="p-5">
            <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <Package size={14} className="text-teal-600" /> Assets by Status
            </h3>
            <div className="space-y-3">
              {statusCounts.map((s, i) => <AnimatedBar key={s.label} label={s.label} value={s.value} max={maxStatus} color={s.color} delay={0.3 + i * 0.1} />)}
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="p-5">
            <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <Activity size={14} className="text-sky-600" /> Assets by Condition
            </h3>
            <div className="space-y-3">
              {condCounts.map((c, i) => <AnimatedBar key={c.label} label={c.label} value={c.value} max={maxCond} color={c.color} delay={0.4 + i * 0.1} />)}
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="p-5">
            <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <AlertTriangle size={14} className="text-rose-600" /> Issues by Status
            </h3>
            <div className="space-y-3">
              {issueStatusCounts.map((s, i) => <AnimatedBar key={s.label} label={s.label} value={s.value} max={maxIssue} color={s.color} delay={0.5 + i * 0.1} />)}
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="p-5">
            <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <AlertTriangle size={14} className="text-orange-600" /> Issues by Severity
            </h3>
            <div className="space-y-3">
              {sevCounts.map((s, i) => <AnimatedBar key={s.label} label={s.label} value={s.value} max={maxSev} color={s.color} delay={0.6 + i * 0.1} />)}
            </div>
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Card className="p-5">
          <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
            <Calendar size={14} className="text-violet-600" /> Issues Over Time (Last 6 Months)
          </h3>
          <div className="flex items-end justify-between gap-3" style={{ height: '180px' }}>
            {months.map((m, i) => {
              const h = maxMonth > 0 ? (m.value / maxMonth) * 100 : 0;
              return (
                <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">{m.value}</span>
                  <div className="flex w-full flex-1 items-end">
                    <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(h, 3)}%` }} transition={{ duration: 0.8, delay: 0.7 + i * 0.1, ease: 'easeOut' }}
                      className="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-teal-400" style={{ minHeight: '4px' }} />
                  </div>
                  <span className="text-xs font-semibold text-slate-500">{m.label}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </motion.div>

      {typeCounts.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Card className="p-5">
            <h3 className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <Wrench size={14} className="text-amber-600" /> Maintenance by Type
            </h3>
            <div className="space-y-3">
              {typeCounts.map((t, i) => <AnimatedBar key={t.label} label={t.label} value={t.value} max={maxType} color={t.color} delay={0.8 + i * 0.1} />)}
            </div>
          </Card>
        </motion.div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 }}>
          <Card className="overflow-hidden p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Operational Health</p>
                <p className="mt-1 text-4xl font-black text-emerald-600">{operationalRate}%</p>
              </div>
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
                <TrendingUp size={28} className="text-emerald-600" />
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div initial={{ width: 0 }} animate={{ width: `${operationalRate}%` }} transition={{ duration: 1, delay: 0.9 }} className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" />
            </div>
            <p className="mt-2 text-xs text-slate-400">{assets.filter((a) => a.status === 'operational').length} of {assets.length} assets operational</p>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.9 }}>
          <Card className="overflow-hidden p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Issue Resolution Rate</p>
                <p className="mt-1 text-4xl font-black text-teal-600">{issues.length ? Math.round((issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length / issues.length) * 100) : 0}%</p>
              </div>
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
                <Activity size={28} className="text-teal-600" />
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div initial={{ width: 0 }} animate={{ width: `${issues.length ? Math.round((issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length / issues.length) * 100) : 0}%` }} transition={{ duration: 1, delay: 1 }} className="h-full rounded-full bg-gradient-to-r from-teal-400 to-teal-600" />
            </div>
            <p className="mt-2 text-xs text-slate-400">{issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length} of {issues.length} issues resolved</p>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
