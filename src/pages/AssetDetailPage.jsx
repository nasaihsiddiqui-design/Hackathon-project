import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Package, AlertTriangle, Wrench, Activity, MapPin, Calendar, DollarSign, Tag, Hash, FileText, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Textarea } from '../components/ui/Input.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, formatDate, formatDateTime, timeAgo, getAssetStatusMeta, getAssetConditionMeta, getIssueStatusMeta, getIssueSeverityMeta, getScheduledStatusMeta, getScheduledTypeMeta, logActivity } from '../lib/constants.js';

const tabs = [
  { id: 'overview', label: 'Overview', icon: Package },
  { id: 'issues', label: 'Issues', icon: AlertTriangle },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'activity', label: 'Activity', icon: Activity },
];

function AvatarTile({ name }) {
  const initials = (name || '?').slice(0, 2).toUpperCase();
  const colors = ['from-teal-400 to-teal-600', 'from-sky-400 to-sky-600', 'from-violet-400 to-violet-600', 'from-amber-400 to-amber-600', 'from-rose-400 to-rose-600'];
  const idx = (name || '').charCodeAt(0) % colors.length;
  return <div className={cn('flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white', colors[idx])}>{initials}</div>;
}

export function AssetDetailPage({ assetId, onBack }) {
  const [asset, setAsset] = useState(null);
  const [issues, setIssues] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: a }, { data: iss }, { data: maint }, { data: act }] = await Promise.all([
      supabase.from('assets').select('*').eq('id', assetId).single(),
      supabase.from('issues').select('*').eq('asset_id', assetId).order('created_at', { ascending: false }),
      supabase.from('scheduled_maintenance').select('*').eq('asset_id', assetId).order('scheduled_date', { ascending: false }),
      supabase.from('activity_log').select('*').eq('asset_id', assetId).order('created_at', { ascending: false }).limit(20),
    ]);
    setAsset(a); setIssues(iss || []); setMaintenance(maint || []); setActivity(act || []);
    setLoading(false);
  }, [assetId]);

  useEffect(() => { load(); }, [load]);

  const addNote = async () => {
    if (!note.trim()) return;
    setSavingNote(true);
    await logActivity(assetId, 'note_added', note.trim());
    await supabase.from('activity_log').insert({ asset_id: assetId, type: 'note_added', description: note.trim() });
    setNote(''); setSavingNote(false); load();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!asset) return <EmptyState icon={<Package size={28} />} title="Asset not found" description="This asset may have been deleted." action={<Button onClick={onBack}>Go Back</Button>} />;

  const sm = getAssetStatusMeta(asset.status);
  const cm = getAssetConditionMeta(asset.condition);

  const infoRows = [
    { icon: Tag, label: 'Category', value: asset.category },
    { icon: MapPin, label: 'Location', value: asset.location },
    { icon: Hash, label: 'Serial Number', value: asset.serial_number },
    { icon: Calendar, label: 'Purchase Date', value: formatDate(asset.purchase_date) },
    { icon: DollarSign, label: 'Value', value: asset.value ? `$${parseFloat(asset.value).toLocaleString()}` : '—' },
  ];

  return (
    <div className="space-y-6">
      <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} whileHover={{ x: -3 }}
        onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Back to Assets
      </motion.button>

      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <AvatarTile name={asset.name} />
          <div className="flex-1">
            <h1 className="text-2xl font-black text-slate-900">{asset.name}</h1>
            <p className="mt-1 font-mono text-sm text-slate-500">{asset.code}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge color={sm.color} dot>{sm.label}</Badge>
              <Badge color={cm.color}>{cm.label}</Badge>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Created</p>
            <p className="text-sm font-semibold text-slate-600">{formatDate(asset.created_at)}</p>
          </div>
        </div>
      </Card>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="relative flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold">
              {active && <motion.div layoutId="assetTab" className="absolute inset-0 rounded-lg bg-teal-50" transition={{ type: 'spring', damping: 25, stiffness: 300 }} />}
              <span className={cn('relative z-10 flex items-center gap-2', active ? 'text-teal-700' : 'text-slate-500')}>
                <Icon size={16} /> <span className="hidden sm:inline">{t.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Asset Information</h3>
                <div className="space-y-3">
                  {infoRows.map((r) => {
                    const Icon = r.icon;
                    return (
                      <div key={r.label} className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400"><Icon size={14} /></div>
                        <span className="text-sm font-medium text-slate-500">{r.label}</span>
                        <span className="ml-auto text-sm font-semibold text-slate-800">{r.value || '—'}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
              <Card className="p-5">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500"><FileText size={14} /> Description</h3>
                <p className="text-sm leading-relaxed text-slate-600">{asset.description || 'No description provided.'}</p>
              </Card>
            </div>
          )}

          {tab === 'issues' && (
            <Card className="p-5">
              {issues.length === 0 ? (
                <EmptyState icon={<AlertTriangle size={28} />} title="No issues reported" description="This asset has no reported issues." />
              ) : (
                <motion.ul initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.05 } } }} className="space-y-3">
                  {issues.map((i) => {
                    const im = getIssueStatusMeta(i.status);
                    const sev = getIssueSeverityMeta(i.severity);
                    return (
                      <motion.li key={i.id} variants={{ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } }} whileHover={{ x: 4 }}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 p-4">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-500"><AlertTriangle size={16} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900">{i.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{i.description || 'No description'}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge color={im.color} dot>{im.label}</Badge>
                            <Badge color={sev.color}>{sev.label}</Badge>
                            <span className="text-xs text-slate-400">{timeAgo(i.created_at)}</span>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </motion.ul>
              )}
            </Card>
          )}

          {tab === 'maintenance' && (
            <Card className="p-5">
              {maintenance.length === 0 ? (
                <EmptyState icon={<Wrench size={28} />} title="No maintenance scheduled" description="No maintenance tasks for this asset." />
              ) : (
                <motion.ul initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.05 } } }} className="space-y-3">
                  {maintenance.map((m) => {
                    const stm = getScheduledStatusMeta(m.status);
                    const tm = getScheduledTypeMeta(m.type);
                    return (
                      <motion.li key={m.id} variants={{ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } }} whileHover={{ x: 4 }}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 p-4">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-500"><Wrench size={16} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900">{m.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{m.technician ? `Technician: ${m.technician}` : 'Unassigned'} · {formatDate(m.scheduled_date)}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge color={stm.color} dot>{stm.label}</Badge>
                            <Badge color={tm.color}>{tm.label}</Badge>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </motion.ul>
              )}
            </Card>
          )}

          {tab === 'activity' && (
            <Card className="p-5">
              <div className="mb-5">
                <Textarea label="Add a note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Document an observation or update..." />
                <Button size="sm" className="mt-2" onClick={addNote} disabled={savingNote || !note.trim()}>
                  {savingNote ? <Spinner size="sm" /> : <><Plus size={14} /> Add Note</>}
                </Button>
              </div>
              {activity.length === 0 ? (
                <EmptyState icon={<Activity size={28} />} title="No activity recorded" description="Activity for this asset will appear here." />
              ) : (
                <div className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-slate-200">
                  {activity.map((a, idx) => (
                    <motion.div key={a.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                      className="relative flex items-start gap-3">
                      <div className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-teal-500 text-white shadow-sm">
                        <Activity size={13} />
                      </div>
                      <div className="flex-1 pt-0.5">
                        <p className="text-sm font-semibold text-slate-800">{a.description}</p>
                        <p className="text-xs text-slate-400">{formatDateTime(a.created_at)} · {timeAgo(a.created_at)}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
