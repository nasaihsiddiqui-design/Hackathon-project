import { useEffect, useState } from 'react';
import {
  Wrench,
  Package,
  MapPin,
  Tag,
  AlertTriangle,
  CheckCircle2,
  Send,
  ImageIcon,
  FileText,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Spinner, EmptyState } from '../components/ui/EmptyState';
import {
  ISSUE_SEVERITIES,
  getAssetStatusMeta,
  getIssueStatusMeta,
  getIssueSeverityMeta,
  timeAgo,
} from '../lib/constants';
import type { Asset, Issue, IssueSeverity } from '../lib/types';

interface PublicAssetPageProps {
  code: string;
}

export function PublicAssetPage({ code }: PublicAssetPageProps) {
  const [asset, setAsset] = useState<Asset | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    severity: 'medium' as IssueSeverity,
    name: '',
    email: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAsset();
  }, [code]);

  const loadAsset = async () => {
    setLoading(true);
    const { data: assetData } = await supabase
      .from('assets')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (assetData) {
      setAsset(assetData as Asset);
      const { data: issuesData } = await supabase
        .from('issues')
        .select('*')
        .eq('asset_id', (assetData as Asset).id)
        .order('created_at', { ascending: false });
      setIssues((issuesData || []) as Issue[]);
    }
    setLoading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles([...files, ...Array.from(e.target.files)]);
    }
  };

  const removeFile = (idx: number) => {
    setFiles(files.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!asset || !form.title.trim()) {
      setError('Please provide a title for the issue.');
      return;
    }
    setSaving(true);
    setError(null);

    const { data: issueData, error: issueError } = await supabase.from('issues').insert({
      asset_id: asset.id,
      title: form.title,
      description: form.description,
      severity: form.severity,
      reported_by_name: form.name || 'Anonymous',
      reported_by_email: form.email,
    }).select().single();

    if (issueError) {
      setError(issueError.message);
      setSaving(false);
      return;
    }

    // Upload evidence files
    if (files.length > 0 && issueData) {
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'bin';
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const path = `${issueData.id}/${fileName}`;
        await supabase.storage.from('evidence').upload(path, file, { cacheControl: '3600' });
        const { data: urlData } = supabase.storage.from('evidence').getPublicUrl(path);
        await supabase.from('evidence').insert({
          issue_id: issueData.id,
          storage_path: path,
          public_url: urlData.publicUrl,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          uploaded_by_name: form.name || 'Anonymous',
        });
      }
    }

    // Log activity
    await supabase.from('activity_log').insert({
      asset_id: asset.id,
      type: 'issue_reported',
      description: `Public issue reported: "${form.title}"`,
    });

    setSaving(false);
    setSubmitted(true);
    setReportOpen(false);
    setForm({ title: '', description: '', severity: 'medium', name: '', email: '' });
    setFiles([]);
    loadAsset();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="p-8 max-w-md text-center">
          <EmptyState
            icon={<Package size={28} />}
            title="Asset not found"
            description="The asset code you scanned may be invalid or the asset has been removed."
          />
        </Card>
      </div>
    );
  }

  const statusMeta = getAssetStatusMeta(asset.status);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <Wrench size={18} className="text-white" />
            </div>
            <span className="font-bold text-slate-900">MaintainIQ</span>
          </div>
          <Badge color="slate">Public View</Badge>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {submitted && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 animate-fadeIn">
            <CheckCircle2 size={20} className="text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-emerald-900">Issue reported successfully</p>
              <p className="text-sm text-emerald-700 mt-0.5">The asset owner has been notified. Thank you for your report.</p>
            </div>
            <button onClick={() => setSubmitted(false)} className="ml-auto text-emerald-400 hover:text-emerald-600">
              <X size={18} />
            </button>
          </div>
        )}

        {/* Asset info */}
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shrink-0">
              <Package size={28} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900">{asset.name}</h1>
                <Badge color={statusMeta.color} dot>{statusMeta.label}</Badge>
              </div>
              <p className="text-sm font-mono text-slate-400 mt-1">{asset.code}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                {asset.category && <span className="flex items-center gap-1.5"><Tag size={14} /> {asset.category}</span>}
                {asset.location && <span className="flex items-center gap-1.5"><MapPin size={14} /> {asset.location}</span>}
              </div>
              {asset.description && <p className="mt-3 text-sm text-slate-500">{asset.description}</p>}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100">
            <Button onClick={() => setReportOpen(true)} className="w-full sm:w-auto">
              <AlertTriangle size={18} /> Report an Issue
            </Button>
          </div>
        </Card>

        {/* Public issue tracking */}
        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Issue History</h2>
            <p className="text-sm text-slate-500 mt-0.5">Track the status of reported issues</p>
          </div>
          <div className="p-2">
            {issues.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={24} />}
                title="No issues reported"
                description="This asset has no reported issues."
              />
            ) : (
              <div className="divide-y divide-slate-50">
                {issues.map((issue) => {
                  const sMeta = getIssueStatusMeta(issue.status);
                  const sevMeta = getIssueSeverityMeta(issue.severity);
                  return (
                    <div key={issue.id} className="px-3 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium text-slate-900">{issue.title}</h3>
                          {issue.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{issue.description}</p>}
                          <p className="text-xs text-slate-400 mt-1.5">
                            {issue.reported_by_name ? `By ${issue.reported_by_name} · ` : ''}{timeAgo(issue.created_at)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <Badge color={sMeta.color} dot>{sMeta.label}</Badge>
                          <Badge color={sevMeta.color}>{sevMeta.label}</Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <p className="text-center text-xs text-slate-400">
          Powered by MaintainIQ · Asset Management System
        </p>
      </main>

      {/* Report issue modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setReportOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl animate-slideUp max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Report an Issue</h2>
              <button onClick={() => setReportOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <Input
                label="Issue Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Briefly describe the problem"
              />
              <Select
                label="Severity"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value as IssueSeverity })}
              >
                {ISSUE_SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
              <Textarea
                label="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                placeholder="Describe the issue in detail..."
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Your Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Optional"
                />
                <Input
                  label="Your Email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              {/* File upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Evidence (optional)</label>
                <label className="cursor-pointer block">
                  <div className="rounded-lg border-2 border-dashed border-slate-300 px-4 py-6 text-center hover:border-slate-400 transition-colors">
                    <ImageIcon size={24} className="mx-auto text-slate-400 mb-2" />
                    <p className="text-sm text-slate-500">Click to upload photos or documents</p>
                  </div>
                  <input type="file" multiple accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />
                </label>
                {files.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {files.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                        <FileText size={14} className="text-slate-400" />
                        <span className="text-sm text-slate-600 flex-1 truncate">{file.name}</span>
                        <button onClick={() => removeFile(idx)} className="text-slate-400 hover:text-rose-600">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={saving}>
                {saving ? <Spinner size="sm" /> : <><Send size={16} /> Submit Report</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
