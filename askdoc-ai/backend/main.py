from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import google.generativeai as genai
import os, json, datetime
from typing import List, Optional
from duckduckgo_search import DDGS

from pdf_processor import extract_text, chunk_text
from embeddings import embed_texts, embed_query, top_k_chunks
from session_store import create_session, get_session, save_session

# ─────────────────────────────────────────────────────────────────
# Configuration & Provider Setup
# ─────────────────────────────────────────────────────────────────
load_dotenv(override=True)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_API_KEY   = os.getenv("GROQ_API_KEY", "")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

GEMINI_AVAILABLE = bool(GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_key_here")
GROQ_AVAILABLE   = bool(GROQ_API_KEY   and GROQ_API_KEY   != "your_groq_key_here")
OPENAI_AVAILABLE = bool(OPENAI_API_KEY and OPENAI_API_KEY != "your_openai_key_here")

if GEMINI_AVAILABLE:
    genai.configure(api_key=GEMINI_API_KEY)
    print("✅ Gemini API configured (primary)")
else:
    print("⚠️  Gemini API key not set — will use fallback if available")

groq_client = None
if GROQ_AVAILABLE:
    try:
        from groq import Groq
        groq_client = Groq(api_key=GROQ_API_KEY)
        print("✅ Groq API configured (secondary)")
    except ImportError:
        print("⚠️  groq package not installed — run: pip install groq")
        GROQ_AVAILABLE = False
else:
    print("⚠️  Groq API key not set")

openai_client = None
if OPENAI_AVAILABLE:
    try:
        from openai import OpenAI
        openai_client = OpenAI(api_key=OPENAI_API_KEY)
        print("✅ OpenAI API configured (tertiary)")
    except ImportError:
        print("⚠️  openai package not installed — run: pip install openai")
        OPENAI_AVAILABLE = False
else:
    print("⚠️  OpenAI API key not set")

if not GEMINI_AVAILABLE and not GROQ_AVAILABLE and not OPENAI_AVAILABLE:
    print("❌ No AI provider configured! Set at least one API key in backend/.env")

ACTIVE_PROVIDER = "gemini" if GEMINI_AVAILABLE else ("groq" if GROQ_AVAILABLE else ("openai" if OPENAI_AVAILABLE else "none"))
print(f"🚀 Active AI provider: {ACTIVE_PROVIDER.upper()}")

# ─────────────────────────────────────────────────────────────────
# FastAPI App
# ─────────────────────────────────────────────────────────────────
app = FastAPI(title="AskDoc AI", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────────────
# AI Provider Abstraction
# ─────────────────────────────────────────────────────────────────
GROQ_MODEL   = "llama-3.1-8b-instant"   # fast & free
OPENAI_MODEL = "gpt-4o-mini"
GEMINI_MODEL = "models/gemini-1.5-flash"

def _get_gemini_model():
    """Pick the best available Gemini model."""
    try:
        models = [m.name for m in genai.list_models()
                  if "generateContent" in m.supported_generation_methods]
        for preferred in ["models/gemini-1.5-flash", "models/gemini-1.5-pro", "models/gemini-pro"]:
            if preferred in models:
                return preferred
        return models[0] if models else GEMINI_MODEL
    except Exception:
        return GEMINI_MODEL

CHAT_MODEL = _get_gemini_model() if GEMINI_AVAILABLE else GEMINI_MODEL


def generate_text(prompt: str, system: str = "") -> str:
    """Generate text using Gemini → Groq → OpenAI fallback."""
    # Try Gemini first
    if GEMINI_AVAILABLE:
        try:
            model = genai.GenerativeModel(CHAT_MODEL, system_instruction=system or None)
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"⚠️  Gemini failed ({e}), falling back to Groq…")

    # Fallback 1: Groq
    if groq_client:
        try:
            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            messages.append({"role": "user", "content": prompt})
            response = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=messages,
                max_tokens=1024,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"⚠️  Groq failed ({e}), falling back to OpenAI…")

    # Fallback 2: OpenAI
    if openai_client:
        try:
            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            messages.append({"role": "user", "content": prompt})
            response = openai_client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=messages,
                max_tokens=1024,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"⚠️  OpenAI failed ({e}).")

    raise RuntimeError("No AI provider available or all requests failed. Please check your API keys.")


