"use client"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Save, Palette, Cpu, Sparkles } from "lucide-react"

export interface UserSettings {
  provider: "auto" | "gemini" | "groq"
  systemPrompt: string
  theme: "dark" | "light" // Placeholder for future
}

const DEFAULT_SETTINGS: UserSettings = {
  provider: "auto",
  systemPrompt: "",
  theme: "dark"
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSave: (s: UserSettings) => void
}

export default function SettingsModal({ isOpen, onClose, onSave }: Props) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS)

  // Load on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("askdoc_settings")
      if (saved) {
        try { setSettings(JSON.parse(saved)) } catch {}
      }
    }
  }, [isOpen])

  const handleSave = () => {
    localStorage.setItem("askdoc_settings", JSON.stringify(settings))
    onSave(settings)
    onClose()
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-lg glass-strong border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="h-14 border-b border-[var(--border)] px-5 flex items-center justify-between bg-white/5">
            <h2 className="font-outfit font-semibold text-lg flex items-center gap-2">
              <SettingsIcon />
              Preferences
            </h2>
            <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/10 transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto modern-scrollbar space-y-6">
            
            {/* AI Provider */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-200">
                <Cpu size={16} className="text-blue-400" />
                AI Model Provider
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Choose which underlying AI model analyzes your documents. Auto uses Gemini 1.5 Flash and falls back to Groq LLaMA 3.
              </p>
              
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "auto", label: "Auto (Fastest)" },
                  { id: "gemini", label: "Gemini 1.5" },
                  { id: "groq", label: "Groq LLaMA 3" }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setSettings({ ...settings, provider: opt.id as any })}
                    className={`px-3 py-2 text-xs rounded-lg border transition-all ${
                      settings.provider === opt.id 
                        ? "bg-blue-500/10 border-blue-500/50 text-blue-400 font-medium" 
                        : "border-[var(--border)] text-[var(--muted)] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Custom Prompt */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-200">
                <Sparkles size={16} className="text-purple-400" />
                Custom Instructions
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Add custom behavior rules for the AI. For example: "Always answer in Markdown bullet points" or "Explain concepts like I am 5 years old."
              </p>
              <textarea
                value={settings.systemPrompt}
                onChange={e => setSettings({ ...settings, systemPrompt: e.target.value })}
                placeholder="Optional custom instructions..."
                className="w-full h-24 bg-black/20 border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-purple-500/50 resize-none transition-colors"
              />
            </section>

          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[var(--border)] bg-black/20 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[var(--muted)] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 border border-blue-400/50 shadow-[0_0_15px_rgba(59,130,246,0.2)] transition-all flex items-center gap-2"
            >
              <Save size={16} />
              Save Changes
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

function SettingsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  )
}
