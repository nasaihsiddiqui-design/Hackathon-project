import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, AlertTriangle, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, timeAgo, ISSUE_STATUSES, ISSUE_SEVERITIES, ISSUE_PRIORITIES, getIssueStatusMeta, getIssueSeverityMeta, getIssuePriorityMeta, logActivity } from '../lib/constants.js';

const stagger = { animate: { transition: { staggerChildren: 0.05 } } };
const item = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

const empty = { title: '', description: '', severity: 'medium', status: 'open', priority: 'medium', asset_id: '', reported_by_name: '', reported_by_email: '' };

export function IssuesPage({ onOpenIssue, onOpenAsset }) {
  const [issues, setIssues] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sevFilter, setSevFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: iss }, { data: ast }] = await Promise.all([
      supabase.from('issues').select('*, assets(id, name, code)').order('created_at', { ascending: false }),
      supabase.from('assets').select('id, name, code').order('name', { ascending: true }),
    ]);
    setIssues(iss || []); setAssets(ast || []); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = issues.filter((i) => {
    const q = search.toLowerCase();
    const match = !q || (i.title || '').toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q) || (i.assets?.name || '').toLowerCase().includes(q);
    return match && (!statusFilter || i.status === statusFilter) && (!sevFilter || i.severity === sevFilter);
  });

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const payload = { ...form, asset_id: form.asset_id || null };
    const { data } = await supabase.from('issues').insert(payload).select().single();
    if (data && data.asset_id) await logActivity(data.asset_id, 'issue_reported', `Issue reported: ${form.title}`);
    setSaving(false); setModalOpen(false); setForm(empty); load();
  };

  const openCreate = () => { setForm({ ...empty, asset_id: assets[0]?.id || '' }); setModalOpen(true); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Issues</h1>
          <p className="mt-1 text-sm text-slate-500">{issues.length} total issues tracked</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Report Issue</Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search issues..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Statuses</option>
            {ISSUE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={sevFilter} onChange={(e) => setSevFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Severities</option>
            {ISSUE_SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-0">
          <EmptyState icon={<AlertTriangle size={28} />} title="No issues found" description="Try adjusting your filters or report a new issue."
            action={<Button onClick={openCreate}><Plus size={16} /> Report Issue</Button>} />
        </Card>
      ) : (
        <motion.div variants={stagger} initial="initial" animate="animate" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((i) => {
            const sm = getIssueStatusMeta(i.status);
            const sev = getIssueSeverityMeta(i.severity);
            const pm = getIssuePriorityMeta(i.priority);
            return (
              <motion.div key={i.id} variants={item} whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }}>
                <Card className="h-full cursor-pointer p-5" onClick={() => onOpenIssue(i.id)}>
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500"><AlertTriangle size={18} /></div>
                    <ChevronRight size={18} className="text-slate-300" />
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-sm font-bold text-slate-900">{i.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{i.description || 'No description'}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge color={sm.color} dot>{sm.label}</Badge>
                    <Badge color={sev.color}>{sev.label}</Badge>
                    <Badge color={pm.color}>{pm.label}</Badge>
                  </div>
                  {i.assets && (
                    <button onClick={(e) => { e.stopPropagation(); onOpenAsset(i.assets.id); }}
                      className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700">
                      <span className="truncate">{i.assets.name}</span>
                    </button>
                  )}
                  <p className="mt-2 text-xs text-slate-400">{timeAgo(i.created_at)}</p>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="lg" title="Report New Issue"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving ? <Spinner size="sm" /> : 'Report'}</Button></>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Brief issue title" />
          </div>
          <Select label="Asset" value={form.asset_id} onChange={(e) => setForm({ ...form, asset_id: e.target.value })}>
            <option value="">No specific asset</option>
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
          </Select>
          <Select label="Severity" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
            {ISSUE_SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {ISSUE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {ISSUE_PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
          <Input label="Reported By (Name)" value={form.reported_by_name} onChange={(e) => setForm({ ...form, reported_by_name: e.target.value })} />
          <Input label="Reported By (Email)" value={form.reported_by_email} onChange={(e) => setForm({ ...form, reported_by_email: e.target.value })} />
          <div className="sm:col-span-2">
            <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
