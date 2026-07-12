import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Search,
  Filter,
  Sparkles,
  Package,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { Spinner, EmptyState } from '../components/ui/EmptyState';
import {
  ISSUE_STATUSES,
  ISSUE_SEVERITIES,
  getIssueStatusMeta,
  getIssueSeverityMeta,
  timeAgo,
  cn,
} from '../lib/constants';
import type { Issue, IssueStatus } from '../lib/types';

interface IssuesPageProps {
  onOpenAsset: (assetId: string) => void;
}

export function IssuesPage({ onOpenAsset }: IssuesPageProps) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadIssues();
  }, []);

  const loadIssues = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('issues')
      .select('*, asset:assets(*)')
      .order('created_at', { ascending: false });
    setIssues((data || []) as Issue[]);
    setLoading(false);
  };

  const filtered = issues.filter((i) => {
    const matchesSearch =
      !search ||
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.description.toLowerCase().includes(search.toLowerCase()) ||
      (i.asset?.name ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || i.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || i.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const handleStatusChange = async (issueId: string, newStatus: IssueStatus) => {
    setUpdatingId(issueId);
    const issue = issues.find((i) => i.id === issueId);
    if (!issue || issue.status === newStatus) {
      setUpdatingId(null);
      return;
    }
    await supabase.from('issues').update({ status: newStatus }).eq('id', issueId);
    if (issue.asset_id) {
      const oldLabel = getIssueStatusMeta(issue.status).label;
      const newLabel = getIssueStatusMeta(newStatus).label;
      await supabase.from('activity_log').insert({
        asset_id: issue.asset_id,
        type: newStatus === 'resolved' ? 'issue_resolved' : 'issue_updated',
        description: `Issue "${issue.title}" status: ${oldLabel} → ${newLabel}`,
      });
    }
    setIssues(issues.map((i) => (i.id === issueId ? { ...i, status: newStatus } : i)));
    setUpdatingId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const counts = {
    open: issues.filter((i) => i.status === 'open').length,
    inProgress: issues.filter((i) => i.status === 'in_progress').length,
    resolved: issues.filter((i) => i.status === 'resolved').length,
    closed: issues.filter((i) => i.status === 'closed').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Issues</h1>
        <p className="text-sm text-slate-500 mt-1">{issues.length} total issues across all assets</p>
      </div>

      {/* Status summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {ISSUE_STATUSES.map((s) => {
          const count = s.value === 'open' ? counts.open
            : s.value === 'in_progress' ? counts.inProgress
            : s.value === 'resolved' ? counts.resolved
            : counts.closed;
          return (
            <Card key={s.value} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{s.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{count}</p>
                </div>
                <div className={cn('h-2.5 w-2.5 rounded-full', `bg-${s.color}-500`)} />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <Input
            placeholder="Search issues..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-9 min-w-[140px]"
            >
              <option value="all">All Statuses</option>
              {ISSUE_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
          </div>
          <Select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="min-w-[140px]"
          >
            <option value="all">All Severities</option>
            {ISSUE_SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </div>
      </div>

      {/* Issues list */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<AlertTriangle size={28} />}
            title={issues.length === 0 ? 'No issues reported' : 'No issues match your filters'}
            description={
              issues.length === 0
                ? 'Issues can be reported from asset pages or via public QR code scans.'
                : 'Try adjusting your search or filters.'
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((issue) => {
            const sevMeta = getIssueSeverityMeta(issue.severity);
            return (
              <Card key={issue.id} className="p-4 hover:shadow-md transition-all">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 min-w-0" onClick={() => issue.asset_id && onOpenAsset(issue.asset_id)} role="button">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer">
                        {issue.title}
                      </h3>
                      {issue.priority && (
                        <Badge color="violet">
                          <Sparkles size={10} /> {issue.priority}
                        </Badge>
                      )}
                    </div>
                    {issue.description && (
                      <p className="text-sm text-slate-500 line-clamp-2">{issue.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      {issue.asset && (
                        <span className="flex items-center gap-1">
                          <Package size={12} /> {issue.asset.name}
                        </span>
                      )}
                      {issue.reported_by_name && (
                        <span>by {issue.reported_by_name}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {timeAgo(issue.created_at)}
                      </span>
                      {issue.asset_id && (
                        <span className="flex items-center gap-0.5 text-slate-400 hover:text-blue-600 transition-colors">
                          View <ArrowRight size={10} />
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <Badge color={sevMeta.color}>{sevMeta.label}</Badge>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 hidden sm:inline">Status:</span>
                      <Select
                        value={issue.status}
                        onChange={(e) => handleStatusChange(issue.id, e.target.value as IssueStatus)}
                        disabled={updatingId === issue.id}
                        className="py-1.5 text-xs min-w-[130px]"
                      >
                        {ISSUE_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
