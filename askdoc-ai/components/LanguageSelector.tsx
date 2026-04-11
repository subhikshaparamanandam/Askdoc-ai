"use client"
import { useState } from "react"
import { Globe } from "lucide-react"

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'hi', name: 'Hindi' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
]

interface Props {
  selected: string
  onChange: (code: string) => void
}

export default function LanguageSelector({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const currentLang = LANGUAGES.find(l => l.code === selected) || LANGUAGES[0]

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
      >
        <Globe size={14} className={selected !== 'en' ? 'text-blue-400' : ''} />
        <span className="hidden sm:inline">{currentLang.name}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-2 w-32 bg-[var(--surface2)] border border-[var(--border)] rounded-xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2">
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => { onChange(lang.code); setOpen(false) }}
                className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                  selected === lang.code 
                    ? 'bg-blue-500/10 text-blue-400 font-medium' 
                    : 'text-[var(--text)] hover:bg-white/5'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
