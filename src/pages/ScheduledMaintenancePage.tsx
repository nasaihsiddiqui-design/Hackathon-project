import { useEffect, useState } from 'react';
import {
  Calendar,
  Plus,
  User,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  X,
  Search,
  Filter,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Spinner, EmptyState, ConfirmDialog } from '../components/ui/EmptyState';
import { formatDate, cn } from '../lib/constants';
import type { ScheduledMaintenance, Asset } from '../lib/types';

interface ScheduledMaintenancePageProps {
  onOpenAsset: (assetId: string) => void;
}

const TYPE_META: Record<ScheduledMaintenance['type'], { label: string; color: string }> = {
  quarterly_inspection: { label: 'Quarterly Inspection', color: 'sky' },
  monthly_maintenance: { label: 'Monthly Maintenance', color: 'blue' },
  emergency_repair: { label: 'Emergency Repair', color: 'rose' },
  preventive_maintenance: { label: 'Preventive Maintenance', color: 'amber' },
  cleaning: { label: 'Cleaning', color: 'teal' },
  annual_service: { label: 'Annual Service', color: 'violet' },
  weekly_check: { label: 'Weekly Check', color: 'emerald' },
  custom: { label: 'Custom', color: 'slate' },
};

const STATUS_META: Record<ScheduledMaintenance['status'], { label: string; color: string; icon: typeof Clock }> = {
  upcoming: { label: 'Upcoming', color: 'sky', icon: Clock },
  overdue: { label: 'Overdue', color: 'rose', icon: AlertCircle },
  completed: { label: 'Completed', color: 'emerald', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', color: 'slate', icon: X },
};

const PRIORITY_META: Record<ScheduledMaintenance['priority'], { label: string; color: string }> = {
  low: { label: 'Low', color: 'sky' },
  medium: { label: 'Medium', color: 'amber' },
  high: { label: 'High', color: 'orange' },
  critical: { label: 'Critical', color: 'rose' },
};

const DEMO_SCHEDULES = [
  {
    title: 'Quarterly Safety Inspection',
    asset_name: 'Backup Generator',
    type: 'quarterly_inspection' as const,
    scheduled_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString().slice(0, 10),
    technician: 'Bilal Khan',
    priority: 'high' as const,
    status: 'upcoming' as const,
    notes: 'Full safety check including fuel system, electrical, and battery.',
  },
  {
    title: 'Emergency Repair',
    asset_name: 'Backup Generator',
    type: 'emergency_repair' as const,
    scheduled_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString().slice(0, 10),
    technician: 'Bilal Khan',
    priority: 'critical' as const,
    status: 'overdue' as const,
    notes: 'Fuel sensor replacement — blocked by parts delivery.',
  },
  {
    title: 'Monthly Cleaning',
    asset_name: 'HVAC Unit 3',
    type: 'cleaning' as const,
    scheduled_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10),
    technician: 'Sara Ahmed',
    priority: 'low' as const,
    status: 'upcoming' as const,
    notes: 'Filter cleaning and duct inspection.',
  },
  {
    title: 'Annual Full Service',
    asset_name: 'Fire Alarm System',
    type: 'annual_service' as const,
    scheduled_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString().slice(0, 10),
    technician: 'Usman Tariq',
    priority: 'medium' as const,
    status: 'completed' as const,
    notes: 'Completed — all sensors tested and certified.',
  },
  {
    title: 'Weekly Check',
    asset_name: 'Water Pump A',
    type: 'weekly_check' as const,
    scheduled_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 1).toISOString().slice(0, 10),
    technician: 'Ali Raza',
    priority: 'medium' as const,
    status: 'upcoming' as const,
    notes: 'Pressure and flow rate verification.',
  },
  {
    title: 'Preventive Maintenance',
    asset_name: 'Elevator 1',
    type: 'preventive_maintenance' as const,
    scheduled_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 10),
    technician: 'Bilal Khan',
    priority: 'high' as const,
    status: 'upcoming' as const,
    notes: 'Cable inspection and lubrication.',
  },
];

