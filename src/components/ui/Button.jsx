import { motion } from 'framer-motion';
import { cn } from '../../lib/constants.js';
const variants = {
  primary: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm',
  outline: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
};
const sizes = { sm: 'px-3 py-1.5 text-sm gap-1.5', md: 'px-4 py-2.5 text-sm gap-2', lg: 'px-5 py-3 text-base gap-2' };
export function Button({ children, variant = 'primary', size = 'md', className, onClick, disabled, ...props }) {
  return (
    <motion.button whileHover={disabled ? {} : { scale: 1.02 }} whileTap={disabled ? {} : { scale: 0.97 }}
      className={cn('inline-flex items-center justify-center rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed', variants[variant], sizes[size], className)}
      onClick={onClick} disabled={disabled} {...props}>{children}</motion.button>
  );
}
