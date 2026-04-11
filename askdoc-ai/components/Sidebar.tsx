"use client"
import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Plus, 
  MessageSquare, 
  Settings, 
  Trash2, 
  Edit2, 
  Check, 
  Shield,
  Zap,
  BookOpen,
  Scale
} from "lucide-react"
import { useSessionStore } from "@/lib/storage"
import { deleteSession, renameSession } from "@/lib/api"

const PERSONA_ICONS: Record<string, any> = {
  default: Zap,
  legal: Scale,
  tech: Settings,
  medical: Shield,
  creative: BookOpen,
}

export default function Sidebar() {
  const router = useRouter()
  const params = useParams()
  const { sessions, removeSession, updateSessionName, activePersona, setPersona } = useSessionStore()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")

  const handleNewChat = () => router.push("/")

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirm("De-index this session? This action is irreversible.")) {
      try {
        await deleteSession(id)
        removeSession(id)
        if (params.sessionId === id) router.push("/")
      } catch (err) {
        console.error("Neural de-indexing failed:", err)
      }
    }
  }

  const startRename = (e: React.MouseEvent, id: string, current: string) => {
    e.stopPropagation()
    setEditingId(id)
    setEditValue(current)
  }

  const saveRename = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    try {
      await renameSession(id, editValue)
      updateSessionName(id, editValue)
      setEditingId(null)
    } catch (err) {
      console.error("Renaming pulse failed:", err)
    }
  }

  return (
    <aside className="w-80 h-screen flex flex-col bg-surface-opaque border-r border-white/5 relative z-20 overflow-hidden">
      {/* Dynamic Glow */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      
      {/* Brand Header */}
      <div className="p-8 pb-4">
        <motion.div 
           whileHover={{ scale: 1.02 }}
           onClick={() => router.push("/")}
           className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.5)]">
             <Plus className="text-white group-hover:rotate-90 transition-transform duration-500" size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black text-white leading-none tracking-tight">AskDoc <span className="text-indigo-500">AI</span></span>
            <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.3em] mt-1">v3.0 Ultimate</span>
          </div>
        </motion.div>
      </div>

      {/* Primary Action */}
      <div className="px-6 mb-8 mt-4">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 py-3.5 glass-luxe rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-white hover:bg-white/5 transition-all shadow-lg border border-white/5"
        >
          <Plus size={14} />
          New Intelligence Cycle
        </button>
      </div>

      {/* Persona Engine */}
      <div className="px-6 mb-10">
        <div className="flex flex-col gap-3">
           <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest px-2">Neural Persona</span>
           <div className="grid grid-cols-5 gap-2">
              {Object.entries(PERSONA_ICONS).map(([key, Icon]) => (
                <button
                  key={key}
                  onClick={() => setPersona(key)}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-500
                    ${activePersona === key ? "bg-indigo-500/10 border-indigo-500/50 shadow-[0_0_15px_rgba(139,92,246,0.3)] scale-110" : "bg-white/[0.02] border-white/5 opacity-40 hover:opacity-100"}
                  `}
                >
                  <Icon size={16} className={activePersona === key ? "text-indigo-400" : "text-slate-400"} />
                </button>
              ))}
           </div>
        </div>
      </div>

      {/* Session Threads */}
      <div className="flex-1 overflow-y-auto px-4 modern-scrollbar space-y-2">
        <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest px-4 block pb-4">Archived Knowledge</span>
        
        <AnimatePresence>
          {sessions.map((session) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={() => router.push(`/chat/${session.id}`)}
              className={`group flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all duration-400 relative overflow-hidden
                ${params.sessionId === session.id 
                  ? "bg-indigo-500/10 border-indigo-500/20 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]" 
                  : "hover:bg-white/[0.03] border-transparent"}
                border
              `}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors
                ${params.sessionId === session.id ? "bg-indigo-500/20 text-indigo-400" : "bg-white/5 text-slate-500"}
              `}>
                  <MessageSquare size={14} />
              </div>
              
              <div className="flex-1 min-w-0">
                {editingId === session.id ? (
                  <input
                    autoFocus
                    className="w-full bg-white/10 text-white text-xs outline-none px-2 py-1 rounded border border-white/10"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.key === "Enter" && saveRename(e as any, session.id)}
                  />
                ) : (
                  <p className="text-sm font-bold text-white/90 truncate tracking-tight">{session.name}</p>
                )}
                <p className="text-[9px] text-slate-600 font-black uppercase mt-0.5 tracking-widest">
                  {session.pageCount || 0} Pages · {session.wordCount || 0} Units
                </p>
              </div>

              {/* Session Actions */}
              <div className="hidden group-hover:flex items-center gap-1">
                  {editingId === session.id ? (
                    <button onClick={(e) => saveRename(e, session.id)} className="p-1 hover:text-green-400 transition-colors"><Check size={14}/></button>
                  ) : (
                    <>
                      <button onClick={(e) => startRename(e, session.id, session.name)} className="p-1 text-slate-500 hover:text-white transition-colors"><Edit2 size={12}/></button>
                      <button onClick={(e) => handleDelete(e, session.id)} className="p-1 text-slate-500 hover:text-red-400 transition-colors"><Trash2 size={12}/></button>
                    </>
                  )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Footer Meta */}
      <div className="p-6 border-t border-white/5 bg-black/20">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Neural Link Active</span>
           </div>
           <Settings size={14} className="text-slate-500 hover:text-white cursor-pointer transition-colors" />
        </div>
      </div>
    </aside>
  )
}
