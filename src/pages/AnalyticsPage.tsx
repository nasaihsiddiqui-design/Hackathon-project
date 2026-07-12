import { useEffect, useState } from 'react';
import {
  BarChart3,
  Package,
  AlertTriangle,
  Wrench,
  DollarSign,
  Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Spinner, EmptyState } from '../components/ui/EmptyState';
import {
  ASSET_STATUSES,
  ISSUE_STATUSES,
  ISSUE_SEVERITIES,
  MAINTENANCE_TYPES,
  getMaintenanceTypeMeta,
  formatCurrency,
  cn,
} from '../lib/constants';
import type { Asset, Issue, MaintenanceRecord } from '../lib/types';

export function AnalyticsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [a, i, m] = await Promise.all([
      supabase.from('assets').select('*'),
      supabase.from('issues').select('*'),
      supabase.from('maintenance_records').select('*'),
    ]);
    setAssets((a.data || []) as Asset[]);
    setIssues((i.data || []) as Issue[]);
    setMaintenance((m.data || []) as MaintenanceRecord[]);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <Card>
          <EmptyState
            icon={<BarChart3 size={28} />}
            title="No data to analyze"
            description="Create assets and report issues to see analytics here."
          />
        </Card>
      </div>
    );
  }

  // Asset status distribution
  const statusCounts = ASSET_STATUSES.map((s) => ({
    ...s,
    count: assets.filter((a) => a.status === s.value).length,
  }));

  // Issue status distribution
  const issueStatusCounts = ISSUE_STATUSES.map((s) => ({
    ...s,
    count: issues.filter((i) => i.status === s.value).length,
  }));

  // Issue severity distribution
  const severityCounts = ISSUE_SEVERITIES.map((s) => ({
    ...s,
    count: issues.filter((i) => i.severity === s.value).length,
  }));

  // Maintenance type distribution
  const maintTypeCounts = MAINTENANCE_TYPES.map((t) => ({
    ...t,
    count: maintenance.filter((m) => m.type === t.value).length,
  }));

  // Category distribution
  const categoryMap = new Map<string, number>();
  assets.forEach((a) => {
    const cat = a.category || 'Uncategorized';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
  });
  const categoryData = Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Total values
  const totalMaintenanceCost = maintenance.reduce((sum, m) => sum + (m.cost || 0), 0);

  // Issues over time (last 6 months)
  const months: { label: string; count: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const count = issues.filter((issue) => {
      const date = new Date(issue.created_at);
      return date.getMonth() === d.getMonth() && date.getFullYear() === d.getFullYear();
    }).length;
    months.push({ label, count });
  }
  const maxMonthCount = Math.max(...months.map((m) => m.count), 1);

  // Upcoming maintenance
  const upcomingMaintenance = maintenance
    .filter((m) => m.next_due_date && new Date(m.next_due_date) > new Date())
    .sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime())
    .slice(0, 5);

  // Top assets by issue count
  const assetIssueMap = new Map<string, { name: string; count: number }>();
  issues.forEach((i) => {
    const asset = assets.find((a) => a.id === i.asset_id);
    if (asset) {
      const existing = assetIssueMap.get(asset.id) || { name: asset.name, count: 0 };
      assetIssueMap.set(asset.id, { name: asset.name, count: existing.count + 1 });
    }
  });
  const topAssetsByIssues = Array.from(assetIssueMap.values()).sort((a, b) => b.count - a.count).slice(0, 5);

  const colorBars: Record<string, string> = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    slate: 'bg-slate-400',
    sky: 'bg-sky-500',
    orange: 'bg-orange-500',
    violet: 'bg-violet-500',
    blue: 'bg-blue-500',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Insights across your assets and maintenance operations</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Package size={20} />
            </div>
            <p className="text-sm text-slate-500">Total Assets</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{assets.length}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle size={20} />
            </div>
            <p className="text-sm text-slate-500">Total Issues</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{issues.length}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wrench size={20} />
            </div>
            <p className="text-sm text-slate-500">Maintenance Records</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{maintenance.length}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign size={20} />
            </div>
            <p className="text-sm text-slate-500">Maintenance Cost</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalMaintenanceCost)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Asset status distribution */}
        <Card>
          <CardHeader title="Asset Status Distribution" subtitle="Current operational state" />
          <div className="p-5 space-y-3">
            {statusCounts.map((s) => (
              <div key={s.value}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">{s.label}</span>
                  <span className="font-medium text-slate-900">{s.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', colorBars[s.color])}
                    style={{ width: `${(s.count / assets.length) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Issue status distribution */}
        <Card>
          <CardHeader title="Issue Status" subtitle="Breakdown by resolution state" />
          <div className="p-5 space-y-3">
            {issueStatusCounts.map((s) => (
              <div key={s.value}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">{s.label}</span>
                  <span className="font-medium text-slate-900">{s.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', colorBars[s.color])}
                    style={{ width: `${issues.length > 0 ? (s.count / issues.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Issue severity distribution */}
        <Card>
          <CardHeader title="Issue Severity" subtitle="Risk level of reported issues" />
          <div className="p-5 space-y-3">
            {severityCounts.map((s) => (
              <div key={s.value}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">{s.label}</span>
                  <span className="font-medium text-slate-900">{s.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', colorBars[s.color])}
                    style={{ width: `${issues.length > 0 ? (s.count / issues.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Maintenance type distribution */}
        <Card>
          <CardHeader title="Maintenance Types" subtitle="Breakdown by maintenance category" />
          <div className="p-5 space-y-3">
            {maintTypeCounts.map((t) => (
              <div key={t.value}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">{t.label}</span>
                  <span className="font-medium text-slate-900">{t.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', colorBars[t.color])}
                    style={{ width: `${maintenance.length > 0 ? (t.count / maintenance.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Issues over time */}
      <Card>
        <CardHeader title="Issues Over Time" subtitle="Last 6 months" />
        <div className="p-5">
          <div className="flex items-end justify-between gap-3 h-48">
            {months.map((m) => (
              <div key={m.label} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex items-end justify-center h-full">
                  <div
                    className="w-full max-w-[40px] rounded-t-lg bg-slate-800 transition-all duration-500 hover:bg-slate-700"
                    style={{ height: `${(m.count / maxMonthCount) * 100}%`, minHeight: m.count > 0 ? '8px' : '2px' }}
                    title={`${m.count} issues`}
                  />
                </div>
                <span className="text-xs text-slate-500">{m.label}</span>
                <span className="text-xs font-medium text-slate-700">{m.count}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top assets by issues */}
        <Card>
          <CardHeader title="Most Problematic Assets" subtitle="By issue count" />
          <div className="p-2">
            {topAssetsByIssues.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No issues reported yet.</p>
            ) : (
              <div className="divide-y divide-slate-50">
                {topAssetsByIssues.map((a, idx) => (
                  <div key={idx} className="flex items-center gap-3 px-3 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-slate-800 flex-1 truncate">{a.name}</span>
                    <Badge color="rose">{a.count} issues</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Upcoming maintenance */}
        <Card>
          <CardHeader title="Upcoming Maintenance" subtitle="Scheduled next due dates" />
          <div className="p-2">
            {upcomingMaintenance.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No scheduled maintenance.</p>
            ) : (
              <div className="divide-y divide-slate-50">
                {upcomingMaintenance.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 px-3 py-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Clock size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{m.title}</p>
                      <p className="text-xs text-slate-400">
                        {m.technician ? `${m.technician} · ` : ''}
                        Due {new Date(m.next_due_date!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <Badge color={getMaintenanceTypeMeta(m.type).color}>
                      {getMaintenanceTypeMeta(m.type).label}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Category distribution */}
      <Card>
        <CardHeader title="Assets by Category" subtitle="Distribution across categories" />
        <div className="p-5">
          <div className="flex flex-wrap gap-2">
            {categoryData.map(([cat, count]) => (
              <div key={cat} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-sm font-medium text-slate-700">{cat}</span>
                <span className="ml-2 text-xs text-slate-400">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
