"use client"
import { motion, AnimatePresence } from "framer-motion"
import ReactMarkdown from "react-markdown"
import { Message } from "@/lib/types"
import { Copy, Check, Bot, User, Globe, Volume2, Square, Terminal, BrainCircuit, Activity } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import mermaid from "mermaid"

mermaid.initialize({
  startOnLoad: true,
  theme: "dark",
  securityLevel: "loose",
  themeVariables: {
    primaryColor: "#8b5cf6",
    primaryTextColor: "#fff",
    lineColor: "#6366f1",
  }
})

// Mermaid Component
const Mermaid = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState<string>("")

  useEffect(() => {
    const render = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`
        const { svg } = await mermaid.render(id, chart)
        setSvg(svg)
      } catch (err) {
        console.error("Mermaid render failed", err)
      }
    }
    render()
  }, [chart])

  return (
    <div 
      className="bg-black/20 p-6 rounded-2xl border border-white/5 my-4 flex justify-center overflow-x-auto" 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  )
}

// Custom Code component with copy button
const CodeBlock = ({ children, className }: { children?: React.ReactNode; className?: string }) => {
  const [copied, setCopied] = useState(false)
  const code = String(children).replace(/\n$/, "")

  const copy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isInline = !className?.includes("language-")
  const isMermaid = className?.includes("language-mermaid")

  if (isMermaid) {
    return <Mermaid chart={code} />
  }

  if (isInline) {
    return <code className="bg-white/10 px-1.5 py-0.5 rounded text-[var(--cyan)] font-mono text-xs">{children}</code>
  }

  return (
    <div className="relative group/code my-4">
      <div className="absolute top-3 right-3 z-10">
        <button
          onClick={copy}
          className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 transition-all opacity-0 group-hover/code:opacity-100"
        >
          {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
        </button>
      </div>
      <div className="absolute top-3 left-4 flex items-center gap-2 text-[10px] text-white/30 font-mono uppercase tracking-widest pointer-events-none">
        <Terminal size={12} />
        <span>Code Snippet</span>
      </div>
      <pre className="overflow-x-auto p-4 pt-10 rounded-2xl bg-black/40 border border-white/5 font-mono text-xs leading-relaxed modern-scrollbar">
        <code className={className}>{children}</code>
      </pre>
    </div>
  )
}

export default function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user"
  const [copied, setCopied] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showReasoning, setShowReasoning] = useState(true)

  const copyMessage = () => {
    navigator.clipboard.writeText(msg.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleSpeech = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(msg.content)
    utterance.onend = () => setIsPlaying(false)
    setIsPlaying(true)
    window.speechSynthesis.speak(utterance)
  }

  const wordCount = msg.content.trim().split(/\s+/).filter(Boolean).length

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`flex gap-6 group mb-8 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Cinematic Avatar */}
      <div className={`w-12 h-12 rounded-[1.25rem] flex-shrink-0 flex items-center justify-center relative
        ${isUser
          ? "bg-gradient-to-br from-indigo-500 to-purple-600 shadow-[0_0_20px_rgba(139,92,246,0.3)]"
          : "bg-surface-opaque border border-white/10"
        }`}
      >
        {!isUser && (
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute inset-0 bg-indigo-500 rounded-full blur-xl"
          />
        )}
        <div className="relative z-10">
          {isUser ? <User size={22} className="text-white" /> : <Bot size={22} className="text-indigo-400" />}
        </div>
      </div>

      {/* Bubble Container */}
      <div className={`flex flex-col gap-3 max-w-[80%] ${isUser ? "items-end" : "items-start"}`}>
        
        {/* Reasoning Block: Neural Thought */}
        <AnimatePresence>
          {!isUser && msg.reasoning && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full glass-obsidian border-indigo-500/20 rounded-[1.5rem] p-5 text-xs text-indigo-300/60 font-medium relative overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-3 text-indigo-400/80">
                <BrainCircuit size={14} className="animate-pulse" />
                <span className="uppercase tracking-[0.2em] text-[9px] font-black">Neural Reasoning Context</span>
              </div>
              <div className="leading-relaxed italic pl-6 border-l border-indigo-500/10">
                {msg.reasoning}
              </div>
              <div className="absolute top-0 right-0 p-4 opacity-5">
                 <BrainCircuit size={80} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Answer Bubble */}
        <div className={`relative rounded-[2rem] p-6 lg:p-8 text-[15px] leading-relaxed shadow-2xl transition-all duration-500
          ${isUser
            ? "glass-obsidian border-white/5 text-white"
            : "glass-luxe border-indigo-500/20 text-slate-100 hover:border-indigo-500/40"
          }`}
        >
          {/* Status Badges */}
          {!isUser && msg.webSearchQuery && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 mb-5 px-4 py-2 w-fit bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[9px] font-black text-emerald-400 uppercase tracking-[0.2em]"
            >
              <Globe size={12} />
              <span>Deep Research Sync Complete</span>
            </motion.div>
          )}

          <div className="prose prose-invert prose-base max-w-none
            prose-p:my-2 prose-strong:text-indigo-400 prose-strong:font-black prose-a:text-cyan-400 prose-a:font-bold hover:prose-a:text-white transition-colors"
          >
            <ReactMarkdown components={{ code: CodeBlock }}>
              {msg.content}
            </ReactMarkdown>
          </div>

          {/* Interaction Hub */}
          {!isUser && msg.content && (
            <div className="absolute -right-16 top-0 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-4 group-hover:translate-x-0">
              <button
                onClick={toggleSpeech}
                className={`w-10 h-10 rounded-2xl flex items-center justify-center border transition-all 
                  ${isPlaying ? "bg-indigo-500 border-indigo-400 text-white shadow-[0_0_20px_rgba(139,92,246,0.6)]" : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10"}`}
              >
                {isPlaying ? <Square size={14} className="fill-current" /> : <Volume2 size={16} />}
              </button>
              <button
                onClick={copyMessage}
                className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
              </button>
            </div>
          )}
        </div>

        {/* Temporal Meta */}
        <div className={`flex items-center gap-4 px-4 transition-all duration-500 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
          <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest px-1">
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
          {!isUser && wordCount > 0 && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                 <div className="w-1 h-1 rounded-full bg-indigo-500/40" />
                 <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{wordCount} Units</span>
              </div>
              <div className="flex items-center gap-2 text-[9px] font-black text-indigo-500">
                <Activity size={12} className="animate-pulse" />
                <span className="tracking-[0.2em]">CORE VERIFIED</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
