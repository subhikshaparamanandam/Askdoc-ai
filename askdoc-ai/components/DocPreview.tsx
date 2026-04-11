"use client"
import { FileText, BookOpen, AlignLeft, Cpu, Download } from "lucide-react"
import { motion } from "framer-motion"

interface Props {
  filename: string
  pages: number
  words: number
  onExport?: () => void
}

export default function DocPreview({ filename, pages, words, onExport }: Props) {
  const stats = [
    { icon: BookOpen, label: "Pages", value: pages, color: "text-purple-400" },
    { icon: AlignLeft, label: "Words", value: words.toLocaleString(), color: "text-cyan-400" },
    { icon: Cpu, label: "AI Ready", value: "✓", color: "text-green-400" },
  ]

  return (
    <aside className="w-72 flex-shrink-0 bg-[var(--surface)] border-r border-[var(--border)] flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-[var(--border)]">
        <h2 className="text-xs font-bold text-[var(--muted)] mb-3">Document</h2>
        <div className="flex gap-3 items-start">
          <motion.div
            animate={{ boxShadow: ["0 0 8px rgba(124,111,255,0.2)", "0 0 20px rgba(124,111,255,0.4)", "0 0 8px rgba(124,111,255,0.2)"] }}
            transition={{ repeat: Infinity, duration: 2.5 }}
            className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0"
          >
            <FileText size={18} className="text-purple-400" />
          </motion.div>
          <p className="text-sm text-[var(--text)] font-medium leading-tight break-all">{filename}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="p-4 space-y-2">
        {stats.map(({ icon: Icon, label, value, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-[var(--surface2)] rounded-xl p-3 border border-[var(--border)] flex gap-3 items-center"
          >
            <Icon size={15} className={color} />
            <span className="text-xs text-[var(--muted)]">{label}</span>
            <span className="ml-auto text-sm font-bold text-[var(--text)]">{value}</span>
          </motion.div>
        ))}
      </div>

      {/* Tip */}
      <div className="mx-4 p-3 rounded-xl bg-gradient-to-br from-purple-900/30 to-cyan-900/20 border border-purple-500/20">
        <p className="text-[11px] text-[var(--muted)] leading-relaxed">
          💡 Try:{" "}
          <span className="text-purple-300 italic">"Summarize the main points"</span> or{" "}
          <span className="text-cyan-300 italic">"List key findings"</span>
        </p>
      </div>

      {/* Export button */}
      {onExport && (
        <div className="mt-auto p-4 border-t border-[var(--border)]">
          <motion.button
            onClick={onExport}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[var(--border2)] text-sm text-[var(--muted)] hover:text-[var(--text)] hover:border-purple-500/40 hover:bg-purple-500/5 transition-all"
          >
            <Download size={14} />
            Export conversation
          </motion.button>
        </div>
      )}
    </aside>
  )
}
