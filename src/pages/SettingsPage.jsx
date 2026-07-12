import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Palette, Bell, Shield, Database, Trash2, Sun, Moon, Check,
  Download, Loader2, AlertTriangle, Monitor,
} from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { ConfirmDialog } from '../components/ui/EmptyState.jsx';
import { cn } from '../lib/constants.js';
import { supabase } from '../lib/supabase.js';

const SETTINGS_KEY = 'assetcare_settings';
const ACCENT_COLORS = [
  { name: 'Teal', value: 'teal', hex: '#0d9488' },
  { name: 'Sky', value: 'sky', hex: '#0284c7' },
  { name: 'Emerald', value: 'emerald', hex: '#059669' },
  { name: 'Amber', value: 'amber', hex: '#d97706' },
  { name: 'Rose', value: 'rose', hex: '#e11d48' },
  { name: 'Violet', value: 'violet', hex: '#7c3aed' },
];

function AnimatedToggle({ checked, onChange }) {
  return (
    <button onClick={() => onChange(!checked)} className="relative h-6 w-11 rounded-full transition-colors"
      style={{ backgroundColor: checked ? '#0d9488' : '#cbd5e1' }}>
      <motion.div layout transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
        style={{ left: checked ? 'calc(100% - 1.375rem)' : '0.125rem' }} />
    </button>
  );
}

function SectionCard({ icon: Icon, title, description, children, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600"><Icon size={18} /></div>
        <div><h3 className="font-bold text-slate-900">{title}</h3><p className="text-xs text-slate-400">{description}</p></div>
      </div>
      <div className="p-6">{children}</div>
    </motion.div>
  );
}

