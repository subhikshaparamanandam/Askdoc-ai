"use client"
import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { motion, AnimatePresence } from "framer-motion"
import { uploadPDF } from "@/lib/api"
import { UploadResponse } from "@/lib/types"
import { useRouter } from "next/navigation"
import { FileText, CheckCircle, AlertCircle } from "lucide-react"

const STEPS = [
  "Multimodal Extraction",
  "Vector Distillation",
  "Neural Indexing",
  "Ready!",
]

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function UploadZone() {
  const router = useRouter()
  const [status, setStatus] = useState<"idle" | "preview" | "uploading" | "error">("idle")
  const [error, setError] = useState("")
  const [progress, setProgress] = useState(0)
  const [stepIndex, setStepIndex] = useState(0)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const onDrop = useCallback(async (files: File[]) => {
    if (!files.length) return
    setSelectedFiles(prev => [...prev, ...files])
    setStatus("preview")
    setError("")
  }, [])

  const startUpload = async () => {
    if (!selectedFiles.length) return
    setStatus("uploading")
    setProgress(0)
    setStepIndex(0)

    // Animate through steps
    const stepInterval = setInterval(() => {
      setStepIndex(prev => {
        if (prev < STEPS.length - 2) return prev + 1
        clearInterval(stepInterval)
        return prev
      })
    }, 900)

    const progressInterval = setInterval(() =>
      setProgress(p => Math.min(p + 8, 88)), 350)

    try {
      const data: UploadResponse = await uploadPDF(selectedFiles)
      clearInterval(progressInterval)
      clearInterval(stepInterval)
      setProgress(100)
      setStepIndex(STEPS.length - 1)
      const displayTitle = data.filenames.length === 1 
        ? data.filenames[0] 
        : `${data.filenames[0]} + ${data.filenames.length - 1} more`
        
      setTimeout(() =>
        router.push(`/chat/${data.session_id}?filename=${encodeURIComponent(displayTitle)}&pages=${data.page_count}&words=${data.word_count}`)
      , 600)
    } catch (e: any) {
      clearInterval(progressInterval)
      clearInterval(stepInterval)
      setStatus("error")
      setError(e.message)
      setProgress(0)
    }
  }

  const reset = () => {
    setStatus("idle")
    setSelectedFiles([])
    setError("")
    setProgress(0)
    setStepIndex(0)
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    disabled: status === "uploading",
  })

  return (
    <AnimatePresence mode="wait">
      {status === "idle" || status === "error" ? (
        <motion.div
          key="dropzone"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative px-4"
        >
          <div
            {...getRootProps()}
            className={`cursor-pointer rounded-[2.5rem] p-16 text-center transition-all duration-500 group overflow-hidden
              ${isDragActive
                ? "bg-indigo-500/10 shadow-[0_0_60px_-15px_rgba(99,102,241,0.5)] border-indigo-500/50"
                : status === "error"
                ? "bg-red-500/5 border-red-500/30"
                : "glass border-white/5 hover:border-indigo-500/30 hover:bg-white/[0.04] hover:shadow-[0_0_40px_-10px_rgba(99,102,241,0.3)]"
              } border-2 border-dashed`}
          >
            {/* Decorative glow */}
                <button
                  onClick={(e) => { e.stopPropagation(); reset() }}
                  className="text-xs text-[var(--purple2)] underline underline-offset-2 hover:text-white transition-colors"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xl font-semibold text-[var(--text)] transition-colors">
                    {isDragActive ? "Drop it here!" : "Upload your PDF"}
                  </p>
                  <p className="text-sm text-[var(--muted)] mt-1">
                    Drag & drop or{" "}
                    <span className="text-[var(--purple2)] underline underline-offset-2">click to browse</span>
                    {" "}· Max 20 MB
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 text-xs text-[var(--muted)]">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full" /> PDF only
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full" /> Instant processing
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-purple-400 rounded-full" /> AI-powered
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
      ) : status === "preview" ? (
        <motion.div
          key="preview"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          className="rounded-2xl border border-[var(--border2)] bg-[var(--surface)] p-8 space-y-6"
        >
          <div className="flex flex-col gap-3 max-h-48 overflow-y-auto pr-2 scrollbar-thin">
            {selectedFiles.map((f, i) => (
              <div key={i} className="flex items-center gap-4 bg-[var(--surface2)] p-3 rounded-xl border border-[var(--border)]">
                <div className="w-10 h-10 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                  <FileText size={18} className="text-purple-400" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <p className="font-medium text-sm text-[var(--text)] truncate">{f.name}</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">{formatBytes(f.size)}</p>
                </div>
                <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
              </div>
            ))}
          </div>

          <p className="text-sm text-[var(--muted)] text-center">{selectedFiles.length} file{selectedFiles.length > 1 ? "s" : ""} selected and ready to process</p>

          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 py-3 rounded-xl border border-[var(--border2)] text-[var(--muted)] text-sm hover:text-[var(--text)] hover:border-[var(--border2)] transition-colors"
            >
              Change file
            </button>
            <motion.button
              onClick={startUpload}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-2 px-8 py-3 btn-primary text-sm rounded-xl font-semibold min-w-[140px]"
            >
              ⚡ Analyze PDF
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="uploading"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          className="rounded-2xl border border-purple-500/30 bg-[var(--surface)] p-10 space-y-6"
        >
          <div className="text-center space-y-2">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="text-4xl inline-block"
            >
              ⚡
            </motion.div>
            <p className="font-semibold text-[var(--text)]">Processing your PDF…</p>
          </div>

          {/* Steps */}
          <div className="flex justify-center gap-2 flex-wrap">
            {STEPS.map((step, i) => (
              <motion.span
                key={step}
                animate={i === stepIndex ? { opacity: 1, scale: 1.05 } : i < stepIndex ? { opacity: 0.5 } : { opacity: 0.3 }}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                  i === stepIndex
                    ? "border-purple-500/50 text-purple-300 bg-purple-500/10"
                    : i < stepIndex
                    ? "border-green-500/30 text-green-400 bg-green-500/5"
                    : "border-[var(--border)] text-[var(--muted)]"
                }`}
              >
                {i < stepIndex ? "✓ " : i === stepIndex ? "⟳ " : ""}{step}
              </motion.span>
            ))}
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="h-1.5 w-full bg-[var(--surface2)] rounded-full overflow-hidden border border-[var(--border)]">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 via-cyan-400 to-purple-500 rounded-full"
                style={{ backgroundSize: "200% 100%" }}
                animate={{ width: `${progress}%`, backgroundPosition: ["0% 0%", "100% 0%"] }}
                transition={{ width: { duration: 0.4 }, backgroundPosition: { repeat: Infinity, duration: 1.5 } }}
              />
            </div>
            <p className="text-xs text-[var(--muted)] text-center">{progress}% complete</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