def check_needs_search(context: str, user_message: str, provider: str = "auto") -> str:
    """Uses the requested API to quickly determine if the doc context can answer the user query."""
    prompt = f"""Given the following document context:
{context}

And the user question: "{user_message}"

Can you answer the user's question completely and accurately using ONLY the provided document context?
If YES, reply ONLY with the word "YES".
If NO, reply with the best search query to find the answer on the web. Do NOT wrap it in quotes. Reply ONLY with the query."""

    if provider in ["auto", "gemini"] and GEMINI_AVAILABLE:
        try:
            model = genai.GenerativeModel("gemini-1.5-flash")
            response = model.generate_content(prompt)
            text = response.text.strip()
            if text.upper() == "YES" or "YES" in text.upper():
                return ""
            return text
        except:
            pass
            
    if provider in ["auto", "groq"] and groq_client:
        try:
            res = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=50
            )
            text = res.choices[0].message.content.strip()
            if text.upper() == "YES" or "YES" in text.upper():
                return ""
            return text
        except:
            pass
            
    if provider in ["auto", "openai"] and openai_client:
        try:
            res = openai_client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=50
            )
            text = res.choices[0].message.content.strip()
            if text.upper() == "YES" or "YES" in text.upper():
                return ""
            return text
        except:
            pass
            
    return ""

def stream_text(system_prompt: str, history: list, user_message: str, provider: str = "auto", web_search_query: str = ""):
    """Stream tokens based on provider preference. Yields SSE data strings."""
    SSE_DONE = "data: [DONE]\n\n"

    # Important: If we did a web search, tell the frontend first so it can render a badge!
    if web_search_query:
        yield f"data: {json.dumps({'type': 'web_search', 'query': web_search_query})}\n\n"

    # Gemini stream (Primary)
    if provider in ["auto", "gemini"] and GEMINI_AVAILABLE:
        try:
            model = genai.GenerativeModel(CHAT_MODEL, system_instruction=system_prompt)
            chat_history = [
                {"role": "model" if h["role"] == "assistant" else "user",
                 "parts": [h["content"]]}
                for h in history[-10:]
            ]
            chat = model.start_chat(history=chat_history)
            response = chat.send_message(user_message, stream=True)
            for chunk in response:
                if chunk.text:
                    payload = json.dumps({"text": chunk.text, "provider": "gemini"})
                    yield "data: " + payload + "\n\n"
            yield SSE_DONE
            return
        except Exception as e:
            if provider == "gemini":
                err_payload = json.dumps({"text": "\n\n[Gemini Error: " + str(e) + "]"})
                yield "data: " + err_payload + "\n\n"
                yield SSE_DONE
                return
            print("Gemini stream failed:", e, "— falling back to Groq")
            # Transparent fallback - no UI text injected

    # Groq stream (Fallback 1)
    if provider in ["auto", "groq"] and groq_client:
        try:
            messages = [{"role": "system", "content": system_prompt}]
            for h in history[-10:]:
                role = "assistant" if h["role"] in ["assistant", "model", "bot"] else "user"
                messages.append({"role": role, "content": h["content"]})
            messages.append({"role": "user", "content": user_message})

            stream = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=messages,
                max_tokens=2048,
                stream=True,
            )
            for chunk in stream:
                delta = chunk.choices[0].delta.content
                if delta:
                    payload = json.dumps({"text": delta, "provider": "groq"})
                    yield "data: " + payload + "\n\n"
            yield SSE_DONE
            return
        except Exception as e:
            if provider == "groq":
                err_payload = json.dumps({"text": "\n\n[Groq Error: " + str(e) + "]"})
                yield "data: " + err_payload + "\n\n"
                yield SSE_DONE
                return
            print("Groq stream failed:", e, "— falling back to OpenAI")
            
    # OpenAI stream (Fallback 2)
    if provider in ["auto", "openai"] and openai_client:
        try:
            messages = [{"role": "system", "content": system_prompt}]
            for h in history[-10:]:
                role = "assistant" if h["role"] in ["assistant", "model", "bot"] else "user"
                messages.append({"role": role, "content": h["content"]})
            messages.append({"role": "user", "content": user_message})

            stream = openai_client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=messages,
                max_tokens=2048,
                stream=True,
            )
            for chunk in stream:
                delta = chunk.choices[0].delta.content
                if delta:
                    payload = json.dumps({"text": delta, "provider": "openai"})
                    yield "data: " + payload + "\n\n"
            yield SSE_DONE
            return
        except Exception as e:
            print("OpenAI stream failed:", e)
            err_payload = json.dumps({"text": "\n\n[Error: " + str(e) + "]"})
            yield "data: " + err_payload + "\n\n"
            yield SSE_DONE
            return

    # Nothing worked
    no_provider = json.dumps({"text": "No AI provider configured or all failed. Check your API keys in .env"})
    yield "data: " + no_provider + "\n\n"
    yield SSE_DONE


