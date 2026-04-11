"use client"
import { motion } from "framer-motion"
import UploadZone from "@/components/UploadZone"
import { Zap, BookOpen, Shield } from "lucide-react"

const features = [
  {
    icon: Zap,
    title: "Deep Reasoning",
    desc: "AI now 'thinks' step-by-step before answering, ensuring logical precision for every query.",
    color: "from-indigo-500/20 to-indigo-600/5",
    border: "border-indigo-500/20",
    iconColor: "text-indigo-400",
  },
  {
    icon: BookOpen,
    title: "Autonomous Research",
    desc: "Automatic web-verification fallback across multiple sources when local context is insufficient.",
    color: "from-cyan-500/20 to-cyan-600/5",
    border: "border-cyan-500/20",
    iconColor: "text-cyan-400",
  },
  {
    icon: Shield,
    title: "Zero-Trace Security",
    desc: "Military-grade in-memory processing. Your data exists only within your active session.",
    color: "from-emerald-500/20 to-emerald-600/5",
    border: "border-emerald-500/20",
    iconColor: "text-emerald-400",
  },
]

const stats = [
  { label: "Max PDF Size", value: "20 MB" },
  { label: "Response Speed", value: "~1s" },
  { label: "AI Model", value: "Gemini 1.5" },
  { label: "Data Stored", value: "Never" },
]

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-start px-4 py-20 bg-[var(--bg)] relative overflow-hidden noise-luxe">
      {/* Animated Mesh Background */}
      <div className="mesh-bg" />
      <motion.div 
        className="mesh-blob bg-indigo-500/10 top-[-20%] left-[-10%]" 
        animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="mesh-blob bg-cyan-500/10 bottom-[-20%] right-[-10%]" 
        animate={{ x: [0, -40, 0], y: [0, -50, 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl space-y-20 text-center relative z-10"
      >
        {/* Flagship Hero */}
        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-3 px-6 py-2 rounded-full glass-luxe text-indigo-300 text-[10px] font-black uppercase tracking-[0.3em] shadow-xl"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative h-2 w-2 rounded-full bg-indigo-500" />
            </span>
            Neural Protocol v3.0 Launched
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="heading-luxe text-8xl md:text-[10rem] font-black text-white drop-shadow-2xl"
          >
            Ask<span className="gradient-text">Doc</span>.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-slate-400 text-2xl max-w-2xl mx-auto font-medium leading-relaxed tracking-tight"
          >
            Transform your intelligence cycle. 
            <span className="text-white block mt-2 opacity-80">The most advanced document analysis system ever built.</span>
          </motion.p>

          <div className="flex justify-center gap-4 pt-4">
             {stats.map(({ label, value }) => (
                <div key={label} className="glass-luxe rounded-2xl py-4 px-6 flex flex-col items-center">
                  <span className="text-xl font-black text-white">{value}</span>
                  <span className="text-[8px] text-slate-500 uppercase tracking-widest font-black mt-1">{label}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Cinematic Upload Core */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
          className="max-w-3xl mx-auto"
        >
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-[3rem] blur-2xl opacity-10 group-hover:opacity-30 transition duration-1000" />
            <div className="relative glass-luxe rounded-[2.5rem] overflow-hidden">
               <UploadZone />
            </div>
          </div>
        </motion.div>

        {/* Feature Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              whileHover={{ y: -10 }}
              className="glass-luxe rounded-[2.5rem] p-10 text-left space-y-5 border-white/[0.03] hover:border-white/[0.1] transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                <Icon size={28} className="text-indigo-400" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed opacity-70">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Security Badge */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="pb-20 flex flex-col items-center gap-8"
        >
          <div className="h-px w-32 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="flex items-center gap-10">
            {["Encrypted In-Memory", "Multi-Source Search", "Neural Logic"].map((text) => (
              <span key={text} className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/50" />
                {text}
              </span>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </main>
  )
}
