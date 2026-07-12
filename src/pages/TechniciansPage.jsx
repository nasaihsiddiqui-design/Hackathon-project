import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Plus, Search, Mail, Phone, Wrench, CheckCircle2,
  AlertTriangle, Trash2, Pencil, X,
} from 'lucide-react';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState, ConfirmDialog } from '../components/ui/EmptyState.jsx';
import { cn } from '../lib/constants.js';

const SPECIALIZATIONS = [
  { value: 'HVAC', color: 'sky' },
  { value: 'Electrical', color: 'amber' },
  { value: 'Plumbing', color: 'teal' },
  { value: 'General', color: 'slate' },
  { value: 'Mechanical', color: 'violet' },
  { value: 'IT', color: 'blue' },
];

const AVATAR_GRADIENTS = [
  'from-teal-400 to-teal-600',
  'from-sky-400 to-sky-600',
  'from-amber-400 to-amber-600',
  'from-rose-400 to-rose-600',
  'from-violet-400 to-violet-600',
  'from-emerald-400 to-emerald-600',
  'from-orange-400 to-orange-600',
];

function getAvatarGradient(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

const STORAGE_KEY = 'assetcare_technicians';

const DEMO_TECHNICIANS = [
  { id: 't1', name: 'Bilal Khan', email: 'bilal.khan@assetcare.com', phone: '+1 555-0101', specializations: ['HVAC', 'Mechanical'], status: 'active', assignedIssues: 3, completedTasks: 47 },
  { id: 't2', name: 'Sara Ahmed', email: 'sara.ahmed@assetcare.com', phone: '+1 555-0102', specializations: ['Electrical', 'IT'], status: 'active', assignedIssues: 1, completedTasks: 32 },
  { id: 't3', name: 'Usman Tariq', email: 'usman.tariq@assetcare.com', phone: '+1 555-0103', specializations: ['Plumbing', 'General'], status: 'active', assignedIssues: 0, completedTasks: 58 },
  { id: 't4', name: 'Ali Raza', email: 'ali.raza@assetcare.com', phone: '+1 555-0104', specializations: ['Mechanical', 'HVAC'], status: 'inactive', assignedIssues: 0, completedTasks: 12 },
];

export function TechniciansPage() {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', specializations: [], status: 'active' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setTechnicians(JSON.parse(stored));
      else { localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_TECHNICIANS)); setTechnicians(DEMO_TECHNICIANS); }
    } catch { setTechnicians(DEMO_TECHNICIANS); }
    setLoading(false);
  }, []);

  const persist = (list) => { setTechnicians(list); localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); };

  const filtered = technicians.filter((t) => {
    const ms = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.email.toLowerCase().includes(search.toLowerCase());
    const mf = specFilter === 'all' || t.specializations.includes(specFilter);
    return ms && mf;
  });

  const openCreate = () => { setEditTarget(null); setForm({ name: '', email: '', phone: '', specializations: [], status: 'active' }); setError(null); setModalOpen(true); };
  const openEdit = (tech) => { setEditTarget(tech); setForm({ name: tech.name, email: tech.email, phone: tech.phone, specializations: tech.specializations, status: tech.status }); setError(null); setModalOpen(true); };

  const toggleSpec = (spec) => {
    setForm((f) => ({ ...f, specializations: f.specializations.includes(spec) ? f.specializations.filter((s) => s !== spec) : [...f.specializations, spec] }));
  };

  const handleSave = () => {
    if (!form.name.trim()) { setError('Name is required.'); return; }
    if (!form.email.trim()) { setError('Email is required.'); return; }
    setSaving(true);
    if (editTarget) persist(technicians.map((t) => t.id === editTarget.id ? { ...editTarget, ...form } : t));
    else persist([{ id: 't' + Date.now(), ...form, assignedIssues: 0, completedTasks: 0 }, ...technicians]);
    setSaving(false); setModalOpen(false);
  };

  const handleDelete = () => { persist(technicians.filter((t) => t.id !== deleteTarget.id)); setDeleteTarget(null); };
  const toggleStatus = (tech) => persist(technicians.map((t) => t.id === tech.id ? { ...t, status: t.status === 'active' ? 'inactive' : 'active' } : t));

  if (loading) return <div className="flex items-center justify-center py-20"><Spinner size="lg" /></div>;

  const activeCount = technicians.filter((t) => t.status === 'active').length;
  const totalAssigned = technicians.reduce((sum, t) => sum + t.assignedIssues, 0);
  const totalCompleted = technicians.reduce((sum, t) => sum + t.completedTasks, 0);

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-bold tracking-widest text-teal-600 uppercase mb-1">Team Management</p>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900">Technicians</h1>
            <p className="text-sm text-slate-500 mt-1">Manage your maintenance team, specializations, and workload.</p>
          </div>
          <Button onClick={openCreate}><Plus size={18} /> Add Technician</Button>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Technicians', value: technicians.length, icon: Users, gradient: 'from-teal-500 to-teal-700' },
          { label: 'Active Now', value: activeCount, icon: CheckCircle2, gradient: 'from-emerald-500 to-emerald-700' },
          { label: 'Assigned Issues', value: totalAssigned, icon: AlertTriangle, gradient: 'from-amber-500 to-amber-700' },
          { label: 'Tasks Completed', value: totalCompleted, icon: Wrench, gradient: 'from-sky-500 to-sky-700' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', stat.gradient)}><Icon size={18} /></div>
                <div><p className="text-2xl font-black text-slate-900">{stat.value}</p><p className="text-xs font-semibold text-slate-500">{stat.label}</p></div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
          <Input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={specFilter} onChange={(e) => setSpecFilter(e.target.value)} className="sm:w-48">
          <option value="all">All Specializations</option>
          {SPECIALIZATIONS.map((s) => <option key={s.value} value={s.value}>{s.value}</option>)}
        </Select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card><EmptyState icon={<Users size={28} />} title="No technicians found" description="Add your first technician or adjust your filters." /></Card>
      ) : (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {filtered.map((tech, idx) => (
              <motion.div key={tech.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05, type: 'spring', damping: 25 }} whileHover={{ y: -4 }}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={cn('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white font-bold text-lg shadow-md', getAvatarGradient(tech.name))}>{getInitials(tech.name)}</div>
                    <div>
                      <h3 className="font-bold text-slate-900">{tech.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={cn('h-2 w-2 rounded-full', tech.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300')} />
                        <span className={cn('text-xs font-semibold', tech.status === 'active' ? 'text-emerald-600' : 'text-slate-400')}>{tech.status === 'active' ? 'Active' : 'Inactive'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => openEdit(tech)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-teal-600"><Pencil size={15} /></motion.button>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setDeleteTarget(tech)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500"><Trash2 size={15} /></motion.button>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600"><Mail size={14} className="text-slate-400" /><span className="truncate">{tech.email}</span></div>
                  <div className="flex items-center gap-2 text-sm text-slate-600"><Phone size={14} className="text-slate-400" /><span>{tech.phone || '—'}</span></div>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {tech.specializations.map((spec) => { const meta = SPECIALIZATIONS.find((s) => s.value === spec); return <Badge key={spec} color={meta?.color || 'slate'}>{spec}</Badge>; })}
                </div>
                <div className="flex items-center gap-4 pt-3 border-t border-slate-50">
                  <div className="flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber-500" /><span className="text-sm font-bold text-slate-700">{tech.assignedIssues}</span><span className="text-xs text-slate-400">assigned</span></div>
                  <div className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /><span className="text-sm font-bold text-slate-700">{tech.completedTasks}</span><span className="text-xs text-slate-400">completed</span></div>
                  <button onClick={() => toggleStatus(tech)} className="ml-auto text-xs font-semibold text-teal-600 hover:text-teal-800">{tech.status === 'active' ? 'Deactivate' : 'Activate'}</button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editTarget ? 'Edit Technician' : 'Add Technician'} size="md"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={saving}>{saving ? <Spinner size="sm" /> : editTarget ? 'Save' : 'Add'}</Button></>}>
        <div className="space-y-4">
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">{error}</div>}
          <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bilal Khan" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="e.g. bilal@company.com" />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. +1 555-0100" />
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Specializations</label>
            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => {
                const selected = form.specializations.includes(spec.value);
                return (
                  <motion.button key={spec.value} whileTap={{ scale: 0.95 }} onClick={() => toggleSpec(spec.value)}
                    className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-all',
                      selected ? 'bg-teal-50 border-teal-300 text-teal-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300')}>
                    {selected && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><CheckCircle2 size={12} /></motion.span>}
                    {spec.value}
                  </motion.button>
                );
              })}
            </div>
          </div>
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option><option value="inactive">Inactive</option>
          </Select>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Technician" message={`Remove "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
