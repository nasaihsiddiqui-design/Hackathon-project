import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Bell, AlertTriangle, Wrench, CheckCircle2, Info, Check, Sparkles, ChevronRight, Package } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, timeAgo, formatDateTime } from '../lib/constants.js';

const stagger = { animate: { transition: { staggerChildren: 0.04 } } };
const item = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

const notifTypes = [
  { value: 'issue', label: 'Issue', icon: AlertTriangle, color: 'rose' },
  { value: 'maintenance', label: 'Maintenance', icon: Wrench, color: 'amber' },
  { value: 'asset', label: 'Asset', icon: Package, color: 'teal' },
  { value: 'success', label: 'Success', icon: CheckCircle2, color: 'emerald' },
  { value: 'info', label: 'Info', icon: Info, color: 'sky' },
  { value: 'general', label: 'General', icon: Bell, color: 'slate' },
];

const getTypeMeta = (v) => notifTypes.find((t) => t.value === v) || notifTypes[notifTypes.length - 1];

const empty = { title: '', description: '', type: 'general', related_asset_id: '' };

export function NotificationsPage({ onOpenAsset }) {
  const [notifications, setNotifications] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: notifs }, { data: ast }] = await Promise.all([
      supabase.from('notifications').select('*, assets(id, name, code)').order('created_at', { ascending: false }),
      supabase.from('assets').select('id, name, code').order('name', { ascending: true }),
    ]);
    setNotifications(notifs || []); setAssets(ast || []); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = notifications.filter((n) => {
    const typeOk = !filter || n.type === filter;
    const readOk = !unreadOnly || !n.is_read;
    return typeOk && readOk;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markRead = async (n) => {
    if (n.is_read) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
    load();
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.is_read);
    if (!unread.length) return;
    await supabase.from('notifications').update({ is_read: true }).in('id', unread.map((n) => n.id));
    load();
  };

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    await supabase.from('notifications').insert({ ...form, related_asset_id: form.related_asset_id || null });
    setSaving(false); setModalOpen(false); setForm(empty); load();
  };

  const seedDemo = async () => {
    setSeeding(true);
    const samples = [
      { title: 'Critical Issue Reported', description: 'Forklift A1 has a hydraulic leak requiring immediate attention.', type: 'issue' },
      { title: 'Maintenance Overdue', description: 'Quarterly inspection for HVAC Unit 3 is past due.', type: 'maintenance' },
      { title: 'New Asset Added', description: 'Asset "Compressor B2" has been added to inventory.', type: 'asset' },
      { title: 'Issue Resolved', description: 'Reported issue on Conveyor Belt C has been resolved.', type: 'success' },
      { title: 'System Update', description: 'AssetCare platform updated to version 2.4 with new features.', type: 'info' },
      { title: 'Scheduled Reminder', description: 'Annual service for Generator X1 is scheduled for next week.', type: 'maintenance' },
      { title: 'Asset Status Changed', description: 'Forklift A2 has been marked as decommissioned.', type: 'asset' },
    ];
    const payload = samples.map((s) => ({ ...s, is_read: Math.random() > 0.5, related_asset_id: assets[Math.floor(Math.random() * Math.max(assets.length, 1))]?.id || null }));
    if (payload.length) await supabase.from('notifications').insert(payload);
    setSeeding(false); load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">{unreadCount} unread of {notifications.length} total</p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && <Button variant="outline" onClick={markAllRead}><Check size={16} /> Mark All Read</Button>}
          {notifications.length === 0 && <Button variant="outline" onClick={seedDemo} disabled={seeding}>{seeding ? <Spinner size="sm" /> : <Sparkles size={16} />} Seed Demo</Button>}
          <Button onClick={() => { setForm({ ...empty, related_asset_id: assets[0]?.id || '' }); setModalOpen(true); }}><Plus size={16} /> Create</Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Types</option>
            {notifTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <button onClick={() => setUnreadOnly(!unreadOnly)}
            className={cn('flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
              unreadOnly ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50')}>
            <Check size={14} /> Unread Only
          </button>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-0">
          <EmptyState icon={<Bell size={28} />} title="No notifications" description="You're all caught up! New notifications will appear here."
            action={notifications.length === 0 ? <Button variant="outline" onClick={seedDemo} disabled={seeding}><Sparkles size={16} /> Seed Demo</Button> : null} />
        </Card>
      ) : (
        <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-3">
          {filtered.map((n) => {
            const tm = getTypeMeta(n.type);
            const Icon = tm.icon;
            return (
              <motion.div key={n.id} variants={item} whileHover={{ x: 4 }} whileTap={{ scale: 0.99 }}>
                <Card className={cn('flex items-start gap-3 p-4', !n.is_read && 'ring-1 ring-teal-500/20')}>
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', `bg-${tm.color}-50`, `text-${tm.color}-600`)}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{n.title}</p>
                      {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-teal-500" />}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">{n.description}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-xs text-slate-400">{timeAgo(n.created_at)}</span>
                      <Badge color={tm.color}>{tm.label}</Badge>
                      {n.assets && (
                        <button onClick={() => onOpenAsset(n.assets.id)} className="flex items-center gap-0.5 text-xs font-semibold text-teal-600 hover:text-teal-700">
                          {n.assets.name} <ChevronRight size={12} />
                        </button>
                      )}
                      {!n.is_read && (
                        <button onClick={() => markRead(n)} className="ml-auto flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-teal-600">
                          <Check size={12} /> Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Notification"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving ? <Spinner size="sm" /> : 'Create'}</Button></>}>
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Notification title" />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {notifTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Select label="Related Asset" value={form.related_asset_id} onChange={(e) => setForm({ ...form, related_asset_id: e.target.value })}>
            <option value="">None</option>
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
          </Select>
        </div>
      </Modal>
    </div>
  );
}
