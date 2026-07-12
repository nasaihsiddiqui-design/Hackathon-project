import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wrench, Package, MapPin, Tag, Hash, Calendar, DollarSign, AlertTriangle, CheckCircle2, Loader2, ArrowLeft, QrCode } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Textarea, Select } from '../components/ui/Input.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, formatDate, ISSUE_SEVERITIES, getAssetStatusMeta, getAssetConditionMeta, getIssueSeverityMeta, logActivity } from '../lib/constants.js';

function AvatarTile({ name }) {
  const initials = (name || '?').slice(0, 2).toUpperCase();
  const colors = ['from-teal-400 to-teal-600', 'from-sky-400 to-sky-600', 'from-violet-400 to-violet-600', 'from-amber-400 to-amber-600', 'from-rose-400 to-rose-600'];
  const idx = (name || '').charCodeAt(0) % colors.length;
  return <div className={cn('flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white', colors[idx])}>{initials}</div>;
}

export function PublicAssetPage() {
  const [code, setCode] = useState('');
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium', reported_by_name: '', reported_by_email: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/^#\/asset\/(.+)$/);
    if (match) {
      const c = decodeURIComponent(match[1]);
      setCode(c);
      loadAsset(c);
    } else {
      setLoading(false);
    }
  }, []);

  const loadAsset = async (c) => {
    setLoading(true); setNotFound(false);
    const { data } = await supabase.from('assets').select('*').eq('code', c).single();
    if (data) { setAsset(data); } else { setNotFound(true); }
    setLoading(false);
  };

  const submitIssue = async () => {
    if (!form.title.trim() || !asset) return;
    setSaving(true);
    await supabase.from('issues').insert({
      ...form,
      asset_id: asset.id,
      status: 'open',
      priority: 'medium',
    });
    await logActivity(asset.id, 'issue_reported', `Issue reported via QR: ${form.title}`);
    setSaving(false); setSubmitted(true); setShowForm(false);
    setForm({ title: '', description: '', severity: 'medium', reported_by_name: '', reported_by_email: '' });
  };

  const sm = asset ? getAssetStatusMeta(asset.status) : null;
  const cm = asset ? getAssetConditionMeta(asset.condition) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div animate={{ x: [0, 80, 0], y: [0, -40, 0] }} transition={{ duration: 20, repeat: Infinity }}
          className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-teal-200/20 blur-3xl" />
        <motion.div animate={{ x: [0, -60, 0], y: [0, 50, 0] }} transition={{ duration: 25, repeat: Infinity }}
          className="absolute -right-40 bottom-10 h-96 w-96 rounded-full bg-sky-200/20 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-2xl px-4 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-lg">
            <Wrench size={20} />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">AssetCare</h1>
            <p className="text-xs text-slate-500">Public Asset Portal</p>
          </div>
        </motion.div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Spinner size="lg" />
            <p className="mt-4 text-sm text-slate-500">Loading asset information...</p>
          </div>
        ) : notFound ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-xl backdrop-blur-xl">
              <EmptyState icon={<QrCode size={32} />} title="Asset Not Found" description={`No asset found with code "${code}". Please check the QR code and try again.`} />
              <div className="mt-6 flex justify-center">
                <Button variant="outline" onClick={() => window.history.back()}><ArrowLeft size={16} /> Go Back</Button>
              </div>
            </div>
          </motion.div>
        ) : asset ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Asset Card */}
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-xl backdrop-blur-xl">
              <div className="flex items-start gap-4">
                <AvatarTile name={asset.name} />
                <div className="flex-1">
                  <h2 className="text-xl font-black text-slate-900">{asset.name}</h2>
                  <p className="mt-0.5 font-mono text-sm text-slate-500">{asset.code}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge color={sm.color} dot>{sm.label}</Badge>
                    <Badge color={cm.color}>{cm.label}</Badge>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { icon: Tag, label: 'Category', value: asset.category },
                  { icon: MapPin, label: 'Location', value: asset.location },
                  { icon: Hash, label: 'Serial', value: asset.serial_number },
                  { icon: Calendar, label: 'Purchased', value: formatDate(asset.purchase_date) },
                  { icon: DollarSign, label: 'Value', value: asset.value ? `$${parseFloat(asset.value).toLocaleString()}` : '—' },
                  { icon: Package, label: 'Created', value: formatDate(asset.created_at) },
                ].map((r) => {
                  const Icon = r.icon;
                  return (
                    <div key={r.label} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                      <Icon size={14} className="shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">{r.label}</p>
                        <p className="truncate text-sm font-semibold text-slate-800">{r.value || '—'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {asset.description && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Description</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{asset.description}</p>
                </div>
              )}
            </div>

            {/* Report Issue Section */}
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}
                    className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <CheckCircle2 size={28} />
                  </motion.div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">Issue Reported!</h3>
                  <p className="mt-1 text-sm text-slate-600">Thank you for your report. Our team will review it shortly.</p>
                  <Button variant="outline" className="mt-4" onClick={() => setSubmitted(false)}>Report Another Issue</Button>
                </motion.div>
              ) : showForm ? (
                <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-xl backdrop-blur-xl">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <AlertTriangle size={18} className="text-rose-500" /> Report an Issue
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">Help us keep this asset in good condition by reporting any problems.</p>
                  <div className="mt-5 space-y-4">
                    <Input label="Issue Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Brief description of the problem" />
                    <div className="grid grid-cols-2 gap-3">
                      <Input label="Your Name" value={form.reported_by_name} onChange={(e) => setForm({ ...form, reported_by_name: e.target.value })} placeholder="Optional" />
                      <Input label="Your Email" value={form.reported_by_email} onChange={(e) => setForm({ ...form, reported_by_email: e.target.value })} placeholder="Optional" />
                    </div>
                    <Select label="Severity" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                      {ISSUE_SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </Select>
                    <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} placeholder="Provide details about the issue..." />
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={submitIssue} disabled={saving || !form.title.trim()}>
                        {saving ? <><Loader2 size={16} className="animate-spin" /> Submitting...</> : 'Submit Report'}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="rounded-2xl border border-slate-200 bg-white/80 p-6 text-center shadow-xl backdrop-blur-xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                    <AlertTriangle size={22} />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">Found a problem with this asset?</h3>
                  <p className="mt-1 text-sm text-slate-500">Report an issue to help our maintenance team respond quickly.</p>
                  <Button className="mt-4" onClick={() => setShowForm(true)}><AlertTriangle size={16} /> Report an Issue</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <EmptyState icon={<QrCode size={28} />} title="No asset code provided" description="Scan a QR code to view asset information." />
        )}

        <p className="mt-8 text-center text-xs text-slate-400">Powered by AssetCare · Maintenance Management Platform</p>
      </div>
    </div>
  );
}
