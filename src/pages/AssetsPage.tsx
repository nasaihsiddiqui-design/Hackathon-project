import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  QrCode,
  Trash2,
  Pencil,
  Download,
  ChevronRight,
  Package,
  Calendar,
  Wrench,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Spinner, EmptyState, ConfirmDialog } from '../components/ui/EmptyState';
import {
  ASSET_STATUSES,
  ASSET_CONDITIONS,
  getAssetStatusMeta,
  getAssetConditionMeta,
  generateAssetCode,
  formatDate,
  cn,
} from '../lib/constants';
import { logActivity } from '../lib/api';
import { generateQRCodeDataURL, getPublicAssetUrl } from '../lib/qr';
import type { Asset, AssetStatus } from '../lib/types';

interface AssetsPageProps {
  onOpenAsset: (assetId: string) => void;
  externalNewAsset?: { trigger: number } | null;
}

interface AssetWithMeta extends Asset {
  openIssues: number;
  lastService: string | null;
  nextService: string | null;
}

const avatarColors = [
  'bg-teal-100 text-teal-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
];

function getAvatarColor(name: string) {
  const hash = name.charCodeAt(0) + (name.charCodeAt(1) || 0);
  return avatarColors[hash % avatarColors.length];
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function AssetsPage({ onOpenAsset, externalNewAsset }: AssetsPageProps) {
  const [assets, setAssets] = useState<AssetWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);
  const [qrAsset, setQrAsset] = useState<Asset | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'General',
    location: '',
    status: 'operational' as AssetStatus,
    condition: 'good' as string,
    serial_number: '',
    purchase_date: '',
    value: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAssets();
  }, []);

  useEffect(() => {
    if (externalNewAsset) openCreateModal();
  }, [externalNewAsset]);

  const loadAssets = async () => {
    setLoading(true);
    const [assetsRes, issuesRes, maintRes] = await Promise.all([
      supabase.from('assets').select('*').order('created_at', { ascending: false }),
      supabase.from('issues').select('asset_id, status'),
      supabase.from('maintenance_records').select('asset_id, performed_at, next_due_date').order('performed_at', { ascending: false }),
    ]);

    const allAssets = (assetsRes.data || []) as Asset[];
    const allIssues = issuesRes.data || [];
    const allMaint = maintRes.data || [];

    const enriched: AssetWithMeta[] = allAssets.map((a) => {
      const openIssues = allIssues.filter((i) => i.asset_id === a.id && (i.status === 'open' || i.status === 'in_progress')).length;
      const assetMaint = allMaint.filter((m) => m.asset_id === a.id);
      const lastService = assetMaint.length > 0 ? assetMaint[0].performed_at : null;
      const nextService = assetMaint.find((m) => m.next_due_date && new Date(m.next_due_date) > new Date())?.next_due_date ?? null;
      return { ...a, openIssues, lastService, nextService };
    });

    setAssets(enriched);
    setLoading(false);
  };

  const filtered = assets.filter((a) => {
    const matchesSearch =
      !search ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.code.toLowerCase().includes(search.toLowerCase()) ||
      a.location.toLowerCase().includes(search.toLowerCase()) ||
      a.serial_number.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesCondition = conditionFilter === 'all' || a.condition === conditionFilter;
    return matchesSearch && matchesStatus && matchesCondition;
  });

  const openCreateModal = () => {
    setEditingAsset(null);
    setForm({
      code: generateAssetCode(),
      name: '',
      category: 'General',
      location: '',
      status: 'operational',
      condition: 'good',
      serial_number: '',
      purchase_date: '',
      value: '',
      description: '',
    });
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (asset: Asset) => {
    setEditingAsset(asset);
    setForm({
      code: asset.code,
      name: asset.name,
      category: asset.category,
      location: asset.location,
      status: asset.status,
      condition: asset.condition || 'good',
      serial_number: asset.serial_number,
      purchase_date: asset.purchase_date || '',
      value: asset.value?.toString() || '',
      description: asset.description,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      setError('Name and code are required.');
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      category: form.category || 'General',
      location: form.location,
      status: form.status,
      condition: form.condition,
      serial_number: form.serial_number,
      purchase_date: form.purchase_date || null,
      value: parseFloat(form.value) || 0,
      description: form.description,
    };

    if (editingAsset) {
      const { error } = await supabase.from('assets').update(payload).eq('id', editingAsset.id);
      if (error) { setError(error.message); setSaving(false); return; }
      await logActivity(editingAsset.id, 'updated', `Asset "${payload.name}" details updated`);
    } else {
      const { data, error } = await supabase.from('assets').insert(payload).select().single();
      if (error) { setError(error.message); setSaving(false); return; }
      const newAsset = data as Asset;
      await logActivity(newAsset.id, 'created', `Asset "${payload.name}" created with code ${payload.code}`);
    }

    setSaving(false);
    setModalOpen(false);
    loadAssets();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await supabase.from('assets').delete().eq('id', deleteTarget.id);
    setDeleteTarget(null);
    loadAssets();
  };

  const showQR = async (asset: Asset) => {
    setQrAsset(asset);
    const url = getPublicAssetUrl(asset.code);
    const dataUrl = await generateQRCodeDataURL(url, 320);
    setQrDataUrl(dataUrl);
  };

  const downloadQR = () => {
    if (!qrDataUrl || !qrAsset) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${qrAsset.code}-qr.png`;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Asset Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {assets.length} assets registered · {assets.filter(a => a.status === 'operational').length} operational
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus size={18} />
          Add Asset
        </Button>
      </div>

      {/* Filter bar */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input
              placeholder="Search by name, code, location, or serial number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-3">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="min-w-[150px]">
              <option value="all">All Statuses</option>
              {ASSET_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
            <Select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)} className="min-w-[150px]">
              <option value="all">All Conditions</option>
              {ASSET_CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Table */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package size={28} />}
            title={assets.length === 0 ? 'No assets yet' : 'No assets match your filters'}
            description={
              assets.length === 0
                ? 'Create your first asset to start tracking it with QR codes and issues.'
                : 'Try adjusting your search or filters.'
            }
            action={
              assets.length === 0 ? (
                <Button onClick={openCreateModal}>
                  <Plus size={18} />
                  Create Asset
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Asset</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Condition</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden xl:table-cell">Last Service</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden xl:table-cell">Next Service</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Issues</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((asset) => {
                  const statusMeta = getAssetStatusMeta(asset.status);
                  const condMeta = getAssetConditionMeta(asset.condition || 'good');
                  return (
                    <tr
                      key={asset.id}
                      className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                      onClick={() => onOpenAsset(asset.id)}
                    >
                      {/* Asset name + code */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold shrink-0', getAvatarColor(asset.name))}>
                            {getInitials(asset.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
                              {asset.name}
                            </p>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">{asset.code}</p>
                          </div>
                        </div>
                      </td>

                      {/* Condition */}
                      <td className="px-4 py-3.5">
                        <Badge color={condMeta.color} dot>{condMeta.label}</Badge>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <Badge color={statusMeta.color} dot>{statusMeta.label}</Badge>
                      </td>

                      {/* Last Service */}
                      <td className="px-4 py-3.5 hidden xl:table-cell">
                        {asset.lastService ? (
                          <span className="flex items-center gap-1.5 text-sm text-slate-600">
                            <Calendar size={13} className="text-slate-400" />
                            {formatDate(asset.lastService)}
                          </span>
                        ) : (
                          <span className="text-sm text-slate-300">—</span>
                        )}
                      </td>

                      {/* Next Service */}
                      <td className="px-4 py-3.5 hidden xl:table-cell">
                        {asset.nextService ? (
                          <span className="flex items-center gap-1.5 text-sm text-slate-600">
                            <Wrench size={13} className="text-slate-400" />
                            {formatDate(asset.nextService)}
                          </span>
                        ) : (
                          <span className="text-sm text-slate-300">—</span>
                        )}
                      </td>

                      {/* Open Issues */}
                      <td className="px-4 py-3.5">
                        {asset.openIssues > 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                            <AlertTriangle size={12} />
                            {asset.openIssues} open
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">No open issues</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={(e) => { e.stopPropagation(); showQR(asset); }}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 transition-all"
                            title="View QR code"
                          >
                            <QrCode size={14} />
                            <span className="hidden sm:inline">QR</span>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); onOpenAsset(asset.id); }}
                            className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all"
                          >
                            Open
                            <ChevronRight size={14} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); openEditModal(asset); }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteTarget(asset); }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create/Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAsset ? 'Edit Asset' : 'Create New Asset'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Spinner size="sm" /> : editingAsset ? 'Save Changes' : 'Create Asset'}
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
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Asset Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              hint="Unique identifier for this asset"
            />
            <Input
              label="Asset Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Forklift #3"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. Vehicles"
            />
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Warehouse A"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as AssetStatus })}
            >
              {ASSET_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
            <Select
              label="Condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              {ASSET_CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Serial Number"
              value={form.serial_number}
              onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
            />
            <Input
              label="Value (USD)"
              type="number"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              placeholder="0"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Purchase Date"
              type="date"
              value={form.purchase_date}
              onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
            />
          </div>
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            placeholder="Additional details about this asset..."
          />
        </div>
      </Modal>

      {/* QR modal */}
      <Modal
        open={!!qrAsset}
        onClose={() => { setQrAsset(null); setQrDataUrl(''); }}
        title="Asset QR Code"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => { setQrAsset(null); setQrDataUrl(''); }}>Close</Button>
            <Button onClick={downloadQR} disabled={!qrDataUrl}>
              <Download size={16} /> Download PNG
            </Button>
          </>
        }
      >
        {qrAsset && (
          <div className="flex flex-col items-center gap-4">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR code" className="rounded-xl border border-slate-200" />
            ) : (
              <div className="h-80 w-80 flex items-center justify-center">
                <Spinner size="lg" />
              </div>
            )}
            <div className="text-center">
              <p className="font-semibold text-slate-900">{qrAsset.name}</p>
              <p className="text-sm font-mono text-slate-400">{qrAsset.code}</p>
              <p className="text-xs text-slate-500 mt-2">Scan to view public asset page and report issues</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Asset"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This will also delete all related issues, maintenance records, and evidence.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
