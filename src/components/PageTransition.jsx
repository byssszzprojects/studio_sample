import { motion } from 'framer-motion'
import { EASE_ARRAY } from '../lib/motion'

export default function PageTransition({ children }) {
  return (
    <motion.div
      data-route
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: EASE_ARRAY }}
    >
      {children}
    </motion.div>
  )
}
