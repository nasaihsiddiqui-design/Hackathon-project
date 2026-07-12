import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wrench, Mail, Lock, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase.js';

export function LoginPage({ onAuthed }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading(true); setError(null);
    if (mode === 'signup') {
      const { error: suErr } = await supabase.auth.signUp({ email, password });
      if (suErr) { setError(suErr.message); setLoading(false); return; }
    }
    const { error: siErr } = await supabase.auth.signInWithPassword({ email, password });
    if (siErr) { setError(siErr.message); setLoading(false); return; }
    setLoading(false); onAuthed();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-teal-50/30 to-slate-100 p-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div animate={{ x: [0, 100, 0], y: [0, -50, 0] }} transition={{ duration: 20, repeat: Infinity }}
          className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-teal-200/30 blur-3xl" />
        <motion.div animate={{ x: [0, -80, 0], y: [0, 60, 0] }} transition={{ duration: 25, repeat: Infinity }}
          className="absolute -right-40 bottom-10 h-96 w-96 rounded-full bg-sky-200/30 blur-3xl" />
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-md">
        <div className="rounded-3xl border border-slate-200 bg-white/80 p-8 shadow-xl backdrop-blur-xl">
          <div className="mb-8 flex flex-col items-center">
            <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.2 }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-lg"><Wrench size={26} /></motion.div>
            <h1 className="mt-4 text-2xl font-black text-slate-900">AssetCare</h1>
            <p className="mt-1 text-sm text-slate-500">Maintenance Management Platform</p>
          </div>
          <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
            {['signin', 'signup'].map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(null); }} className="relative flex-1 rounded-lg py-2 text-sm font-semibold">
                {mode === m && <motion.div layoutId="loginTab" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', damping: 25, stiffness: 300 }} />}
                <span className={`relative z-10 ${mode === m ? 'text-teal-700' : 'text-slate-500'}`}>{m === 'signin' ? 'Sign In' : 'Sign Up'}</span>
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence>{error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">{error}</motion.div>
            )}</AnimatePresence>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none" required />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none" required />
              </div>
            </div>
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white shadow-md hover:bg-teal-700 disabled:opacity-50">
              {loading ? <><Loader2 size={16} className="animate-spin" />{mode === 'signin' ? 'Signing in...' : 'Creating account...'}</> : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </motion.button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-400">
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); }} className="font-semibold text-teal-600 hover:text-teal-700">
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
