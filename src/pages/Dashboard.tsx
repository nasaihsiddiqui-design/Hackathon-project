import { useEffect, useState } from 'react';
import {
  Package,
  AlertTriangle,
  Wrench,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Plus,
  Clock,
  ChevronRight,
  CircleDashed,
  Calendar,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/EmptyState';
import {
  getIssueStatusMeta,
  getIssueSeverityMeta,
  getMaintenanceTypeMeta,
  timeAgo,
  formatDate,
  formatCurrency,
  cn,
} from '../lib/constants';
import type { ActivityLog, Issue, Asset, MaintenanceRecord } from '../lib/types';
import type { Page } from '../components/Layout';

interface DashboardProps {
  onNavigate: (page: Page) => void;
  onOpenAsset: (assetId: string) => void;
  onNewAsset: () => void;
}

interface Stats {
  totalAssets: number;
  openIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  underMaintenance: number;
  operationalAssets: number;
  totalMaintenanceCost: number;
}

export function Dashboard({ onNavigate, onOpenAsset, onNewAsset }: DashboardProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [upcomingMaintenance, setUpcomingMaintenance] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    const [assetsRes, issuesRes, activityRes, maintRes] = await Promise.all([
      supabase.from('assets').select('*'),
      supabase.from('issues').select('*, asset:assets(*)').order('created_at', { ascending: false }).limit(6),
      supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(10),
      supabase.from('maintenance_records').select('*, asset:assets(*)').order('performed_at', { ascending: false }),
    ]);

    const allAssets = (assetsRes.data || []) as Asset[];
    const allIssues = (issuesRes.data || []) as Issue[];
    const allMaint = (maintRes.data || []) as MaintenanceRecord[];

    setRecentIssues(allIssues);
    setStats({
      totalAssets: allAssets.length,
      openIssues: allIssues.filter((i) => i.status === 'open').length,
      inProgressIssues: allIssues.filter((i) => i.status === 'in_progress').length,
      resolvedIssues: allIssues.filter((i) => i.status === 'resolved').length,
      underMaintenance: allAssets.filter((a) => a.status === 'under_maintenance').length,
      operationalAssets: allAssets.filter((a) => a.status === 'operational').length,
      totalMaintenanceCost: allMaint.reduce((sum, m) => sum + (m.cost || 0), 0),
    });
    setRecentActivity((activityRes.data || []) as ActivityLog[]);
    setUpcomingMaintenance(allMaint.filter((m) => m.next_due_date && new Date(m.next_due_date) > new Date()).slice(0, 5));
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Assets',
      value: stats?.totalAssets ?? 0,
      icon: Package,
      color: 'bg-teal-50 text-teal-600',
      border: 'border-teal-200',
      sub: `${stats?.operationalAssets ?? 0} operational`,
    },
    {
      label: 'Open Issues',
      value: stats?.openIssues ?? 0,
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-600',
      border: 'border-rose-200',
      sub: `${stats?.inProgressIssues ?? 0} in progress`,
    },
    {
      label: 'Under Maintenance',
      value: stats?.underMaintenance ?? 0,
      icon: Wrench,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-200',
      sub: 'assets being serviced',
    },
    {
      label: 'Resolved Issues',
      value: stats?.resolvedIssues ?? 0,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-200',
      sub: 'issues resolved',
    },
  ];

  // Donut chart data — asset status
  const operationalPct = stats && stats.totalAssets > 0 ? (stats.operationalAssets / stats.totalAssets) * 100 : 0;
  const maintenancePct = stats && stats.totalAssets > 0 ? (stats.underMaintenance / stats.totalAssets) * 100 : 0;
  const otherPct = 100 - operationalPct - maintenancePct;

  // Donut chart data — issue status
  const totalIssues = (stats?.openIssues ?? 0) + (stats?.inProgressIssues ?? 0) + (stats?.resolvedIssues ?? 0);
  const openPct = totalIssues > 0 ? (stats!.openIssues / totalIssues) * 100 : 0;
  const inProgPct = totalIssues > 0 ? (stats!.inProgressIssues / totalIssues) * 100 : 0;
  const resolvedPct = totalIssues > 0 ? (stats!.resolvedIssues / totalIssues) * 100 : 0;

  // Bar chart — issues over last 6 months
  const months: { label: string; count: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    // We need all issues, not just recent — approximate from activity
    const count = recentActivity.filter((a) => {
      const date = new Date(a.created_at);
      return date.getMonth() === d.getMonth() && date.getFullYear() === d.getFullYear() && a.type === 'issue_reported';
    }).length;
    months.push({ label, count });
  }
  const maxMonthCount = Math.max(...months.map((m) => m.count), 1);

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of your assets and issues</p>
        </div>
        <Button onClick={onNewAsset}>
          <Plus size={18} />
          New Asset
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={cn('rounded-2xl border bg-white p-5 shadow-sm hover:shadow-md transition-all', stat.border)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', stat.color)}>
                  <Icon size={22} />
                </div>
                <ArrowRight size={16} className="text-slate-300" />
              </div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <p className="mt-1 text-3xl font-black text-slate-900">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-400">{stat.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column — 2/3 width */}
        <div className="lg:col-span-2 space-y-5">
          {/* Issues bar chart */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-slate-900">Issues Reported</h3>
                <p className="text-sm text-slate-500">Last 6 months</p>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-teal-500" />
                <span className="text-sm font-semibold text-slate-700">{recentIssues.length} total</span>
              </div>
            </div>
            <div className="flex items-end justify-between gap-3 h-48 pt-4">
              {months.map((m) => (
                <div key={m.label} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex items-end justify-center h-full">
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-teal-600 to-teal-400 transition-all duration-700 hover:from-teal-700 hover:to-teal-500 relative group"
                      style={{ height: `${(m.count / maxMonthCount) * 100}%`, minHeight: m.count > 0 ? '12px' : '4px' }}
                    >
                      <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                        {m.count}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">{m.label}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Live issue queue */}
          <Card>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900">Live Issue Queue</h3>
                <p className="text-sm text-slate-500">Most recent reported issues</p>
              </div>
              <button
                onClick={() => onNavigate('issues')}
                className="flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-800 transition-colors"
              >
                View all <ChevronRight size={14} />
              </button>
            </div>
            <div>
              {recentIssues.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <CircleDashed size={32} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-sm font-medium text-slate-500">No issues reported yet</p>
                  <p className="text-xs text-slate-400 mt-1">Issues will appear here once reported via dashboard or QR scan</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {recentIssues.map((issue) => {
                    const sMeta = getIssueStatusMeta(issue.status);
                    const sevMeta = getIssueSeverityMeta(issue.severity);
                    return (
                      <div
                        key={issue.id}
                        onClick={() => issue.asset_id && onOpenAsset(issue.asset_id)}
                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors cursor-pointer group"
                      >
                        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg shrink-0', `bg-${sevMeta.color}-50 text-${sevMeta.color}-600`)}>
                          <AlertTriangle size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
                            {issue.title}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {issue.asset?.name ?? 'Unknown asset'} · {issue.reported_by_name || 'Owner'} · {timeAgo(issue.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge color={sevMeta.color}>{sevMeta.label}</Badge>
                          <Badge color={sMeta.color} dot>{sMeta.label}</Badge>
                          <ChevronRight size={16} className="text-slate-300 group-hover:text-teal-500 transition-colors" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          {/* Recent activity */}
          <Card>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Recent Activity</h3>
              <span className="text-xs text-slate-400">{recentActivity.length} events</span>
            </div>
            <div className="p-5">
              {recentActivity.length === 0 ? (
                <div className="text-center py-8">
                  <CircleDashed size={28} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-slate-400">No activity yet</p>
                </div>
              ) : (
                <div className="relative space-y-4">
                  {recentActivity.slice(0, 8).map((activity, idx) => (
                    <div key={activity.id} className="flex gap-3">
                      <div className="relative flex flex-col items-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 shrink-0">
                          <Clock size={14} />
                        </div>
                        {idx < Math.min(recentActivity.length, 8) - 1 && (
                          <div className="absolute top-8 h-full w-px bg-slate-100" />
                        )}
                      </div>
                      <div className="flex-1 pb-1">
                        <p className="text-sm text-slate-700">{activity.description}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{timeAgo(activity.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right column — 1/3 width */}
        <div className="space-y-5">
          {/* Asset status donut */}
          <Card className="p-5">
            <h3 className="font-bold text-slate-900 mb-1">Asset Status</h3>
            <p className="text-sm text-slate-500 mb-4">Operational distribution</p>
            <div className="flex items-center justify-center mb-4">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                  {operationalPct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#14b8a6" strokeWidth="12"
                      strokeDasharray={`${(operationalPct / 100) * 251.2} 251.2`}
                      strokeLinecap="round"
                    />
                  )}
                  {maintenancePct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#f59e0b" strokeWidth="12"
                      strokeDasharray={`${(maintenancePct / 100) * 251.2} 251.2`}
                      strokeDashoffset={`-${(operationalPct / 100) * 251.2}`}
                      strokeLinecap="round"
                    />
                  )}
                  {otherPct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#94a3b8" strokeWidth="12"
                      strokeDasharray={`${(otherPct / 100) * 251.2} 251.2`}
                      strokeDashoffset={`-${((operationalPct + maintenancePct) / 100) * 251.2}`}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-900">{stats?.totalAssets ?? 0}</span>
                  <span className="text-xs text-slate-400">assets</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500" /> Operational
                </span>
                <span className="font-semibold text-slate-900">{stats?.operationalAssets ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Maintenance
                </span>
                <span className="font-semibold text-slate-900">{stats?.underMaintenance ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Other
                </span>
                <span className="font-semibold text-slate-900">{(stats?.totalAssets ?? 0) - (stats?.operationalAssets ?? 0) - (stats?.underMaintenance ?? 0)}</span>
              </div>
            </div>
          </Card>

          {/* Issue status donut */}
          <Card className="p-5">
            <h3 className="font-bold text-slate-900 mb-1">Issue Status</h3>
            <p className="text-sm text-slate-500 mb-4">Resolution breakdown</p>
            <div className="flex items-center justify-center mb-4">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                  {openPct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#f43f5e" strokeWidth="12"
                      strokeDasharray={`${(openPct / 100) * 251.2} 251.2`}
                      strokeLinecap="round"
                    />
                  )}
                  {inProgPct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#f59e0b" strokeWidth="12"
                      strokeDasharray={`${(inProgPct / 100) * 251.2} 251.2`}
                      strokeDashoffset={`-${(openPct / 100) * 251.2}`}
                      strokeLinecap="round"
                    />
                  )}
                  {resolvedPct > 0 && (
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#10b981" strokeWidth="12"
                      strokeDasharray={`${(resolvedPct / 100) * 251.2} 251.2`}
                      strokeDashoffset={`-${((openPct + inProgPct) / 100) * 251.2}`}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-900">{totalIssues}</span>
                  <span className="text-xs text-slate-400">issues</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Open
                </span>
                <span className="font-semibold text-slate-900">{stats?.openIssues ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> In Progress
                </span>
                <span className="font-semibold text-slate-900">{stats?.inProgressIssues ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Resolved
                </span>
                <span className="font-semibold text-slate-900">{stats?.resolvedIssues ?? 0}</span>
              </div>
            </div>
          </Card>

          {/* Upcoming maintenance */}
          <Card>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900">Upcoming Maintenance</h3>
                <p className="text-sm text-slate-500">Scheduled next due dates</p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Calendar size={16} />
              </div>
            </div>
            <div className="p-2">
              {upcomingMaintenance.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <CircleDashed size={28} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-slate-400">No scheduled maintenance</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {upcomingMaintenance.map((m) => {
                    const tMeta = getMaintenanceTypeMeta(m.type);
                    return (
                      <div key={m.id} className="flex items-center gap-3 px-3 py-3 hover:bg-slate-50 transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 shrink-0">
                          <Wrench size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{m.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {m.technician ? `${m.technician} · ` : ''}Due {formatDate(m.next_due_date)}
                          </p>
                        </div>
                        <Badge color={tMeta.color}>{tMeta.label}</Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          {/* Maintenance cost summary */}
          <Card className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <TrendingUp size={20} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Maintenance Cost</h3>
                <p className="text-sm text-slate-500">Total spent on maintenance</p>
              </div>
            </div>
            <p className="text-3xl font-black text-slate-900">{formatCurrency(stats?.totalMaintenanceCost ?? 0)}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
