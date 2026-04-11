"use client"
import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Send, ArrowLeft, Trash2, Copy, Check, Download, Mic } from "lucide-react"
import Link from "next/link"
import { v4 as uuid } from "uuid"
import { streamChat, summarizeDoc, suggestQuestions, exportChat } from "@/lib/api"
import { Message } from "@/lib/types"
import MessageBubble from "@/components/MessageBubble"
import TypingIndicator from "@/components/TypingIndicator"
import DocSummary from "@/components/DocSummary"
import SuggestedQuestions from "@/components/SuggestedQuestions"
import LanguageSelector from "@/components/LanguageSelector"
import { getStoredSession, saveSession } from "@/lib/storage"
import { UserSettings } from "@/components/SettingsModal"

export default function ChatPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const sp = useSearchParams()
  const filename = sp.get("filename") || "document.pdf"
  const pages = parseInt(sp.get("pages") || "0")
  const words = parseInt(sp.get("words") || "0")

  const [messages, setMessages] = useState<Message[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [language, setLanguage] = useState("en")
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [isListening, setIsListening] = useState(false)

  // Smart features state
  const [summary, setSummary] = useState<string | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [questions, setQuestions] = useState<string[]>([])
  const [questionsLoading, setQuestionsLoading] = useState(true)

  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Fetch summary + questions on mount or when language changes
  useEffect(() => {
    if (!sessionId || !settings) return // Wait for settings to load
    setSummaryLoading(true)
    setQuestionsLoading(true)
    
    summarizeDoc(sessionId as string, language, settings)
      .then(d => { setSummary(d.summary); setSummaryLoading(false) })
      .catch((err) => { 
        console.error("Summarization error:", err);
        setSummaryLoading(false);
        if (err.message.includes("404")) {
           setSummary("Session not found on server. Please re-upload your document.");
        }
      })

    suggestQuestions(sessionId as string, language, settings)
      .then(d => { setQuestions(d.questions); setQuestionsLoading(false) })
      .catch((err) => {
        console.error("Questions error:", err);
        setQuestionsLoading(false)
      })
  }, [sessionId, language, settings])

  // Load from local storage on mount
  useEffect(() => {
    if (!sessionId) return

    // Load custom AI settings first
    const savedSettings = localStorage.getItem("askdoc_settings")
    if (savedSettings) {
      try { setSettings(JSON.parse(savedSettings)) } catch { setSettings({ provider: 'auto', systemPrompt: '', theme: 'dark' }) }
    } else {
      setSettings({ provider: 'auto', systemPrompt: '', theme: 'dark' })
    }

    const stored = getStoredSession(sessionId as string)
    if (stored && stored.history.length > 0) {
      setMessages(stored.history)
    } else {
      setMessages([{
        id: uuid(),
        role: "assistant",
        content: `Hello! I've read **${filename}** (${pages} pages). Ask me anything about it, or try one of the suggested questions below!`,
        timestamp: new Date(),
      }])
    }
    setIsLoaded(true)
  }, [sessionId, filename, pages])

  // Save to local storage whenever messages change
  useEffect(() => {
    if (!sessionId || !isLoaded || messages.length === 0) return
    saveSession({
      sessionId: sessionId as string,
      filename,
      pageCount: pages,
      wordCount: words,
      lastAccessed: Date.now(),
      history: messages,
      summary: summary ? [summary] : undefined,
      suggestedQuestions: questions.length > 0 ? questions : undefined,
      language
    })
  }, [messages, sessionId, filename, pages, words, isLoaded, summary, questions, language])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
    }
  }, [input])

  const send = useCallback(async (text?: string) => {
    const content = (text ?? input).trim()
    if (!content || loading) return

    const userMsg: Message = { id: uuid(), role: "user", content, timestamp: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setLoading(true)

    const assistantId = uuid()
    const assistantMsg: Message = { id: assistantId, role: "assistant", content: "", timestamp: new Date() }
    setMessages(prev => [...prev, assistantMsg])

    const history = messages
      .filter((_, idx) => idx > 0)
      .map(m => ({ role: m.role, content: m.content }))

    const persona = localStorage.getItem("askdoc_persona") || "default"

    try {
      await streamChat(
        sessionId as string,
        content,
        history,
        language,
        { ...settings, persona },
        (chunk) =>
          setMessages(prev =>
            prev.map(m => m.id === assistantId ? { ...m, content: m.content + chunk } : m)
          ),
        () => setLoading(false),
        (query) => 
          setMessages(prev => 
            prev.map(m => m.id === assistantId ? { ...m, webSearchQuery: query } : m)
          ),
        (thought) => 
          setMessages(prev => 
            prev.map(m => m.id === assistantId ? { ...m, reasoning: (m.reasoning || "") + thought } : m)
          )
      )
    } catch {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? { ...m, content: "⚠️ An error occurred. Please try again." }
            : m
        )
      )
      setLoading(false)
    }
  }, [input, loading, messages, sessionId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const toggleListening = () => {
    if (isListening) return // It auto-stops in non-continuous mode
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert("Your browser does not support voice input. Try Chrome.")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    if (language !== "en") recognition.lang = language

    recognition.onstart = () => setIsListening(true)
    
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript
      setInput(prev => prev + (prev ? " " : "") + transcript)
    }

    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)

    recognition.start()
  }

  const handleExport = async () => {
    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }))
      const { markdown } = await exportChat(sessionId as string, history)
      const blob = new Blob([markdown], { type: "text/markdown" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `askdoc-chat-${filename.replace(/\.pdf$/i, "")}.md`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error("Export failed", e)
    }
  }

  const clearChat = () => {
    setMessages([{
      id: uuid(),
      role: "assistant",
      content: `Chat cleared! I still have **${filename}** loaded. What would you like to know?`,
      timestamp: new Date(),
    }])
  }

  const copyLastAnswer = () => {
    const lastAI = [...messages].reverse().find(m => m.role === "assistant")
    if (lastAI) {
      navigator.clipboard.writeText(lastAI.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const charCount = input.length

  return (
    <div className="h-full flex flex-col min-w-0 bg-[var(--bg)]">
      {/* Header */}
      <header className="h-14 border-b border-[var(--border)] glass-strong flex items-center px-4 gap-3 flex-shrink-0">
        <Link href="/" className="text-[var(--muted)] hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5 md:hidden">
          <ArrowLeft size={18} />
        </Link>

        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
          <h1 className="font-medium text-sm text-gray-200 truncate max-w-[200px] sm:max-w-md">
            {filename}
          </h1>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <LanguageSelector selected={language} onChange={setLanguage} />
          <div className="w-px h-5 bg-[var(--border)] mx-1" />
          <button 
            onClick={copyLastAnswer}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
          >
            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy answer"}</span>
          </button>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button 
            onClick={clearChat}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--muted)] hover:text-white hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <Trash2 size={14} />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </header>

        {/* Doc Summary */}
        <DocSummary summary={summary} loading={summaryLoading} />

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
          <AnimatePresence>
            {messages.map(msg => (
              <MessageBubble key={msg.id} msg={msg} />
            ))}
          </AnimatePresence>
          {loading && messages[messages.length - 1]?.content === "" && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>

        {/* Suggested Questions */}
        <SuggestedQuestions
          questions={questions}
          loading={questionsLoading}
          onSelect={(q) => send(q)}
        />

        {/* Input */}
        <div className="border-t border-[var(--border)] bg-[var(--surface)] p-4 flex-shrink-0">
          <div className="flex gap-3 max-w-4xl mx-auto items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your document… (Shift+Enter for newline)"
                rows={1}
                className="w-full bg-[var(--surface2)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]
                  focus:outline-none focus:border-purple-500/60 focus:shadow-[0_0_0_3px_rgba(124,111,255,0.1)]
                  transition-all resize-none scrollbar-thin leading-relaxed"
                style={{ minHeight: 48, maxHeight: 140 }}
              />
              {charCount > 0 && (
                <span className={`absolute bottom-2.5 right-3 text-[10px] transition-colors ${charCount > 1000 ? "text-red-400" : "text-[var(--muted)]"}`}>
                  {charCount}
                </span>
              )}
            </div>

            <motion.button
              onClick={toggleListening}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-colors border ${
                isListening 
                  ? "bg-red-500/10 border-red-500/30 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)] animate-pulse" 
                  : "bg-[var(--surface2)] border-[var(--border)] text-[var(--muted)] hover:text-white"
              }`}
            >
              <Mic size={16} />
            </motion.button>

            <motion.button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              className="flex-shrink-0 w-11 h-11 btn-primary rounded-xl flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
            >
              <Send size={16} />
            </motion.button>
          </div>
        </div>
    </div>
  )
}
