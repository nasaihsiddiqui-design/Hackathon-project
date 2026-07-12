import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, QrCode, Package, Pencil, Trash2, Download, MapPin } from 'lucide-react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState, ConfirmDialog } from '../components/ui/EmptyState.jsx';
import { cn, formatDate, ASSET_STATUSES, ASSET_CONDITIONS, getAssetStatusMeta, getAssetConditionMeta, logActivity } from '../lib/constants.js';

const stagger = { animate: { transition: { staggerChildren: 0.04 } } };
const item = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

function AvatarTile({ name, code }) {
  const initials = (name || code || '?').slice(0, 2).toUpperCase();
  const colors = ['from-teal-400 to-teal-600', 'from-sky-400 to-sky-600', 'from-violet-400 to-violet-600', 'from-amber-400 to-amber-600', 'from-rose-400 to-rose-600'];
  const idx = (name || code || '').charCodeAt(0) % colors.length;
  return (
    <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white', colors[idx])}>
      {initials}
    </div>
  );
}

const empty = { name: '', code: '', category: 'General', location: '', status: 'operational', condition: 'good', serial_number: '', purchase_date: '', value: '', description: '' };

export function AssetsPage({ onOpenAsset }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [condFilter, setCondFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editAsset, setEditAsset] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [qrAsset, setQrAsset] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [deleteAsset, setDeleteAsset] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('assets').select('*').order('created_at', { ascending: false });
    setAssets(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = assets.filter((a) => {
    const q = search.toLowerCase();
    const match = !q || (a.name || '').toLowerCase().includes(q) || (a.code || '').toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q) || (a.location || '').toLowerCase().includes(q);
    return match && (!statusFilter || a.status === statusFilter) && (!condFilter || a.condition === condFilter);
  });

  const openCreate = () => { setEditAsset(null); setForm({ ...empty, code: 'AST-' + Math.random().toString(36).slice(2, 7).toUpperCase() }); setModalOpen(true); };
  const openEdit = (a) => { setEditAsset(a); setForm({ ...a, purchase_date: a.purchase_date || '', value: a.value || '' }); setModalOpen(true); };

  const save = async () => {
    if (!form.name.trim() || !form.code.trim()) return;
    setSaving(true);
    const payload = { ...form, value: form.value ? parseFloat(form.value) : 0, purchase_date: form.purchase_date || null };
    if (editAsset) {
      await supabase.from('assets').update(payload).eq('id', editAsset.id);
      await logActivity(editAsset.id, 'updated', `Asset "${form.name}" updated`);
    } else {
      const { data } = await supabase.from('assets').insert(payload).select().single();
      if (data) await logActivity(data.id, 'created', `Asset "${form.name}" created`);
    }
    setSaving(false); setModalOpen(false); load();
  };

  const confirmDelete = async () => {
    if (!deleteAsset) return;
    await supabase.from('assets').delete().eq('id', deleteAsset.id);
    await logActivity(deleteAsset.id, 'deleted', `Asset "${deleteAsset.name}" deleted`);
    setDeleteAsset(null); load();
  };

  const showQR = async (a) => {
    setQrAsset(a);
    const url = await QRCode.toDataURL(window.location.origin + '/#/asset/' + a.code, { width: 240, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } });
    setQrUrl(url);
  };

  const downloadQR = () => {
    const link = document.createElement('a');
    link.href = qrUrl; link.download = `qr-${qrAsset?.code || 'asset'}.png`; link.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Assets</h1>
          <p className="mt-1 text-sm text-slate-500">{assets.length} total assets in inventory</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Add Asset</Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, code, category..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Statuses</option>
            {ASSET_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={condFilter} onChange={(e) => setCondFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none">
            <option value="">All Conditions</option>
            {ASSET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-0">
          <EmptyState icon={<Package size={28} />} title="No assets found" description="Try adjusting your filters or add a new asset to get started."
            action={<Button onClick={openCreate}><Plus size={16} /> Add Asset</Button>} />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Condition</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <motion.tbody variants={stagger} initial="initial" animate="animate">
                {filtered.map((a) => {
                  const sm = getAssetStatusMeta(a.status);
                  const cm = getAssetConditionMeta(a.condition);
                  return (
                    <motion.tr key={a.id} variants={item} whileHover={{ backgroundColor: '#f8fafc' }}
                      className="border-b border-slate-50 last:border-0 cursor-pointer" onClick={() => onOpenAsset(a.id)}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <AvatarTile name={a.name} code={a.code} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{a.name}</p>
                            <p className="truncate text-xs text-slate-400">{a.serial_number || 'No serial'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3"><span className="font-mono text-xs font-semibold text-slate-600">{a.code}</span></td>
                      <td className="px-5 py-3"><span className="text-sm text-slate-600">{a.category}</span></td>
                      <td className="px-5 py-3"><span className="flex items-center gap-1 text-sm text-slate-600"><MapPin size={12} className="text-slate-300" />{a.location || '—'}</span></td>
                      <td className="px-5 py-3"><Badge color={sm.color} dot>{sm.label}</Badge></td>
                      <td className="px-5 py-3"><Badge color={cm.color}>{cm.label}</Badge></td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => showQR(a)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="QR Code"><QrCode size={15} /></motion.button>
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => openEdit(a)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Edit"><Pencil size={15} /></motion.button>
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setDeleteAsset(a)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={15} /></motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </motion.tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="lg"
        title={editAsset ? 'Edit Asset' : 'Add New Asset'}
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving ? <Spinner size="sm" /> : 'Save'}</Button></>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Forklift A1" />
          <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="AST-001" />
          <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Warehouse B" />
          <Input label="Serial Number" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} />
          <Input label="Value ($)" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          <Input label="Purchase Date" type="date" value={form.purchase_date || ''} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} />
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {ASSET_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Select label="Condition" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
            {ASSET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
          <div className="sm:col-span-2">
            <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          </div>
        </div>
      </Modal>

      <Modal open={!!qrAsset} onClose={() => { setQrAsset(null); setQrUrl(''); }} title="Asset QR Code" size="sm"
        footer={<Button variant="outline" onClick={downloadQR}><Download size={16} /> Download</Button>}>
        <div className="flex flex-col items-center gap-4 py-2">
          {qrUrl ? <img src={qrUrl} alt="QR Code" className="rounded-xl border border-slate-100" /> : <Spinner />}
          {qrAsset && (
            <div className="text-center">
              <p className="text-base font-bold text-slate-900">{qrAsset.name}</p>
              <p className="font-mono text-sm text-slate-500">{qrAsset.code}</p>
              <p className="mt-1 text-xs text-slate-400">Scan to view asset details</p>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteAsset} title="Delete Asset" message={`Are you sure you want to delete "${deleteAsset?.name}"? This action cannot be undone.`}
        confirmLabel="Delete" onConfirm={confirmDelete} onCancel={() => setDeleteAsset(null)} />
    </div>
  );
}