# ─────────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────────

# ── POST /upload ──────────────────────────────────────────────────
@app.post("/upload")
async def upload_pdfs(files: List[UploadFile] = File(...)):
    filenames = []
    total_text = ""
    total_page_count = 0
    all_chunks = []

    for file in files:
        if not file.filename.endswith(".pdf"):
            raise HTTPException(400, "Only PDF files are accepted.")

        content = await file.read()
        if len(content) > 20 * 1024 * 1024:
            raise HTTPException(413, f"File {file.filename} too large (max 20 MB).")

        text, page_count = extract_text(content)
        if not text.strip():
            raise HTTPException(422, f"Could not extract text from {file.filename}.")

        # Name chunks by source file so the LLM can properly cite cross-document information
        file_chunks = chunk_text(text)
        named_chunks = [f"[Source Document: {file.filename}]\n" + c for c in file_chunks]
        all_chunks.extend(named_chunks)

        filenames.append(file.filename)
        total_text += " " + text
        total_page_count += page_count

    embeddings = embed_texts(all_chunks)

    session_id = create_session()
    save_session(session_id, {
        "filenames": filenames,
        "page_count": total_page_count,
        "word_count": len(total_text.split()),
        "chunks": all_chunks,
        "embeddings": embeddings,
    })

    return {
        "session_id": session_id,
        "filenames": filenames,
        "page_count": total_page_count,
        "chunk_count": len(all_chunks),
        "word_count": len(total_text.split()),
    }


# ── POST /chat ────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    session_id: str
    message: str
    history: list = []
    language: str = "en"
    provider: str = "auto"
    systemPrompt: str = ""