export function ScheduledMaintenancePage({ onOpenAsset }: ScheduledMaintenancePageProps) {
  const [schedules, setSchedules] = useState<ScheduledMaintenance[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScheduledMaintenance | null>(null);
  const [detailTarget, setDetailTarget] = useState<ScheduledMaintenance | null>(null);

  const [form, setForm] = useState({
    title: '',
    asset_id: '',
    type: 'preventive_maintenance' as ScheduledMaintenance['type'],
    scheduled_date: new Date().toISOString().slice(0, 10),
    technician: '',
    priority: 'medium' as ScheduledMaintenance['priority'],
    status: 'upcoming' as ScheduledMaintenance['status'],
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const [schedRes, assetsRes] = await Promise.all([
      supabase.from('scheduled_maintenance').select('*').order('scheduled_date', { ascending: true }),
      supabase.from('assets').select('id, name, code'),
    ]);
    setSchedules((schedRes.data || []) as ScheduledMaintenance[]);
    setAssets((assetsRes.data || []) as Asset[]);
    setLoading(false);
  };

  const seedDemo = async () => {
    setSeeding(true);
    const rows = DEMO_SCHEDULES.map((d) => ({
      title: d.title,
      asset_name: d.asset_name,
      type: d.type,
      scheduled_date: d.scheduled_date,
      technician: d.technician,
      priority: d.priority,
      status: d.status,
      notes: d.notes,
    }));
    await supabase.from('scheduled_maintenance').insert(rows);
    await loadAll();
    setSeeding(false);
  };

  const filtered = schedules.filter((s) => {
    const matchesSearch =
      !search ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.asset_name.toLowerCase().includes(search.toLowerCase()) ||
      s.technician.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || s.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCreateModal = () => {
    setForm({
      title: '',
      asset_id: '',
      type: 'preventive_maintenance',
      scheduled_date: new Date().toISOString().slice(0, 10),
      technician: '',
      priority: 'medium',
      status: 'upcoming',
      notes: '',
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError(null);

    const selectedAsset = assets.find((a) => a.id === form.asset_id);
    const payload = {
      title: form.title,
      asset_id: form.asset_id || null,
      asset_name: selectedAsset?.name || '',
      type: form.type,
      scheduled_date: form.scheduled_date,
      technician: form.technician,
      priority: form.priority,
      status: form.status,
      notes: form.notes,
    };

    const { error } = await supabase.from('scheduled_maintenance').insert(payload);
    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setModalOpen(false);
    loadAll();
  };

  const handleStatusChange = async (id: string, status: ScheduledMaintenance['status']) => {
    const updates: Record<string, unknown> = { status };
    if (status === 'completed') updates.completed_at = new Date().toISOString();
    await supabase.from('scheduled_maintenance').update(updates).eq('id', id);
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    if (detailTarget?.id === id) setDetailTarget({ ...detailTarget, status });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await supabase.from('scheduled_maintenance').delete().eq('id', deleteTarget.id);
    setDeleteTarget(null);
    loadAll();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const counts = {
    upcoming: schedules.filter((s) => s.status === 'upcoming').length,
    overdue: schedules.filter((s) => s.status === 'overdue').length,
    completed: schedules.filter((s) => s.status === 'completed').length,
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-teal-600 uppercase mb-1">
            Maintenance Calendar
          </p>
          <h1 className="text-3xl font-black text-slate-900">Scheduled Maintenance</h1>
          <p className="text-sm text-slate-500 mt-1">
            Plan and track upcoming, overdue, and completed maintenance tasks.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus size={18} />
          Schedule Maintenance
        </Button>
      </div>

      {/* Summary pills */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5">
          <Clock size={16} className="text-sky-600" />
          <span className="text-sm font-semibold text-sky-700">{counts.upcoming} Upcoming</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5">
          <AlertCircle size={16} className="text-rose-600" />
          <span className="text-sm font-semibold text-rose-700">{counts.overdue} Overdue</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
          <CheckCircle2 size={16} className="text-emerald-600" />
          <span className="text-sm font-semibold text-emerald-700">{counts.completed} Completed</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <Input
            placeholder="Search by title, asset, or technician..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="pl-9 min-w-[140px]">
              <option value="all">All Status</option>
              <option value="upcoming">Upcoming</option>
              <option value="overdue">Overdue</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
          <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="min-w-[140px]">
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </Select>
        </div>
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Calendar size={28} />}
            title={schedules.length === 0 ? 'No scheduled maintenance' : 'No tasks match your filters'}
            description={
              schedules.length === 0
                ? 'Schedule your first maintenance task or load demo data to see how it works.'
                : 'Try adjusting your search or filters.'
            }
            action={
              schedules.length === 0 ? (
                <div className="flex gap-2">
                  <Button onClick={openCreateModal}>
                    <Plus size={16} /> Schedule
                  </Button>
                  <Button variant="outline" onClick={seedDemo} disabled={seeding}>
                    {seeding ? <Spinner size="sm" /> : 'Load demo data'}
                  </Button>
                </div>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const tMeta = TYPE_META[s.type] ?? TYPE_META.custom;
            const sMeta = STATUS_META[s.status] ?? STATUS_META.upcoming;
            const pMeta = PRIORITY_META[s.priority] ?? PRIORITY_META.medium;
            const SIcon = sMeta.icon;
            const isOverdue = s.status === 'overdue';
            return (
              <Card
                key={s.id}
                className={cn(
                  'p-5 transition-all cursor-pointer hover:shadow-md',
                  isOverdue && 'border-rose-200 bg-rose-50/30'
                )}
                onClick={() => setDetailTarget(s)}
              >
                {/* Top row: type + status */}
                <div className="flex items-center justify-between mb-3">
                  <Badge color={tMeta.color}>{tMeta.label}</Badge>
                  <Badge color={sMeta.color} dot>
                    <SIcon size={10} />
                    {sMeta.label}
                  </Badge>
                </div>

                {/* Title */}
                <h3 className="font-bold text-slate-900 text-base leading-tight mb-1">{s.title}</h3>
                <p className="text-sm text-slate-500 mb-4">{s.asset_name || 'Unassigned asset'}</p>

                {/* Date */}
                <div className="flex items-center gap-2 text-sm text-slate-600 mb-3">
                  <Calendar size={14} className="text-slate-400" />
                  <span className={cn('font-medium', isOverdue && 'text-rose-600')}>
                    {formatDate(s.scheduled_date)}
                  </span>
                </div>

                {/* Technician */}
                <div className="flex items-center gap-2 text-sm text-slate-600 mb-3">
                  <User size={14} className="text-slate-400" />
                  <span>{s.technician || 'Unassigned'}</span>
                </div>

                {/* Priority */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs text-slate-400">Priority:</span>
                  <Badge color={pMeta.color}>{pMeta.label}</Badge>
                </div>

                {/* Notes */}
                {s.notes && (
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4">{s.notes}</p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                  {s.status !== 'completed' && s.status !== 'cancelled' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleStatusChange(s.id, 'completed'); }}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
                    >
                      Mark complete
                    </button>
                  )}
                  {s.status === 'completed' && (
                    <span className="text-xs font-medium text-emerald-600">Completed</span>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); setDetailTarget(s); }}
                    className="flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-800 transition-colors"
                  >
                    Details <ChevronRight size={14} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Maintenance"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Spinner size="sm" /> : 'Schedule'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}
          <Input
            label="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Quarterly Safety Inspection"
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Linked Asset"
              value={form.asset_id}
              onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
            >
              <option value="">None</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
              ))}
            </Select>
            <Select
              label="Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as ScheduledMaintenance['type'] })}
            >
              {Object.entries(TYPE_META).map(([value, meta]) => (
                <option key={value} value={value}>{meta.label}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Scheduled Date"
              type="date"
              value={form.scheduled_date}
              onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })}
            />
            <Input
              label="Technician"
              value={form.technician}
              onChange={(e) => setForm({ ...form, technician: e.target.value })}
              placeholder="e.g. Bilal Khan"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as ScheduledMaintenance['priority'] })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </Select>
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ScheduledMaintenance['status'] })}
            >
              <option value="upcoming">Upcoming</option>
              <option value="overdue">Overdue</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
          <Textarea
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={3}
            placeholder="Additional details..."
          />
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title="Maintenance Details"
        size="md"
      >
        {detailTarget && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge color={TYPE_META[detailTarget.type].color}>{TYPE_META[detailTarget.type].label}</Badge>
              <Badge color={STATUS_META[detailTarget.status].color} dot>{STATUS_META[detailTarget.status].label}</Badge>
              <Badge color={PRIORITY_META[detailTarget.priority].color}>{PRIORITY_META[detailTarget.priority].label}</Badge>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{detailTarget.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{detailTarget.asset_name || 'Unassigned asset'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <p className="text-xs text-slate-400 font-medium">Scheduled Date</p>
                <p className="text-sm font-semibold text-slate-700 mt-1">{formatDate(detailTarget.scheduled_date)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">Technician</p>
                <p className="text-sm font-semibold text-slate-700 mt-1">{detailTarget.technician || 'Unassigned'}</p>
              </div>
            </div>
            {detailTarget.notes && (
              <div>
                <p className="text-xs text-slate-400 font-medium mb-1">Notes</p>
                <p className="text-sm text-slate-600 bg-slate-50 rounded-lg p-3">{detailTarget.notes}</p>
              </div>
            )}
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              {detailTarget.status !== 'completed' && detailTarget.status !== 'cancelled' && (
                <Button size="sm" onClick={() => handleStatusChange(detailTarget.id, 'completed')}>
                  <CheckCircle2 size={14} /> Mark Complete
                </Button>
              )}
              {detailTarget.asset_id && (
                <Button size="sm" variant="outline" onClick={() => { onOpenAsset(detailTarget.asset_id!); setDetailTarget(null); }}>
                  Open Asset <ChevronRight size={14} />
                </Button>
              )}
              <Button size="sm" variant="danger" onClick={() => { setDeleteTarget(detailTarget); setDetailTarget(null); }}>
                <X size={14} /> Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Maintenance Task"
        message={`Delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
