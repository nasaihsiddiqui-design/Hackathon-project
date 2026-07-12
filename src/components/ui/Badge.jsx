import { cn } from '../../lib/constants.js';
const colors = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200', sky: 'bg-sky-50 text-sky-700 border-sky-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200', rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200', orange: 'bg-orange-50 text-orange-700 border-orange-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200', teal: 'bg-teal-50 text-teal-700 border-teal-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
};
const dots = {
  emerald: 'bg-emerald-500', sky: 'bg-sky-500', amber: 'bg-amber-500', rose: 'bg-rose-500',
  slate: 'bg-slate-400', orange: 'bg-orange-500', violet: 'bg-violet-500', teal: 'bg-teal-500', blue: 'bg-blue-500',
};
export function Badge({ children, color = 'slate', dot = false, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', colors[color] || colors.slate, className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dots[color] || dots.slate)} />}
      {children}
    </span>
  );
}
