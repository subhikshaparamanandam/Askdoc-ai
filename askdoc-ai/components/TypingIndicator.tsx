"use client"
import { motion } from "framer-motion"
import { Bot } from "lucide-react"

export default function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex gap-3"
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 border border-cyan-400/20 flex items-center justify-center flex-shrink-0">
        <Bot size={14} className="text-white" />
      </div>
      <div className="bg-[var(--surface2)] border border-[var(--border)] rounded-2xl px-5 py-3.5 flex items-center gap-1.5">
        {[0, 0.18, 0.36].map((delay, i) => (
          <motion.span
            key={i}
            className="block w-1.5 rounded-full bg-gradient-to-b from-purple-400 to-cyan-400"
            animate={{ scaleY: [0.5, 1.5, 0.5], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, delay, repeat: Infinity, ease: "easeInOut" }}
            style={{ height: 16, originY: 0.5 }}
          />
        ))}
        <span className="text-xs text-[var(--muted)] ml-2">AI is thinking…</span>
      </div>
    </motion.div>
  )
}
