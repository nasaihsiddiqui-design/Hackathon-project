import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Package,
  MapPin,
  Tag,
  Download,
  AlertTriangle,
  Wrench,
  Activity,
  Plus,
  Calendar,
  DollarSign,
  User,
  Clock,
  ImageIcon,
  Trash2,
  ExternalLink,
  Sparkles,
  FileText,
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
  ISSUE_STATUSES,
  ISSUE_SEVERITIES,
  MAINTENANCE_TYPES,
  getAssetStatusMeta,
  getIssueStatusMeta,
  getIssueSeverityMeta,
  getMaintenanceTypeMeta,
  formatDate,
  formatDateTime,
  formatCurrency,
  timeAgo,
  cn,
} from '../lib/constants';
import { logActivity, uploadEvidence, deleteEvidence } from '../lib/api';
import { generateQRCodeDataURL, getPublicAssetUrl } from '../lib/qr';
import type { Asset, Issue, MaintenanceRecord, ActivityLog, Evidence, IssueStatus, IssueSeverity, MaintenanceType, AssetStatus } from '../lib/types';

interface AssetDetailProps {
  assetId: string;
  onBack: () => void;
}

type Tab = 'overview' | 'issues' | 'maintenance' | 'timeline';

export function AssetDetail({ assetId, onBack }: AssetDetailProps) {
  const [asset, setAsset] = useState<Asset | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Modals
  const [issueModal, setIssueModal] = useState(false);
  const [maintModal, setMaintModal] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'issue' | 'maintenance'; id: string; name: string } | null>(null);

  // Issue form
  const [issueForm, setIssueForm] = useState({ title: '', description: '', severity: 'medium' as IssueSeverity });
  const [issueSaving, setIssueSaving] = useState(false);

  // Maintenance form
  const [maintForm, setMaintForm] = useState({
    title: '',
    description: '',
    type: 'corrective' as MaintenanceType,
    technician: '',
    cost: '',
    performed_at: new Date().toISOString().slice(0, 16),
    next_due_date: '',
  });
  const [maintSaving, setMaintSaving] = useState(false);

  // Status form
  const [newStatus, setNewStatus] = useState<AssetStatus>('operational');

  // Evidence upload
  const [uploading, setUploading] = useState(false);

  // Issue detail modal
  const [issueDetail, setIssueDetail] = useState<Issue | null>(null);
  const [issueNotes, setIssueNotes] = useState<{ id: string; note: string; author_name: string; is_technician_note: boolean; created_at: string }[]>([]);
  const [issueEvidence, setIssueEvidence] = useState<Evidence[]>([]);
  const [newNote, setNewNote] = useState('');
  const [noteIsTech, setNoteIsTech] = useState(true);
  const [issueStatusUpdate, setIssueStatusUpdate] = useState<IssueStatus>('open');
  const [noteSaving, setNoteSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    loadAll();
  }, [assetId]);

  useEffect(() => {
    if (asset) {
      const url = getPublicAssetUrl(asset.code);
      generateQRCodeDataURL(url, 256).then(setQrDataUrl);
    }
  }, [asset]);

  const loadAll = async () => {
    setLoading(true);
    const [assetRes, issuesRes, maintRes, activityRes] = await Promise.all([
      supabase.from('assets').select('*').eq('id', assetId).maybeSingle(),
      supabase.from('issues').select('*').eq('asset_id', assetId).order('created_at', { ascending: false }),
      supabase.from('maintenance_records').select('*').eq('asset_id', assetId).order('performed_at', { ascending: false }),
      supabase.from('activity_log').select('*').eq('asset_id', assetId).order('created_at', { ascending: false }),
    ]);

    setAsset(assetRes.data as Asset);
    setIssues((issuesRes.data || []) as Issue[]);
    setMaintenance((maintRes.data || []) as MaintenanceRecord[]);
    setActivity((activityRes.data || []) as ActivityLog[]);
    if (assetRes.data) setNewStatus((assetRes.data as Asset).status);
    setLoading(false);
  };

  const handleCreateIssue = async () => {
    if (!issueForm.title.trim() || !asset) return;
    setIssueSaving(true);
    const { data, error } = await supabase
      .from('issues')
      .insert({
        asset_id: asset.id,
        title: issueForm.title,
        description: issueForm.description,
        severity: issueForm.severity,
        reported_by_name: 'Owner',
      })
      .select()
      .single();
    if (!error && data) {
      await logActivity(asset.id, 'issue_reported', `New issue reported: "${issueForm.title}"`);
      setIssueForm({ title: '', description: '', severity: 'medium' });
      setIssueModal(false);
      loadAll();
    }
    setIssueSaving(false);
  };

  const handleCreateMaintenance = async () => {
    if (!maintForm.title.trim() || !asset) return;
    setMaintSaving(true);
    const { error } = await supabase.from('maintenance_records').insert({
      asset_id: asset.id,
      title: maintForm.title,
      description: maintForm.description,
      type: maintForm.type,
      technician: maintForm.technician,
      cost: parseFloat(maintForm.cost) || 0,
      performed_at: maintForm.performed_at,
      next_due_date: maintForm.next_due_date || null,
    });
    if (!error) {
      await logActivity(asset.id, 'maintenance_added', `Maintenance recorded: "${maintForm.title}"`);
      setMaintForm({
        title: '',
        description: '',
        type: 'corrective',
        technician: '',
        cost: '',
        performed_at: new Date().toISOString().slice(0, 16),
        next_due_date: '',
      });
      setMaintModal(false);
      loadAll();
    }
    setMaintSaving(false);
  };

  const handleStatusChange = async () => {
    if (!asset || newStatus === asset.status) return;
    const oldStatus = getAssetStatusMeta(asset.status).label;
    const newStatusLabel = getAssetStatusMeta(newStatus).label;
    await supabase.from('assets').update({ status: newStatus }).eq('id', asset.id);
    await logActivity(asset.id, 'status_changed', `Status changed from ${oldStatus} to ${newStatusLabel}`);
    setStatusModal(false);
    loadAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'issue') {
      await supabase.from('issues').delete().eq('id', deleteTarget.id);
    } else {
      await supabase.from('maintenance_records').delete().eq('id', deleteTarget.id);
    }
    setDeleteTarget(null);
    loadAll();
  };

  const openIssueDetail = async (issue: Issue) => {
    setIssueDetail(issue);
    setIssueStatusUpdate(issue.status);
    const [notesRes, evidenceRes] = await Promise.all([
      supabase.from('issue_notes').select('*').eq('issue_id', issue.id).order('created_at', { ascending: true }),
      supabase.from('evidence').select('*').eq('issue_id', issue.id).order('created_at', { ascending: false }),
    ]);
    setIssueNotes(notesRes.data || []);
    setIssueEvidence(evidenceRes.data || []);
  };

  const handleAddNote = async () => {
    if (!newNote.trim() || !issueDetail) return;
    setNoteSaving(true);
    const { data } = await supabase.from('issue_notes').insert({
      issue_id: issueDetail.id,
      note: newNote,
      is_technician_note: noteIsTech,
      author_name: 'Owner',
    }).select().single();
    if (data) {
      setIssueNotes([...issueNotes, data]);
      await logActivity(assetId, 'note_added', `Note added to issue "${issueDetail.title}"`);
      setNewNote('');
    }
    setNoteSaving(false);
  };

  const handleIssueStatusChange = async () => {
    if (!issueDetail || issueStatusUpdate === issueDetail.status) return;
    const oldStatus = getIssueStatusMeta(issueDetail.status).label;
    const newStatusLabel = getIssueStatusMeta(issueStatusUpdate).label;
    await supabase.from('issues').update({ status: issueStatusUpdate }).eq('id', issueDetail.id);
    await logActivity(assetId, 'issue_updated', `Issue "${issueDetail.title}" status: ${oldStatus} → ${newStatusLabel}`);
    setIssueDetail({ ...issueDetail, status: issueStatusUpdate });
    loadAll();
  };

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>, issueId: string | null) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        await uploadEvidence(file, issueId, null, 'Owner');
      }
      if (issueDetail && issueId) {
        const { data } = await supabase.from('evidence').select('*').eq('issue_id', issueId).order('created_at', { ascending: false });
        setIssueEvidence(data || []);
      }
      await logActivity(assetId, 'evidence_uploaded', 'Evidence uploaded');
      loadAll();
    } catch (err) {
      console.error('Upload error:', err);
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDeleteEvidence = async (ev: Evidence) => {
    await deleteEvidence(ev.id, ev.storage_path);
    if (issueDetail) {
      setIssueEvidence(issueEvidence.filter((e) => e.id !== ev.id));
    }
    loadAll();
  };

  const handleAIClassify = async () => {
    if (!issueDetail) return;
    setAiLoading(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/classify-issue`;
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          title: issueDetail.title,
          description: issueDetail.description,
        }),
      });
      if (!res.ok) throw new Error('AI classification failed');
      const result = await res.json();
      await supabase.from('issues').update({
        priority: result.category || '',
        ai_summary: result.summary || '',
      }).eq('id', issueDetail.id);
      setIssueDetail({ ...issueDetail, priority: result.category || '', ai_summary: result.summary || '' });
      loadAll();
    } catch (err) {
      console.error('AI error:', err);
    }
    setAiLoading(false);
  };

  const downloadQR = () => {
    if (!qrDataUrl || !asset) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${asset.code}-qr.png`;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="py-20">
        <EmptyState icon={<Package size={28} />} title="Asset not found" />
      </div>
    );
  }

  const statusMeta = getAssetStatusMeta(asset.status);
  const tabs: { id: Tab; label: string; icon: typeof Activity; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Package },
    { id: 'issues', label: 'Issues', icon: AlertTriangle, count: issues.length },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench, count: maintenance.length },
    { id: 'timeline', label: 'Timeline', icon: Activity, count: activity.length },
  ];

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft size={16} /> Back to Assets
      </button>

      {/* Asset header */}
      <div className="flex flex-col lg:flex-row gap-6">
        <Card className="p-6 flex-1">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shrink-0">
              <Package size={28} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900">{asset.name}</h1>
                <Badge color={statusMeta.color} dot>{statusMeta.label}</Badge>
              </div>
              <p className="text-sm font-mono text-slate-400 mt-1">{asset.code}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                {asset.category && (
                  <span className="flex items-center gap-1.5"><Tag size={14} /> {asset.category}</span>
                )}
                {asset.location && (
                  <span className="flex items-center gap-1.5"><MapPin size={14} /> {asset.location}</span>
                )}
                {asset.serial_number && (
                  <span className="flex items-center gap-1.5"><FileText size={14} /> {asset.serial_number}</span>
                )}
                {asset.value > 0 && (
                  <span className="flex items-center gap-1.5"><DollarSign size={14} /> {formatCurrency(asset.value)}</span>
                )}
                {asset.purchase_date && (
                  <span className="flex items-center gap-1.5"><Calendar size={14} /> {formatDate(asset.purchase_date)}</span>
                )}
              </div>
              {asset.description && (
                <p className="mt-3 text-sm text-slate-500">{asset.description}</p>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 pt-4 border-t border-slate-100">
            <Button size="sm" onClick={() => setStatusModal(true)}>
              <Activity size={14} /> Change Status
            </Button>
            <Button size="sm" variant="outline" onClick={() => setIssueModal(true)}>
              <AlertTriangle size={14} /> Report Issue
            </Button>
            <Button size="sm" variant="outline" onClick={() => setMaintModal(true)}>
              <Wrench size={14} /> Add Maintenance
            </Button>
            <a href={getPublicAssetUrl(asset.code)} target="_blank" rel="noopener noreferrer">
              <Button size="sm" variant="ghost">
                <ExternalLink size={14} /> Public Page
              </Button>
            </a>
          </div>
        </Card>

        {/* QR code */}
        <Card className="p-6 lg:w-64 flex flex-col items-center justify-center">
          <div className="text-center mb-3">
            <p className="text-sm font-medium text-slate-700">QR Code</p>
            <p className="text-xs text-slate-400">Scan for public page</p>
          </div>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR code" className="rounded-lg border border-slate-200" />
          ) : (
            <div className="h-48 w-48 flex items-center justify-center">
              <Spinner />
            </div>
          )}
          <Button size="sm" variant="outline" className="mt-3" onClick={downloadQR}>
            <Download size={14} /> Download
          </Button>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                tab === t.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              <Icon size={16} />
              {t.label}
              {t.count !== undefined && t.count > 0 && (
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Total Issues</span>
                <span className="font-medium text-slate-900">{issues.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Open Issues</span>
                <span className="font-medium text-rose-600">{issues.filter((i) => i.status === 'open').length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Resolved</span>
                <span className="font-medium text-emerald-600">{issues.filter((i) => i.status === 'resolved').length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Maintenance Records</span>
                <span className="font-medium text-slate-900">{maintenance.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Total Maintenance Cost</span>
                <span className="font-medium text-slate-900">{formatCurrency(maintenance.reduce((sum, m) => sum + (m.cost || 0), 0))}</span>
              </div>
            </div>
          </Card>
          <Card className="p-5 lg:col-span-2">
            <h3 className="font-semibold text-slate-900 mb-3">Recent Activity</h3>
            {activity.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No activity recorded yet.</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {activity.slice(0, 6).map((a) => (
                  <div key={a.id} className="flex items-start gap-3 text-sm">
                    <div className="h-2 w-2 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <p className="text-slate-700">{a.description}</p>
                      <p className="text-xs text-slate-400">{timeAgo(a.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'issues' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setIssueModal(true)}>
              <Plus size={16} /> Report Issue
            </Button>
          </div>
          {issues.length === 0 ? (
            <Card>
              <EmptyState icon={<AlertTriangle size={24} />} title="No issues reported" description="Report an issue to start tracking it." />
            </Card>
          ) : (
            issues.map((issue) => {
              const sMeta = getIssueStatusMeta(issue.status);
              const sevMeta = getIssueSeverityMeta(issue.severity);
              return (
                <Card key={issue.id} className="p-4 hover:shadow-md transition-all cursor-pointer" onClick={() => openIssueDetail(issue)}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-slate-900">{issue.title}</h3>
                        {issue.priority && (
                          <Badge color="violet">
                            <Sparkles size={10} /> {issue.priority}
                          </Badge>
                        )}
                      </div>
                      {issue.description && <p className="text-sm text-slate-500 mt-1 line-clamp-2">{issue.description}</p>}
                      <p className="text-xs text-slate-400 mt-2">
                        {issue.reported_by_name ? `Reported by ${issue.reported_by_name} · ` : ''}{timeAgo(issue.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Badge color={sevMeta.color}>{sevMeta.label}</Badge>
                      <Badge color={sMeta.color} dot>{sMeta.label}</Badge>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setMaintModal(true)}>
              <Plus size={16} /> Add Maintenance
            </Button>
          </div>
          {maintenance.length === 0 ? (
            <Card>
              <EmptyState icon={<Wrench size={24} />} title="No maintenance records" description="Add a maintenance record to track service history." />
            </Card>
          ) : (
            maintenance.map((m) => {
              const tMeta = getMaintenanceTypeMeta(m.type);
              return (
                <Card key={m.id} className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-slate-900">{m.title}</h3>
                        <Badge color={tMeta.color}>{tMeta.label}</Badge>
                      </div>
                      {m.description && <p className="text-sm text-slate-500 mt-1">{m.description}</p>}
                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                        {m.technician && <span className="flex items-center gap-1"><User size={12} /> {m.technician}</span>}
                        <span className="flex items-center gap-1"><Calendar size={12} /> {formatDate(m.performed_at)}</span>
                        {m.cost > 0 && <span className="flex items-center gap-1"><DollarSign size={12} /> {formatCurrency(m.cost)}</span>}
                        {m.next_due_date && <span className="flex items-center gap-1 text-amber-600"><Clock size={12} /> Next: {formatDate(m.next_due_date)}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => setDeleteTarget({ type: 'maintenance', id: m.id, name: m.title })}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'timeline' && (
        <Card className="p-6">
          {activity.length === 0 ? (
            <EmptyState icon={<Activity size={24} />} title="No activity yet" description="All asset activities will be tracked here." />
          ) : (
            <div className="relative space-y-5">
              {activity.map((a, idx) => (
                <div key={a.id} className="flex gap-4">
                  <div className="relative flex flex-col items-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 shrink-0">
                      <Activity size={16} />
                    </div>
                    {idx < activity.length - 1 && <div className="absolute top-9 h-full w-px bg-slate-100" />}
                  </div>
                  <div className="flex-1 pb-2">
                    <p className="text-sm font-medium text-slate-800">{a.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(a.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Issue modal */}
      <Modal
        open={issueModal}
        onClose={() => setIssueModal(false)}
        title="Report New Issue"
        footer={
          <>
            <Button variant="outline" onClick={() => setIssueModal(false)}>Cancel</Button>
            <Button onClick={handleCreateIssue} disabled={issueSaving}>
              {issueSaving ? <Spinner size="sm" /> : 'Report Issue'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Issue Title"
            value={issueForm.title}
            onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
            placeholder="e.g. Engine making unusual noise"
          />
          <Select
            label="Severity"
            value={issueForm.severity}
            onChange={(e) => setIssueForm({ ...issueForm, severity: e.target.value as IssueSeverity })}
          >
            {ISSUE_SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
          <Textarea
            label="Description"
            value={issueForm.description}
            onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
            rows={4}
            placeholder="Describe the issue in detail..."
          />
        </div>
      </Modal>

      {/* Maintenance modal */}
      <Modal
        open={maintModal}
        onClose={() => setMaintModal(false)}
        title="Add Maintenance Record"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setMaintModal(false)}>Cancel</Button>
            <Button onClick={handleCreateMaintenance} disabled={maintSaving}>
              {maintSaving ? <Spinner size="sm" /> : 'Add Record'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Title"
              value={maintForm.title}
              onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })}
              placeholder="e.g. Oil change"
            />
            <Select
              label="Type"
              value={maintForm.type}
              onChange={(e) => setMaintForm({ ...maintForm, type: e.target.value as MaintenanceType })}
            >
              {MAINTENANCE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Technician"
              value={maintForm.technician}
              onChange={(e) => setMaintForm({ ...maintForm, technician: e.target.value })}
              placeholder="e.g. John Smith"
            />
            <Input
              label="Cost (USD)"
              type="number"
              value={maintForm.cost}
              onChange={(e) => setMaintForm({ ...maintForm, cost: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Performed At"
              type="datetime-local"
              value={maintForm.performed_at}
              onChange={(e) => setMaintForm({ ...maintForm, performed_at: e.target.value })}
            />
            <Input
              label="Next Due Date"
              type="date"
              value={maintForm.next_due_date}
              onChange={(e) => setMaintForm({ ...maintForm, next_due_date: e.target.value })}
            />
          </div>
          <Textarea
            label="Description"
            value={maintForm.description}
            onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })}
            rows={3}
          />
        </div>
      </Modal>

      {/* Status change modal */}
      <Modal
        open={statusModal}
        onClose={() => setStatusModal(false)}
        title="Change Asset Status"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setStatusModal(false)}>Cancel</Button>
            <Button onClick={handleStatusChange}>Update Status</Button>
          </>
        }
      >
        <Select
          label="New Status"
          value={newStatus}
          onChange={(e) => setNewStatus(e.target.value as AssetStatus)}
        >
          {ASSET_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
      </Modal>

      {/* Issue detail modal */}
      <Modal
        open={!!issueDetail}
        onClose={() => setIssueDetail(null)}
        title="Issue Details"
        size="xl"
      >
        {issueDetail && (
          <div className="space-y-5">
            {/* Issue info */}
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <h3 className="text-lg font-bold text-slate-900">{issueDetail.title}</h3>
                <Badge color={getIssueSeverityMeta(issueDetail.severity).color}>
                  {getIssueSeverityMeta(issueDetail.severity).label}
                </Badge>
              </div>
              {issueDetail.description && <p className="text-sm text-slate-600">{issueDetail.description}</p>}
              {issueDetail.reported_by_name && (
                <p className="text-xs text-slate-400 mt-2">Reported by {issueDetail.reported_by_name} · {formatDateTime(issueDetail.created_at)}</p>
              )}
            </div>

            {/* AI summary */}
            {(issueDetail.priority || issueDetail.ai_summary) && (
              <div className="rounded-lg bg-violet-50 border border-violet-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={16} className="text-violet-600" />
                  <span className="text-sm font-semibold text-violet-900">AI Analysis</span>
                  {issueDetail.priority && <Badge color="violet">{issueDetail.priority}</Badge>}
                </div>
                {issueDetail.ai_summary && <p className="text-sm text-violet-800">{issueDetail.ai_summary}</p>}
              </div>
            )}

            {/* Status + AI button */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Status:</span>
                <Select
                  value={issueStatusUpdate}
                  onChange={(e) => setIssueStatusUpdate(e.target.value as IssueStatus)}
                  className="min-w-[140px] py-1.5"
                >
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </Select>
              </div>
              <Button size="sm" variant="outline" onClick={handleIssueStatusChange}>
                Update Status
              </Button>
              <Button size="sm" variant="secondary" onClick={handleAIClassify} disabled={aiLoading}>
                {aiLoading ? <Spinner size="sm" /> : <><Sparkles size={14} /> AI Classify</>}
              </Button>
            </div>

            {/* Evidence */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-slate-900 text-sm">Evidence</h4>
                <label className="cursor-pointer">
                  <input type="file" multiple accept="image/*,.pdf" className="hidden" onChange={(e) => handleEvidenceUpload(e, issueDetail.id)} />
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                    {uploading ? <Spinner size="sm" /> : <ImageIcon size={14} />} Upload
                  </span>
                </label>
              </div>
              {issueEvidence.length === 0 ? (
                <p className="text-sm text-slate-400 py-2">No evidence uploaded.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {issueEvidence.map((ev) => (
                    <div key={ev.id} className="relative group rounded-lg border border-slate-200 overflow-hidden">
                      {ev.file_type.startsWith('image/') ? (
                        <img src={ev.public_url} alt={ev.file_name} className="h-24 w-full object-cover" />
                      ) : (
                        <div className="h-24 w-full flex items-center justify-center bg-slate-50 text-slate-400">
                          <FileText size={24} />
                        </div>
                      )}
                      <div className="p-2">
                        <p className="text-xs font-medium text-slate-700 truncate">{ev.file_name}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteEvidence(ev)}
                        className="absolute top-1 right-1 rounded-lg bg-white/90 p-1 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <h4 className="font-semibold text-slate-900 text-sm mb-3">Technician / Work Notes</h4>
              {issueNotes.length === 0 && <p className="text-sm text-slate-400 py-2">No notes yet.</p>}
              <div className="space-y-2 mb-4">
                {issueNotes.map((n) => (
                  <div key={n.id} className={cn('rounded-lg border p-3', n.is_technician_note ? 'border-blue-200 bg-blue-50/50' : 'border-slate-200 bg-slate-50')}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-slate-600">{n.author_name || 'Anonymous'}</span>
                      {n.is_technician_note && <Badge color="blue">Technician</Badge>}
                    </div>
                    <p className="text-sm text-slate-700">{n.note}</p>
                    <p className="text-xs text-slate-400 mt-1">{timeAgo(n.created_at)}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a note..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAddNote()}
                />
                <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap px-2">
                  <input type="checkbox" checked={noteIsTech} onChange={(e) => setNoteIsTech(e.target.checked)} />
                  Tech
                </label>
                <Button size="sm" onClick={handleAddNote} disabled={noteSaving || !newNote.trim()}>
                  {noteSaving ? <Spinner size="sm" /> : 'Add'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.type === 'issue' ? 'Issue' : 'Maintenance Record'}`}
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
