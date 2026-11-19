import { Moon, Sun } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

export function ThemeToggle({ theme, onToggle, label, className }: {
  theme: 'light' | 'dark'
  onToggle: () => void
  label: string
  className: string
}) {
  return <button type="button" className={className} aria-label={label} onClick={onToggle}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={theme} initial={{ opacity: 0, rotate: -60 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 60 }}>
        {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
      </motion.span>
    </AnimatePresence>
  </button>
}
