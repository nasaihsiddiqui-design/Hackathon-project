import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  ChevronRight,
  AlertTriangle,
  Wrench,
  Calendar,
  Info,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Spinner, EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { formatDateTime, cn } from '../lib/constants';
import type { Notification } from '../lib/types';

interface NotificationsPageProps {
  onOpenAsset: (assetId: string) => void;
}

const TYPE_META: Record<Notification['type'], { label: string; icon: typeof Bell; color: string; badgeColor: string }> = {
  critical_issue: { label: 'Critical', icon: AlertTriangle, color: 'text-rose-600 bg-rose-50', badgeColor: 'rose' },
  maintenance_overdue: { label: 'Overdue', icon: Wrench, color: 'text-amber-600 bg-amber-50', badgeColor: 'amber' },
  scheduled_due: { label: 'Scheduled', icon: Calendar, color: 'text-sky-600 bg-sky-50', badgeColor: 'sky' },
  status_change: { label: 'Update', icon: RefreshCw, color: 'text-slate-600 bg-slate-100', badgeColor: 'slate' },
  general: { label: 'Reported', icon: Info, color: 'text-teal-600 bg-teal-50', badgeColor: 'amber' },
};

const DEMO_NOTIFICATIONS = [
  {
    title: 'Critical issue assigned to you',
    description: 'Generator fuel level sensor fault was assigned to Bilal Khan.',
    type: 'critical_issue' as Notification['type'],
    created_at: new Date(Date.now() - 1000 * 60 * 80).toISOString(),
  },
  {
    title: 'Generator maintenance is overdue',
    description: 'Emergency repair for Backup Generator is now overdue and still blocked by parts.',
    type: 'maintenance_overdue' as Notification['type'],
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    title: 'Scheduled maintenance is due tomorrow',
    description: 'Quarterly inspection for Fire Extinguisher Block A is due soon.',
    type: 'scheduled_due' as Notification['type'],
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
  },
];

export function NotificationsPage({ onOpenAsset }: NotificationsPageProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', type: 'general' as Notification['type'] });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    setNotifications((data || []) as Notification[]);
    setLoading(false);
  };

  const seedDemoNotifications = async () => {
    setSeeding(true);
    const rows = DEMO_NOTIFICATIONS.map((n) => ({
      title: n.title,
      description: n.description,
      type: n.type,
      created_at: n.created_at,
    }));
    await supabase.from('notifications').insert(rows);
    await loadNotifications();
    setSeeding(false);
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleCreate = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('notifications').insert({
      title: form.title,
      description: form.description,
      type: form.type,
    }).select().single();
    if (!error && data) {
      setNotifications([data as Notification, ...notifications]);
      setForm({ title: '', description: '', type: 'general' });
      setCreateModal(false);
    }
    setSaving(false);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-teal-600 uppercase mb-1">
            MaintainIQ Workspace
          </p>
          <h1 className="text-3xl font-black text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500 mt-1">
            Stay aware of new issues, critical assignments, overdue service, and status changes.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck size={16} />
              Mark All as Read
            </Button>
          )}
          <Button size="sm" onClick={() => setCreateModal(true)}>
            <Plus size={16} />
            Add
          </Button>
        </div>
      </div>

      {/* Unread count pill */}
      {unreadCount > 0 && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-sm font-semibold text-rose-700">
            <Bell size={14} />
            {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Notification list */}
      {notifications.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BellOff size={28} />}
            title="No notifications"
            description="New issues, overdue maintenance, and status changes will appear here."
            action={
              <Button variant="outline" onClick={seedDemoNotifications} disabled={seeding}>
                {seeding ? <Spinner size="sm" /> : 'Load demo notifications'}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const meta = TYPE_META[n.type] ?? TYPE_META.general;
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                className={cn(
                  'rounded-2xl border bg-white p-5 transition-all',
                  n.is_read
                    ? 'border-slate-200 opacity-70'
                    : 'border-slate-200 shadow-sm'
                )}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl shrink-0 mt-0.5', meta.color)}>
                    <Icon size={18} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className={cn('text-base font-bold', n.is_read ? 'text-slate-500' : 'text-slate-900')}>
                          {n.title}
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">{n.description}</p>
                        <p className="text-xs text-slate-400 mt-2 font-medium">{formatDateTime(n.created_at)}</p>
                      </div>
                      <Badge color={meta.badgeColor as string} className="shrink-0 mt-0.5">
                        {n.is_read ? 'Read' : 'Reported'}
                      </Badge>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-center">
                    {!n.is_read && (
                      <button
                        onClick={() => markRead(n.id)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all"
                      >
                        Mark read
                      </button>
                    )}
                    {n.related_asset_id && (
                      <button
                        onClick={() => onOpenAsset(n.related_asset_id!)}
                        className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-100 transition-all"
                      >
                        Open related
                        <ChevronRight size={14} />
                      </button>
                    )}
                    {!n.related_asset_id && (
                      <button
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-500 cursor-default"
                        disabled
                      >
                        Open related
                        <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={createModal}
        onClose={() => setCreateModal(false)}
        title="Create Notification"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving || !form.title.trim()}>
              {saving ? <Spinner size="sm" /> : 'Create'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Notification title"
          />
          <Select
            label="Type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as Notification['type'] })}
          >
            <option value="general">General</option>
            <option value="critical_issue">Critical Issue</option>
            <option value="maintenance_overdue">Maintenance Overdue</option>
            <option value="scheduled_due">Scheduled Due</option>
            <option value="status_change">Status Change</option>
          </Select>
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            placeholder="Notification details..."
          />
        </div>
      </Modal>
    </div>
  );
}
