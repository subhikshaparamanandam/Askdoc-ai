"use client"
import { motion } from "framer-motion"
import { Lightbulb, Loader2 } from "lucide-react"

interface Props {
  questions: string[]
  loading: boolean
  onSelect: (q: string) => void
}

export default function SuggestedQuestions({ questions, loading, onSelect }: Props) {
  if (!loading && questions.length === 0) return null

  return (
    <div className="px-5 py-4 border-t border-white/5 bg-white/[0.01]">
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb size={14} className="text-amber-400" />
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Suggested Intelligence Queries
        </span>
        {loading && <Loader2 size={12} className="text-slate-500 animate-spin ml-auto" />}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[70, 55, 80].map((w, i) => (
            <div
              key={i}
              className="h-7 bg-[var(--surface2)] rounded-lg animate-pulse border border-[var(--border)]"
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {questions.map((q, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.02, x: 4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(q)}
              className="group/q text-[11px] font-medium px-4 py-2 rounded-xl border border-white/5 bg-white/[0.02]
                text-slate-400 hover:text-white hover:border-indigo-500/30 hover:bg-indigo-500/10
                transition-all text-left max-w-full truncate shadow-sm flex items-center gap-2"
              title={q}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/20 group-hover/q:bg-indigo-500 group-hover/q:animate-pulse transition-colors" />
              {q}
            </motion.button>
          ))}
        </div>
      )}
    </div>
  )
}
