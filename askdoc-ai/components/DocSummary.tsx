"use client"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, Sparkles, Loader2 } from "lucide-react"
import { useState } from "react"

interface Props {
  summary: string | null
  loading: boolean
}

export default function DocSummary({ summary, loading }: Props) {
  const [open, setOpen] = useState(true)

  if (!loading && !summary) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 mt-4 rounded-xl border border-purple-500/25 bg-gradient-to-br from-purple-900/20 to-cyan-900/10 overflow-hidden"
    >
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <Sparkles size={14} className="text-purple-400 flex-shrink-0" />
        <span className="text-xs font-semibold text-purple-300 flex-1">AI Document Summary</span>
        {loading ? (
          <Loader2 size={13} className="text-[var(--muted)] animate-spin" />
        ) : (
          <motion.div animate={{ rotate: open ? 0 : -90 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={13} className="text-[var(--muted)]" />
          </motion.div>
        )}
      </button>

      {/* Content */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1">
              {loading ? (
                <div className="space-y-2">
                  {[80, 65, 75].map((w, i) => (
                    <div key={i} className="flex gap-2 items-start">
                      <span className="text-purple-400 mt-0.5 flex-shrink-0">•</span>
                      <div
                        className="h-3 bg-[var(--surface3)] rounded animate-pulse"
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {summary!.split("\n").filter(l => l.trim()).map((line, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="text-xs text-[var(--text2)] leading-relaxed"
                    >
                      {line}
                    </motion.p>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
