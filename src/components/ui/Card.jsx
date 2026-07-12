import { motion } from 'framer-motion';
import { cn } from '../../lib/constants.js';
export function Card({ children, className, onClick, ...props }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      className={cn('rounded-2xl border border-slate-200 bg-white shadow-sm', className)} onClick={onClick} {...props}>
      {children}
    </motion.div>
  );
}
