import { useState } from 'react';
import { QrCode, Eye, History, ArrowRight, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../lib/auth';

const DEMO_ACCOUNTS = [
  {
    role: 'Administrator',
    email: 'admin@maintainiq.demo',
    password: 'admin123',
    roleColor: 'text-sky-700 bg-sky-100 border-sky-200',
    badgeColor: 'bg-sky-100 text-sky-700',
    hint: 'Full access: assets, issues, maintenance, analytics',
  },
  {
    role: 'Technician',
    email: 'technician@maintainiq.demo',
    password: 'tech123',
    roleColor: 'text-amber-700 bg-amber-50 border-amber-200',
    badgeColor: 'bg-amber-100 text-amber-700',
    hint: 'Issue execution, work notes, evidence upload',
  },
];

const FEATURES = [
  {
    icon: QrCode,
    title: 'QR asset access',
    desc: 'Public, mobile-first pages for reporting issues in seconds.',
  },
  {
    icon: Eye,
    title: 'Operational visibility',
    desc: 'Track issue priority, technician load, maintenance schedules, and evidence.',
  },
  {
    icon: History,
    title: 'Maintenance history',
    desc: 'Keep a full timeline of inspections, repairs, and service records.',
  },
];

export function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [filled, setFilled] = useState<number | null>(null);

  const fillDemo = (idx: number) => {
    const acct = DEMO_ACCOUNTS[idx];
    setEmail(acct.email);
    setPassword(acct.password);
    setFilled(idx);
    setError(null);
    setMode('signin');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fn = mode === 'signin' ? signIn : signUp;
    const { error } = await fn(email, password);
    if (error) {
      setError(error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden">
      {/* ─── Left panel ─── */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden bg-[#0a1628]">
        {/* Geometric accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-sky-600/10 rounded-full blur-3xl" />
        <div
          className="absolute inset-y-0 right-0 w-40 bg-gradient-to-l from-[#0f2a44]/60 to-transparent"
          style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%, 30% 0)' }}
        />

        <div className="relative z-10 flex flex-col h-full px-14 py-12">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-16">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-white font-bold text-lg tracking-tighter shadow-lg">
              MQ
            </div>
            <div>
              <span className="text-white font-bold text-lg tracking-tight">MaintainIQ</span>
              <p className="text-teal-400/70 text-xs font-medium tracking-wider">Scan. Report. Maintain.</p>
            </div>
          </div>

          {/* Hero text */}
          <div className="mb-12">
            <h1 className="text-5xl font-black leading-none text-white mb-4">
              Scan.<br />
              Report.<br />
              <span className="text-teal-400">Maintain.</span>
            </h1>
            <p className="text-slate-400 text-base max-w-sm leading-relaxed mt-6">
              Every physical asset deserves a complete digital maintenance history.
              MaintainIQ helps teams move from QR access to issue reporting,
              technician execution, and immutable service records in one workflow.
            </p>
          </div>

          {/* Feature cards */}
          <div className="space-y-4 mt-auto">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl bg-white/5 border border-white/10 px-5 py-4 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400 shrink-0">
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Right panel ─── */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 p-6 lg:p-10">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 justify-center mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-white font-bold text-lg">
              MQ
            </div>
            <span className="font-bold text-xl text-slate-900">MaintainIQ</span>
          </div>

          <p className="text-xs font-bold tracking-widest text-teal-600 uppercase mb-2">
            SMIT Technology Campus
          </p>
          <h2 className="text-3xl font-black text-slate-900 mb-1">
            {mode === 'signin' ? 'Sign in to your workspace' : 'Create your account'}
          </h2>
          <p className="text-sm text-slate-500 mb-8">
            {mode === 'signin'
              ? 'Use the demo accounts below to experience the admin and technician flows.'
              : 'Get started with MaintainIQ asset management.'}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email <span className="text-slate-400">↗</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@maintainiq.demo"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-300 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-300 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition-all"
              />
            </div>

            {mode === 'signin' && (
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input type="checkbox" className="rounded border-slate-300 accent-teal-600" />
                Remember me on this device
              </label>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 animate-fadeIn">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0d5c73] hover:bg-[#0a4d62] active:bg-[#08404f] text-white font-semibold py-3.5 transition-all shadow-lg shadow-teal-900/20 disabled:opacity-60"
            >
              {loading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  {mode === 'signin' ? 'Login to MaintainIQ' : 'Create Account'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mb-8">
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); }}
              className="font-semibold text-teal-600 hover:underline"
            >
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>

          {/* Demo accounts */}
          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acct, idx) => (
              <div
                key={acct.role}
                className={`rounded-xl border px-4 py-4 transition-all ${acct.roleColor} ${filled === idx ? 'ring-2 ring-teal-400' : ''}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${acct.badgeColor}`}>
                    {acct.role}
                  </span>
                  {filled === idx && (
                    <span className="inline-flex items-center gap-1 text-xs text-teal-600 font-medium">
                      <Check size={12} /> Filled
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-800">{acct.email}</p>
                <p className="text-sm text-slate-500 mb-3">{acct.password}</p>
                <p className="text-xs text-slate-500 mb-3">{acct.hint}</p>
                <button
                  onClick={() => fillDemo(idx)}
                  className="text-sm font-semibold text-teal-700 hover:text-teal-900 hover:underline transition-colors"
                >
                  Use {acct.role.toLowerCase()} account →
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
