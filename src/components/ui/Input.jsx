import { cn } from '../../lib/constants.js';
const base = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none';
export function Input({ label, hint, error, className, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-semibold text-slate-700">{label}</label>}
      <input className={cn(base, error && 'border-rose-300', className)} {...props} />
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}
export function Textarea({ label, className, rows = 3, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-semibold text-slate-700">{label}</label>}
      <textarea rows={rows} className={cn(base, 'resize-none', className)} {...props} />
    </div>
  );
}
export function Select({ label, className, children, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-semibold text-slate-700">{label}</label>}
      <select className={cn(base, 'cursor-pointer', className)} {...props}>{children}</select>
    </div>
  );
}
