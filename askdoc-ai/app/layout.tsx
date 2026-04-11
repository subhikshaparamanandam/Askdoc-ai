import type { Metadata } from "next"
import { Inter, Outfit } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" })

export const metadata: Metadata = {
  title: "AskDoc AI — Chat With Any PDF, Instantly",
  description: "Upload any PDF and have a natural language conversation with it. Powered by Gemini 1.5 Flash.",
  keywords: ["PDF chat", "AI document", "Gemini AI", "document analysis"],
}

import Sidebar from "@/components/Sidebar"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body className={inter.className}>
        <div className="flex h-screen overflow-hidden bg-[var(--bg)]">
          <Sidebar />
          <main className="flex-1 min-w-0 flex flex-col relative overflow-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
