import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Calendar, Wrench, Clock, CheckCircle2, AlertCircle, X, Sparkles, ChevronRight, User } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, formatDate, SCHEDULED_TYPES, SCHEDULED_STATUSES, ISSUE_PRIORITIES, getScheduledTypeMeta, getScheduledStatusMeta, getIssuePriorityMeta, logActivity } from '../lib/constants.js';

const stagger = { animate: { transition: { staggerChildren: 0.05 } } };
const item = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

const empty = { title: '', asset_id: '', type: 'preventive_maintenance', scheduled_date: '', technician: '', priority: 'medium', notes: '' };

const statusIcons = {
  upcoming: Clock, overdue: AlertCircle, completed: CheckCircle2, cancelled: X,
};

export function ScheduledMaintenancePage({ onOpenAsset }) {
  const [items, setItems] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: items }, { data: ast }] = await Promise.all([
      supabase.from('scheduled_maintenance').select('*, assets(id, name, code)').order('scheduled_date', { ascending: false }),
      supabase.from('assets').select('id, name, code').order('name', { ascending: true }),
    ]);
    setItems(items || []); setAssets(ast || []); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = items.filter((m) => {
    const q = search.toLowerCase();
    const match = !q || (m.title || '').toLowerCase().includes(q) || (m.asset_name || '').toLowerCase().includes(q) || (m.technician || '').toLowerCase().includes(q);
    return match && (!statusFilter || m.status === statusFilter) && (!typeFilter || m.type === typeFilter);
  });

  const counts = {
    upcoming: items.filter((i) => i.status === 'upcoming').length,
    overdue: items.filter((i) => i.status === 'overdue').length,
    completed: items.filter((i) => i.status === 'completed').length,
    cancelled: items.filter((i) => i.status === 'cancelled').length,
  };

  const save = async () => {
    if (!form.title.trim() || !form.scheduled_date) return;
    setSaving(true);
    const asset = assets.find((a) => a.id === form.asset_id);
    const payload = { ...form, asset_name: asset?.name || '', scheduled_date: form.scheduled_date };
    const { data } = await supabase.from('scheduled_maintenance').insert(payload).select().single();
    if (data && data.asset_id) await logActivity(data.asset_id, 'maintenance_scheduled', `Maintenance scheduled: ${form.title}`);
    setSaving(false); setModalOpen(false); setForm(empty); load();
  };

  const markComplete = async (m) => {
    await supabase.from('scheduled_maintenance').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', m.id);
    if (m.asset_id) await logActivity(m.asset_id, 'updated', `Maintenance completed: ${m.title}`);
    load();
  };

  const seedDemo = async () => {
    setSeeding(true);
    const types = SCHEDULED_TYPES.map((t) => t.value);
    const techs = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'];
    const today = new Date();
    const demos = [];
    for (let i = 0; i < 8; i++) {
      const offset = (i - 3) * 5;
      const d = new Date(today); d.setDate(d.getDate() + offset);
      const status = offset < 0 ? (i % 3 === 0 ? 'completed' : 'overdue') : i === 7 ? 'cancelled' : 'upcoming';
      const asset = assets[i % Math.max(assets.length, 1)] || assets[0];
      demos.push({
        title: ['Quarterly Safety Inspection', 'Oil Change Service', 'Calibration Check', 'Filter Replacement', 'Deep Clean', 'Annual Certification'][i % 6],
        asset_id: asset?.id || null,
        asset_name: asset?.name || 'Demo Asset',
        type: types[i % types.length],
        scheduled_date: d.toISOString().slice(0, 10),
        technician: techs[i % techs.length],
        priority: ISSUE_PRIORITIES[i % ISSUE_PRIORITIES.length].value,
        status,
        notes: 'Demo maintenance task generated for testing.',
      });
    }
    if (demos.length) await supabase.from('scheduled_maintenance').insert(demos);
    setSeeding(false); load();
  };

  const openCreate = () => { setForm({ ...empty, asset_id: assets[0]?.id || '', scheduled_date: new Date().toISOString().slice(0, 10) }); setModalOpen(true); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Scheduled Maintenance</h1>
          <p className="mt-1 text-sm text-slate-500">{items.length} maintenance tasks scheduled</p>
        </div>
        <div className="flex gap-2">
          {items.length === 0 && <Button variant="outline" onClick={seedDemo} disabled={seeding}>{seeding ? <Spinner size="sm" /> : <Sparkles size={16} />} Seed Demo</Button>}
          <Button onClick={openCreate}><Plus size={16} /> Schedule Task</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SCHEDULED_STATUSES.map((s) => {
          const Icon = statusIcons[s.value] || Clock;
          return (
            <motion.div key={s.value} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }}>
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', `bg-${s.color}-50`, `text-${s.color}-600`)}>
                    <Icon size={16} />
                  </div>
                  <span className="text-2xl font-black text-slate-900">{counts[s.value] || 0}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-500">{s.label}</p>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Statuses</option>
            {SCHEDULED_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Types</option>
            {SCHEDULED_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-0">
          <EmptyState icon={<Calendar size={28} />} title="No maintenance scheduled" description="Schedule a maintenance task or seed demo data to get started."
            action={<div className="flex gap-2"><Button variant="outline" onClick={seedDemo} disabled={seeding}><Sparkles size={16} /> Seed Demo</Button><Button onClick={openCreate}><Plus size={16} /> Schedule Task</Button></div>} />
        </Card>
      ) : (
        <motion.div variants={stagger} initial="initial" animate="animate" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const stm = getScheduledStatusMeta(m.status);
            const tm = getScheduledTypeMeta(m.type);
            const pm = getIssuePriorityMeta(m.priority);
            const Icon = statusIcons[m.status] || Wrench;
            return (
              <motion.div key={m.id} variants={item} whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }}>
                <Card className="h-full cursor-pointer p-5" onClick={() => setDetailItem(m)}>
                  <div className="flex items-start justify-between">
                    <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', `bg-${stm.color}-50`, `text-${stm.color}-600`)}><Icon size={18} /></div>
                    <Badge color={stm.color} dot>{stm.label}</Badge>
                  </div>
                  <h3 className="mt-3 line-clamp-1 text-sm font-bold text-slate-900">{m.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge color={tm.color}>{tm.label}</Badge>
                    <Badge color={pm.color}>{pm.label}</Badge>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-slate-50 pt-3">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500"><Calendar size={12} className="text-slate-300" /> {formatDate(m.scheduled_date)}</p>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500"><User size={12} className="text-slate-300" /> {m.technician || 'Unassigned'}</p>
                  </div>
                  {m.assets && (
                    <button onClick={(e) => { e.stopPropagation(); onOpenAsset(m.assets.id); }}
                      className="mt-2 text-xs font-semibold text-teal-600 hover:text-teal-700">{m.assets.name}</button>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="lg" title="Schedule Maintenance Task"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving ? <Spinner size="sm" /> : 'Schedule'}</Button></>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Quarterly Inspection" /></div>
          <Select label="Asset" value={form.asset_id} onChange={(e) => setForm({ ...form, asset_id: e.target.value })}>
            <option value="">No specific asset</option>
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
          </Select>
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {SCHEDULED_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Input label="Scheduled Date" type="date" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
          <Input label="Technician" value={form.technician} onChange={(e) => setForm({ ...form, technician: e.target.value })} placeholder="Assigned technician" />
          <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {ISSUE_PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
          <div className="sm:col-span-2"><Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} /></div>
        </div>
      </Modal>

      <Modal open={!!detailItem} onClose={() => setDetailItem(null)} size="md" title="Maintenance Details"
        footer={detailItem && detailItem.status !== 'completed' ? <Button onClick={() => { markComplete(detailItem); setDetailItem(null); }}><CheckCircle2 size={16} /> Mark Complete</Button> : null}>
        {detailItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge color={getScheduledStatusMeta(detailItem.status).color} dot>{getScheduledStatusMeta(detailItem.status).label}</Badge>
              <Badge color={getScheduledTypeMeta(detailItem.type).color}>{getScheduledTypeMeta(detailItem.type).label}</Badge>
              <Badge color={getIssuePriorityMeta(detailItem.priority).color}>{getIssuePriorityMeta(detailItem.priority).label}</Badge>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span className="text-slate-500">Date</span><span className="font-semibold text-slate-800">{formatDate(detailItem.scheduled_date)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Technician</span><span className="font-semibold text-slate-800">{detailItem.technician || 'Unassigned'}</span></div>
              {detailItem.assets && (
                <button onClick={() => { onOpenAsset(detailItem.assets.id); setDetailItem(null); }}
                  className="flex w-full items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100">
                  <span className="font-semibold text-teal-600">{detailItem.assets.name}</span>
                  <ChevronRight size={14} className="text-slate-300" />
                </button>
              )}
            </div>
            {detailItem.notes && <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{detailItem.notes}</div>}
          </div>
        )}
      </Modal>
    </div>
  );
}
