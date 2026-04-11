# AskDoc AI — Premium Document Intelligence

AskDoc AI is a full-stack AI application that allows you to have natural language conversations with your PDF documents. It supports cross-document analysis, smart summarization, suggested questions, and web-search fallback for external knowledge.

## 🚀 Quick Start (Running Everything)

The project consists of three main components. Follow these steps to get everything running locally:

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **API Keys**: You need at least one API key (Gemini, Groq, or OpenAI).

### 2. Backend Setup (FastAPI)
The backend handles PDF processing, vector embeddings, and AI orchestration.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
# Create a .env file with your GEMINI_API_KEY
python main.py
```
*Runs on [http://localhost:8000](http://localhost:8000)*

### 3. Primary Frontend (Next.js)
The modern, high-performance web interface.

```powershell
cd frontend
npm install
npm run dev
```
*Runs on [http://localhost:3000](http://localhost:3000)*

### 4. Standalone Interface (Streamlit)
A lightweight "chat-only" interface.

```powershell
cd streamlit
# Use the backend virtual environment
..\backend\venv\Scripts\python.exe -m streamlit run app.py
```
*Runs on [http://localhost:8501](http://localhost:8501)*

---

## 🏗️ Architecture

- **Backend**: FastAPI with RAG (Retrieval Augmented Generation).
- **Frontend**: Next.js 14 with Framer Motion and Shadcn UI.
- **RAG Engine**: Powered by `google-genai` (Gemini 1.5 Flash).
- **Embedding**: `text-embedding-004` (via Google AI).
- **Search**: DuckDuckGo Search API for real-time external knowledge bits.

## 🛠️ Tech Stack
- **AI SDK**: `google-genai` (v1.x modern migration)
- **PDF Core**: `PyMuPDF` & `PyPDF2`
- **Styling**: Tailwind CSS & Glassmorphism Design System
- **Animations**: Framer Motion
- **DB/Storage**: In-memory session store (Session-based, no long-term storage)

## 🔒 Privacy
Your documents are processed in memory and never stored on a persistent database. Sessions are cleared when the server restarts.