function SaveButton({ onSave }) {
  const [state, setState] = useState('idle');
  const handleSave = async () => {
    setState('saving'); await onSave(); setState('saved'); setTimeout(() => setState('idle'), 2000);
  };
  return (
    <Button onClick={handleSave} disabled={state === 'saving'}>
      <AnimatePresence mode="wait">
        {state === 'idle' && <motion.span key="idle">Save Changes</motion.span>}
        {state === 'saving' && <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Saving...</motion.span>}
        {state === 'saved' && <motion.span key="saved" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-2"><Check size={14} /> Saved!</motion.span>}
      </AnimatePresence>
    </Button>
  );
}

export function SettingsPage({ user }) {
  const [settings, setSettings] = useState({
    name: '', email: '', theme: 'light', accent: 'teal', density: 'comfortable',
    emailNotifs: true, pushNotifs: true, issueAssignments: true, maintenanceReminders: true, weeklySummary: false,
    twoFactor: false, sessionTimeout: '30', autoBackup: true,
  });
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [exportDone, setExportDone] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) setSettings(JSON.parse(stored));
      else setSettings((s) => ({ ...s, name: user?.email?.split('@')[0] || 'User', email: user?.email || '' }));
    } catch {}
  }, [user]);

  const update = (key, val) => {
    const next = { ...settings, [key]: val };
    setSettings(next); localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  };

  const handlePasswordChange = async () => {
    setPasswordError(null);
    if (!passwordForm.current || !passwordForm.new) { setPasswordError('All fields are required.'); return; }
    if (passwordForm.new !== passwordForm.confirm) { setPasswordError('New passwords do not match.'); return; }
    if (passwordForm.new.length < 6) { setPasswordError('Password must be at least 6 characters.'); return; }
    const { error } = await supabase.auth.updateUser({ password: passwordForm.new });
    if (error) { setPasswordError(error.message); return; }
    setPasswordSaved(true); setPasswordForm({ current: '', new: '', confirm: '' });
    setTimeout(() => setPasswordSaved(false), 2000);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'assetcare-settings.json'; a.click();
    URL.revokeObjectURL(url); setExportDone(true); setTimeout(() => setExportDone(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-bold tracking-widest text-teal-600 uppercase mb-1">Configuration</p>
        <h1 className="text-3xl font-black text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your profile, preferences, and security settings.</p>
      </motion.div>

      {/* Profile */}
      <SectionCard icon={User} title="Profile Settings" description="Update your personal information">
        <div className="flex items-start gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 text-white text-xl font-bold shadow-md shrink-0">
            {settings.name?.slice(0, 2).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 space-y-4">
            <Input label="Full Name" value={settings.name} onChange={(e) => update('name', e.target.value)} />
            <Input label="Email" value={settings.email} disabled hint="Email cannot be changed here" />
            <SaveButton onSave={() => Promise.resolve()} />
          </div>
        </div>
      </SectionCard>

      {/* Appearance */}
      <SectionCard icon={Palette} title="Appearance" description="Customize the look and feel" delay={0.05}>
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div><p className="text-sm font-semibold text-slate-700">Theme</p><p className="text-xs text-slate-400">Switch between light and dark mode</p></div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              {['light', 'dark'].map((t) => (
                <button key={t} onClick={() => update('theme', t)} className="relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold">
                  {settings.theme === t && <motion.div layoutId="themeTab" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', damping: 25, stiffness: 300 }} />}
                  <span className={cn('relative z-10 flex items-center gap-1.5', settings.theme === t ? 'text-teal-700' : 'text-slate-500')}>
                    {t === 'light' ? <Sun size={14} /> : <Moon size={14} />} {t === 'light' ? 'Light' : 'Dark'}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm font-semibold text-slate-700">Accent Color</p><p className="text-xs text-slate-400">Choose your preferred accent</p></div>
            <div className="flex items-center gap-2">
              {ACCENT_COLORS.map((c) => (
                <motion.button key={c.value} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} onClick={() => update('accent', c.value)}
                  className={cn('h-8 w-8 rounded-full border-2 transition-all flex items-center justify-center', settings.accent === c.value ? 'border-slate-900 scale-110' : 'border-transparent')}
                  style={{ backgroundColor: c.hex }}>
                  {settings.accent === c.value && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-white"><Check size={12} /></motion.span>}
                </motion.button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm font-semibold text-slate-700">Density</p><p className="text-xs text-slate-400">Adjust spacing and compactness</p></div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              {['comfortable', 'compact'].map((d) => (
                <button key={d} onClick={() => update('density', d)} className="relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold">
                  {settings.density === d && <motion.div layoutId="densityTab" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', damping: 25, stiffness: 300 }} />}
                  <span className={cn('relative z-10 flex items-center gap-1.5', settings.density === d ? 'text-teal-700' : 'text-slate-500')}>
                    <Monitor size={14} /> {d === 'comfortable' ? 'Comfortable' : 'Compact'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Notifications */}
      <SectionCard icon={Bell} title="Notifications" description="Control what you get notified about" delay={0.1}>
        <div className="space-y-4">
          {[
            { key: 'emailNotifs', label: 'Email Notifications', desc: 'Receive updates via email' },
            { key: 'pushNotifs', label: 'Push Notifications', desc: 'Browser push alerts' },
            { key: 'issueAssignments', label: 'Issue Assignments', desc: 'When an issue is assigned to you' },
            { key: 'maintenanceReminders', label: 'Maintenance Reminders', desc: 'Upcoming and overdue tasks' },
            { key: 'weeklySummary', label: 'Weekly Summary', desc: 'Digest of weekly activity' },
          ].map((item) => (
            <motion.div key={item.key} className="flex items-center justify-between" whileHover={{ x: 2 }}>
              <div><p className="text-sm font-semibold text-slate-700">{item.label}</p><p className="text-xs text-slate-400">{item.desc}</p></div>
              <AnimatedToggle checked={settings[item.key]} onChange={(v) => update(item.key, v)} />
            </motion.div>
          ))}
        </div>
      </SectionCard>

      {/* Security */}
      <SectionCard icon={Shield} title="Security" description="Manage password and authentication" delay={0.15}>
        <div className="space-y-5">
          <div className="space-y-3">
            <Input label="Current Password" type="password" value={passwordForm.current} onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} placeholder="••••••••" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="New Password" type="password" value={passwordForm.new} onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })} placeholder="••••••••" />
              <Input label="Confirm Password" type="password" value={passwordForm.confirm} onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} placeholder="••••••••" />
            </div>
            {passwordError && <p className="text-xs text-rose-500">{passwordError}</p>}
            <AnimatePresence>
              {passwordSaved && (
                <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
                  <Check size={14} /> Password updated successfully!
                </motion.div>
              )}
            </AnimatePresence>
            <Button onClick={handlePasswordChange} size="sm">Update Password</Button>
          </div>
          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-slate-700">Two-Factor Authentication</p><p className="text-xs text-slate-400">Add an extra layer of security</p></div>
              <AnimatedToggle checked={settings.twoFactor} onChange={(v) => update('twoFactor', v)} />
            </div>
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-slate-700">Session Timeout</p><p className="text-xs text-slate-400">Auto-logout after inactivity</p></div>
              <Select value={settings.sessionTimeout} onChange={(e) => update('sessionTimeout', e.target.value)} className="w-32">
                <option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">1 hour</option><option value="240">4 hours</option>
              </Select>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Data & Privacy */}
      <SectionCard icon={Database} title="Data & Privacy" description="Export and manage your data" delay={0.2}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div><p className="text-sm font-semibold text-slate-700">Auto-Backup</p><p className="text-xs text-slate-400">Automatically backup data daily</p></div>
            <AnimatedToggle checked={settings.autoBackup} onChange={(v) => update('autoBackup', v)} />
          </div>
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <AnimatePresence mode="wait">
                {exportDone ? <motion.span key="done" initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-2"><Check size={14} /> Exported!</motion.span>
                  : <motion.span key="idle" className="flex items-center gap-2"><Download size={14} /> Export Data</motion.span>}
              </AnimatePresence>
            </Button>
            <Button variant="outline" size="sm" onClick={() => {
              localStorage.removeItem(SETTINGS_KEY);
              setSettings({ name: user?.email?.split('@')[0] || 'User', email: user?.email || '', theme: 'light', accent: 'teal', density: 'comfortable', emailNotifs: true, pushNotifs: true, issueAssignments: true, maintenanceReminders: true, weeklySummary: false, twoFactor: false, sessionTimeout: '30', autoBackup: true });
            }}>Clear Cache</Button>
          </div>
        </div>
      </SectionCard>

      {/* Danger Zone */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="rounded-2xl border-2 border-rose-200 bg-rose-50/30 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600 shrink-0"><AlertTriangle size={18} /></div>
          <div className="flex-1">
            <h3 className="font-bold text-rose-900">Danger Zone</h3>
            <p className="text-xs text-rose-500 mb-4">Irreversible actions. Proceed with caution.</p>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}><Trash2 size={14} /> Delete Account</Button>
          </div>
        </div>
      </motion.div>

      <ConfirmDialog open={deleteOpen} title="Delete Account" message="This will permanently delete your account and all associated data. This cannot be undone."
        confirmLabel="Delete Forever" onConfirm={() => setDeleteOpen(false)} onCancel={() => setDeleteOpen(false)} />
      <div className="h-8" />
    </div>
  );
}