@app.post("/chat")
async def chat(req: ChatRequest):
    session = get_session(req.session_id)
    if not session:
        raise HTTPException(404, "Session not found. Please re-upload your PDF.")

    query_emb = embed_query(req.message)
    top_chunks = top_k_chunks(query_emb, session["embeddings"], session["chunks"])
    context = "\n\n---\n\n".join(top_chunks)

    # NEW: Phase 4 Web Search Fallback
    search_query = check_needs_search(context, req.message, req.provider)
    if search_query:
        print(f"🌐 Triggering Web Search Fallback for: {search_query}")
        try:
            # Fetch top 3 results from DDG
            results = DDGS().text(search_query, max_results=3)
            web_context = "\n\n".join([f"Source: {r['title']} ({r['href']})\n{r['body']}" for r in results])
            context += f"\n\n--- WEB SEARCH RESULTS for '{search_query}' ---\n\n{web_context}"
        except Exception as e:
            print("Web search failed:", e)
            search_query = "" # Silently fail and use document context if search crashes

    system_prompt = f"""You are AskDoc AI, an expert document analyst.
Answer questions based ONLY on the provided document context.
Be concise, accurate, and cite relevant information.
If the answer is not in the context, say so clearly.

CRITICAL INSTRUCTION: You MUST translate and write your entire response exclusively in the language code: '{req.language}'.

{"USER CUSTOM INSTRUCTIONS: " + req.systemPrompt if req.systemPrompt else ""}

Active Documents: {", ".join(session["filenames"])}

CONTEXT:
{context}
"""

    return StreamingResponse(
        stream_text(system_prompt, req.history, req.message, req.provider, search_query),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ── GET /session/{id} ─────────────────────────────────────────────
@app.get("/session/{session_id}")
async def get_session_info(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    return {
        "filename": session["filename"],
        "page_count": session["page_count"],
        "word_count": session["word_count"],
        "chunk_count": len(session["chunks"]),
    }


# ── POST /summarize ───────────────────────────────────────────────
class SessionRequest(BaseModel):
    session_id: str
    language: str = "en"

@app.post("/summarize")
async def summarize(req: SessionRequest):
    session = get_session(req.session_id)
    if not session:
        raise HTTPException(404, "Session not found.")

    context = "\n\n".join(session["chunks"][:12])
    prompt = f"""Read the following document excerpts and produce a concise executive summary.
Return EXACTLY 3 bullet points (start each with "• "), each 1-2 sentences max.
Be specific and informative, not generic.

CRITICAL INSTRUCTION: You MUST translate and write the 3 bullet points exclusively in the language code: '{req.language}'.

DOCUMENT: {session['filename']}

CONTENT:
{context}
"""
    try:
        summary = generate_text(prompt)
        return {"summary": summary}
    except Exception as e:
        raise HTTPException(500, f"Summarization failed: {str(e)}")


# ── POST /suggest-questions ───────────────────────────────────────
@app.post("/suggest-questions")
async def suggest_questions(req: SessionRequest):
    session = get_session(req.session_id)
    if not session:
        raise HTTPException(404, "Session not found.")

    context = "\n\n".join(session["chunks"][:8])
    prompt = f"""Based on the following document, generate exactly 5 specific, insightful questions
that a reader would genuinely want to ask about this content.
Return ONLY the questions, one per line, no numbering or bullets.
Make them specific to this document's actual content.

CRITICAL INSTRUCTION: You MUST translate and write the 5 questions exclusively in the language code: '{req.language}'.

DOCUMENT: {session['filename']}

CONTENT:
{context}
"""
    try:
        result = generate_text(prompt)
        questions = [q.strip() for q in result.split("\n") if q.strip()][:5]
        return {"questions": questions}
    except Exception as e:
        raise HTTPException(500, f"Question generation failed: {str(e)}")


# ── POST /export-chat ─────────────────────────────────────────────
class ExportRequest(BaseModel):
    session_id: str
    history: list = []

@app.post("/export-chat")
async def export_chat(req: ExportRequest):
    session = get_session(req.session_id)
    filename = session["filename"] if session else "document.pdf"

    lines = [
        "# AskDoc AI — Chat Export",
        f"**Document:** {filename}",
        f"**Exported at:** {datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
        f"**AI Provider:** {ACTIVE_PROVIDER.title()}",
        "",
        "---",
        "",
    ]
    for msg in req.history:
        role = "**You**" if msg.get("role") == "user" else "**AskDoc AI**"
        lines.append(f"{role}\n\n{msg.get('content', '')}\n\n---\n")

    return {"markdown": "\n".join(lines)}


# ── GET /health ───────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "version": "2.0.0",
        "providers": {
            "gemini": GEMINI_AVAILABLE,
            "groq": GROQ_AVAILABLE,
            "openai": OPENAI_AVAILABLE,
            "active": ACTIVE_PROVIDER,
        }
    }


@app.get("/")
async def root():
    return {
        "message": "AskDoc AI Backend v2.0 — Frontend at http://localhost:3000",
        "active_provider": ACTIVE_PROVIDER,
    }
