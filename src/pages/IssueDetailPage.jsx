import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, AlertTriangle, Activity, FileText, Image as ImageIcon, Plus, ChevronRight, User, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Textarea, Select } from '../components/ui/Input.jsx';
import { Spinner, EmptyState } from '../components/ui/EmptyState.jsx';
import { cn, formatDateTime, timeAgo, ISSUE_STATUSES, ISSUE_SEVERITIES, getIssueStatusMeta, getIssueSeverityMeta, getIssuePriorityMeta, logActivity } from '../lib/constants.js';

export function IssueDetailPage({ issueId, onBack, onOpenAsset }) {
  const [issue, setIssue] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: iss }, { data: act }] = await Promise.all([
      supabase.from('issues').select('*, assets(id, name, code, location)').eq('id', issueId).single(),
      supabase.from('activity_log').select('*').eq('asset_id', issueId).order('created_at', { ascending: false }).limit(20),
    ]);
    setIssue(iss); setStatus(iss?.status || 'open'); setActivity(act || []); setLoading(false);
  }, [issueId]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (newStatus) => {
    if (newStatus === status) return;
    setSavingStatus(true);
    await supabase.from('issues').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', issueId);
    if (issue?.asset_id) await logActivity(issue.asset_id, 'status_changed', `Issue status changed to "${newStatus}"`);
    setSavingStatus(false); load();
  };

  const addNote = async () => {
    if (!note.trim()) return;
    setSavingNote(true);
    if (issue?.asset_id) await logActivity(issue.asset_id, 'note_added', `Issue note: ${note.trim()}`);
    setNote(''); setSavingNote(false); load();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!issue) return <EmptyState icon={<AlertTriangle size={28} />} title="Issue not found" description="This issue may have been deleted." action={<Button onClick={onBack}>Go Back</Button>} />;

  const sm = getIssueStatusMeta(issue.status);
  const sev = getIssueSeverityMeta(issue.severity);
  const pm = getIssuePriorityMeta(issue.priority);

  return (
    <div className="space-y-6">
      <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} whileHover={{ x: -3 }}
        onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Back to Issues
      </motion.button>

      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><AlertTriangle size={22} /></div>
          <div className="flex-1">
            <h1 className="text-xl font-black text-slate-900">{issue.title}</h1>
            <p className="mt-1 text-sm text-slate-500">{issue.description || 'No description provided.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge color={sm.color} dot>{sm.label}</Badge>
              <Badge color={sev.color}>{sev.label} severity</Badge>
              <Badge color={pm.color}>{pm.label} priority</Badge>
              <span className="text-xs text-slate-400">Reported {timeAgo(issue.created_at)}</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500"><Activity size={14} /> Update Status</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ISSUE_STATUSES.map((s) => {
                const active = status === s.value;
                return (
                  <motion.button key={s.value} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={() => updateStatus(s.value)} disabled={savingStatus}
                    className={cn('flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors',
                      active ? 'border-transparent bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50')}>
                    {active && <span className={cn('h-1.5 w-1.5 rounded-full', `bg-${s.color}-500`)} />}
                    {s.label}
                  </motion.button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500"><FileText size={14} /> Notes</h3>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Add a note or update..." />
            <Button size="sm" className="mt-2" onClick={addNote} disabled={savingNote || !note.trim()}>
              {savingNote ? <Spinner size="sm" /> : <><Plus size={14} /> Add Note</>}
            </Button>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500"><ImageIcon size={14} /> Evidence</h3>
            <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-10 text-center">
              <ImageIcon size={28} className="text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-500">No evidence attached</p>
              <p className="text-xs text-slate-400">Upload photos or documents related to this issue</p>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Linked Asset</h3>
            {issue.assets ? (
              <motion.button whileHover={{ x: 4 }} onClick={() => onOpenAsset(issue.assets.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:bg-slate-50">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <FileText size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{issue.assets.name}</p>
                  <p className="font-mono text-xs text-slate-400">{issue.assets.code}</p>
                </div>
                <ChevronRight size={16} className="text-slate-300" />
              </motion.button>
            ) : <p className="text-sm text-slate-400">No asset linked</p>}
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Reporter</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-slate-600"><User size={14} className="text-slate-400" /> {issue.reported_by_name || 'Anonymous'}</div>
              <div className="flex items-center gap-2 text-sm text-slate-600"><Mail size={14} className="text-slate-400" /> {issue.reported_by_email || 'No email'}</div>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Activity Timeline</h3>
            {activity.length === 0 ? (
              <p className="text-sm text-slate-400">No activity yet.</p>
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
                      <p className="text-xs text-slate-400">{formatDateTime(a.created_at)}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
