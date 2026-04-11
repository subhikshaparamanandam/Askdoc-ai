import streamlit as st
import os
import json
import datetime
import time
import uuid
import numpy as np
from typing import List, Optional, Tuple
from dotenv import load_dotenv
from google import genai
from duckduckgo_search import DDGS
import io

# Import your existing PDF processing logic
try:
    from backend.pdf_processor import extract_text, chunk_text
except ImportError:
    # Fallback to direct implementation if import fails
    import fitz # PyMuPDF
    
    def extract_text(file_bytes: bytes) -> Tuple[str, int]:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        pages = []
        gemini_client = None
        if os.getenv("GEMINI_API_KEY"):
            try:
                gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
            except: pass

        for page in doc:
            page_text = page.get_text().strip()
            if gemini_client:
                for img in page.get_images(full=True):
                    try:
                        xref = img[0]
                        base_image = doc.extract_image(xref)
                        image_bytes = base_image["image"]
                        ext = base_image["ext"]
                        mime_type = f"image/{ext if ext != 'jpeg' else 'jpeg'}"
                        res = gemini_client.models.generate_content(
                            model="gemini-1.5-flash",
                            contents=[
                                "Describe the contents of this image in detail so it can be indexed and searched by text.",
                                {"mime_type": mime_type, "data": image_bytes}
                            ]
                        )
                        if res.text: page_text += f"\n\n[IMAGE DESCRIPTION: {res.text.strip()}]\n"
                    except: pass
            if page_text: pages.append(page_text)
        return "\n\n".join(pages), len(doc)

    def chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> List[str]:
        words = text.split()
        chunks = []
        start = 0
        while start < len(words):
            end = min(start + chunk_size, len(words))
            chunk = " ".join(words[start:end])
            if chunk.strip(): chunks.append(chunk)
            if end == len(words): break
            start += chunk_size - overlap
        return chunks

# ─────────────────────────────────────────────────────────────────
# Setup & Configuration
# ─────────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="AskDoc AI — Chat with PDFs",
    page_icon="📄",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Look for .env in the backend directory
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend", ".env"))

# API Keys
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_API_KEY   = os.getenv("GROQ_API_KEY", "")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

# Initialize Gemini Client
gemini_client = None
if GEMINI_API_KEY:
    try:
        gemini_client = genai.Client(api_key=GEMINI_API_KEY)
    except Exception as e:
        st.error(f"Failed to initialize Gemini Client: {e}")

# Custom Styling (Premium Aesthetic)
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Outfit:wght@400;700&display=swap');

    :root {
        --primary-gradient: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
        --glass-bg: rgba(255, 255, 255, 0.05);
        --glass-border: rgba(255, 255, 255, 0.1);
    }

    .main {
        background: #0f172a;
        color: #f8fafc;
        font-family: 'Inter', sans-serif;
    }

    h1, h2, h3 {
        font-family: 'Outfit', sans-serif;
        font-weight: 700;
        background: var(--primary-gradient);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }

    .stButton>button {
        background: var(--primary-gradient);
        color: white;
        border: none;
        border-radius: 8px;
        padding: 0.5rem 1rem;
        font-weight: 600;
        transition: all 0.3s ease;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    }

    .stButton>button:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        opacity: 0.9;
    }

    .sidebar .sidebar-content {
        background: #1e293b;
    }
    
    .chat-bubble {
        padding: 1rem;
        border-radius: 12px;
        margin-bottom: 1rem;
        border: 1px solid var(--glass-border);
    }
    
    .user-bubble {
        background: rgba(99, 102, 241, 0.1);
        align-self: flex-end;
    }
    
    .ai-bubble {
        background: rgba(255, 255, 255, 0.03);
        align-self: flex-start;
    }

    /* Glassmorphism sidebar elements */
    [data-testid="stSidebar"] {
        background-color: #0f172a;
        border-right: 1px solid var(--glass-border);
    }
    
    /* Scrollbar Styling */
    ::-webkit-scrollbar {
        width: 8px;
    }
    ::-webkit-scrollbar-track {
        background: #0f172a;
    }
    ::-webkit-scrollbar-thumb {
        background: #334155;
        border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
        background: #475569;
    }
</style>
""", unsafe_allow_html=True)

# ─────────────────────────────────────────────────────────────────
# Session State Initialization
# ─────────────────────────────────────────────────────────────────
if "session_id" not in st.session_state:
    st.session_state.session_id = str(uuid.uuid4())
if "messages" not in st.session_state:
    st.session_state.messages = []
if "doc_data" not in st.session_state:
    st.session_state.doc_data = None
if "processing" not in st.session_state:
    st.session_state.processing = False
if "summary" not in st.session_state:
    st.session_state.summary = None
if "suggestions" not in st.session_state:
    st.session_state.suggestions = []

# ─────────────────────────────────────────────────────────────────
# AI Logic Helper Functions
# ─────────────────────────────────────────────────────────────────

def get_embedding_model():
    """Dynamically discover all available embedding models."""
    if not gemini_client: return "models/text-embedding-004"
    try:
        models = gemini_client.models.list()
        available = [
            m.name for m in models
            if m.supported_actions and "embed_content" in [a.lower() for a in m.supported_actions]
        ]
        
        if available:
            # Prefer 004, then 001
            for pref in ["models/text-embedding-004", "models/embedding-001"]:
                if pref in available:
                    return pref
            return available[0]
    except Exception as e:
        print(f"⚠️ Could not list models: {e}")
    
    return "models/text-embedding-004"

def embed_texts(texts: List[str]) -> List[List[float]]:
    """Generate embeddings using the modern SDK."""
    if not gemini_client: return []
    try:
        model_name = get_embedding_model()
        res = gemini_client.models.embed_content(
            model=model_name,
            contents=texts,
            config={"task_type": "RETRIEVAL_DOCUMENT"}
        )
        return [e.values for e in res.embeddings]
    except Exception as e:
        st.error(f"❌ AI Embedding Failed: {e}")
        return []

def embed_query(query: str) -> List[float]:
    if not gemini_client: return []
    model = get_embedding_model()
    res = gemini_client.models.embed_content(
        model=model,
        contents=query,
        config={"task_type": "RETRIEVAL_QUERY"}
    )
    return res.embeddings[0].values

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def get_top_k(query_emb, chunk_embs, chunks, k=5):
    scores = [cosine_similarity(query_emb, emb) for emb in chunk_embs]
    top_indices = np.argsort(scores)[::-1][:k]
    return [chunks[i] for i in top_indices]

def generate_text(prompt, system="", provider="auto"):
    if (provider == "auto" or provider == "gemini") and gemini_client:
        try:
            res = gemini_client.models.generate_content(
                model="gemini-1.5-flash",
                contents=prompt,
                config={"system_instruction": system or None}
            )
            return res.text.strip()
        except Exception as e:
            print(f"Gemini generation error: {e}")
    return "Failed to generate content."

# ─────────────────────────────────────────────────────────────────
# Sidebar
# ─────────────────────────────────────────────────────────────────
with st.sidebar:
    st.title("🚀 AskDoc AI")
    st.write("v2.0 — Streamlit Edition")
    st.divider()
    
    st.subheader("📁 Upload Documents")
    uploaded_files = st.file_uploader("Drop PDFs here", type="pdf", accept_multiple_files=True)
    
    if uploaded_files and (not st.session_state.doc_data or st.sidebar.button("Re-process Files")):
        with st.spinner("Analyzing documents..."):
            all_chunks = []
            filenames = []
            total_text = ""
            total_pages = 0
            
            for file in uploaded_files:
                bytes_data = file.read()
                text, pages = extract_text(bytes_data)
                file_chunks = chunk_text(text)
                named_chunks = [f"[Source: {file.name}]\n" + c for c in file_chunks]
                all_chunks.extend(named_chunks)
                filenames.append(file.name)
                total_text += text
                total_pages += pages
            
            embeddings = embed_texts(all_chunks)
            st.session_state.doc_data = {
                "filenames": filenames,
                "chunks": all_chunks,
                "embeddings": embeddings,
                "pages": total_pages,
                "words": len(total_text.split())
            }
            st.success(f"Processed {len(filenames)} files.")

    if st.session_state.doc_data:
        st.divider()
        st.subheader("📊 Document Info")
        st.info(f"📄 Files: {', '.join(st.session_state.doc_data['filenames'])}")
        st.write(f"🔢 Pages: {st.session_state.doc_data['pages']}")
        st.write(f"🧩 Chunks: {len(st.session_state.doc_data['chunks'])}")
        
        col1, col2 = st.columns(2)
        if col1.button("✨ Summarize"):
            context = "\n\n".join(st.session_state.doc_data["chunks"][:10])
            prompt = f"Summarize this document in 3 impactful bullet points. DOCUMENT: {st.session_state.doc_data['filenames'][0]}\n\nCONTENT:\n{context}"
            st.session_state.summary = generate_text(prompt)
        
        if col2.button("❓ Suggestions"):
            context = "\n\n".join(st.session_state.doc_data["chunks"][:8])
            prompt = f"Suggest 5 insightful questions based on this content. CONTENT:\n{context}"
            res = generate_text(prompt)
            st.session_state.suggestions = [q.strip() for q in res.split("\n") if q.strip()][:5]

    st.divider()
    st.subheader("⚙️ Settings")
    
    # Debug Info (Expandable)
    with st.expander("🛠️ API Debug Info"):
        dotenv_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend", ".env")
        st.write(f"📂 **.env path:** `{dotenv_path}`")
        st.write(f"✅ **.env found:** `{os.path.exists(dotenv_path)}`")
        st.write(f"🔑 **Key loaded:** `{GEMINI_API_KEY[:6]}...{GEMINI_API_KEY[-4:] if len(GEMINI_API_KEY) > 10 else ''}`")
        st.write(f"📏 **Length:** `{len(GEMINI_API_KEY)}`")

    provider = st.selectbox("AI Provider", ["Gemini (Primary)", "Groq (Fallback)", "OpenAI (Fallback)"], index=0)
    language = st.selectbox("Response Language", ["English", "Spanish", "French", "German", "Hindi", "Japanese"], index=0)
    
    if st.button("🗑️ Clear Chat"):
        st.session_state.messages = []
        st.session_state.summary = None
        st.session_state.suggestions = []
        st.rerun()

# ─────────────────────────────────────────────────────────────────
# Main Interface
# ─────────────────────────────────────────────────────────────────
st.header("Chat with your Documents")

if st.session_state.summary:
    st.markdown(f"""
    <div style="background: rgba(99, 102, 241, 0.05); padding: 1.5rem; border-radius: 12px; border: 1px solid rgba(99, 102, 241, 0.2); margin-bottom: 2rem;">
        <h3 style="margin-top:0; font-size: 1.2rem;">Executive Summary</h3>
        {st.session_state.summary}
    </div>
    """, unsafe_allow_html=True)

if st.session_state.suggestions:
    st.write("💡 **Try asking:**")
    cols = st.columns(len(st.session_state.suggestions))
    for i, q in enumerate(st.session_state.suggestions):
        if cols[i].button(q[:30] + "...", key=f"sug_{i}"):
            st.session_state.messages.append({"role": "user", "content": q})
            # Trigger chat logic...

# Display Chat History
for message in st.session_state.messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])

# Chat Input
if prompt := st.chat_input("Ask anything about your documents..."):
    if not st.session_state.doc_data:
        st.warning("Please upload a PDF first!")
    else:
        st.session_state.messages.append({"role": "user", "content": prompt})
        with st.chat_message("user"):
            st.markdown(prompt)

        with st.chat_message("assistant"):
            message_placeholder = st.empty()
            full_response = ""
            
            # RAG Logic
            query_emb = embed_query(prompt)
            top_chunks = get_top_k(query_emb, st.session_state.doc_data["embeddings"], st.session_state.doc_data["chunks"])
            context = "\n\n---\n\n".join(top_chunks)
            
            # Web Search Fallback (Simple check)
            # For brevity, we'll keep it simple, but you can integrate DDGS here
            
            sys_prompt = f"You are AskDoc AI. Use the context to answer. Language: {language}.\n\nCONTEXT:\n{context}"
            
            # Streaming Simulation with Gemini
            try:
                if not gemini_client:
                    st.error("Gemini is not configured.")
                else:
                    # Format history for Gemini
                    history = []
                    for m in st.session_state.messages[:-1]:
                        role = "model" if m["role"] == "assistant" else "user"
                        history.append({"role": role, "parts": [{"text": m["content"]}]})
                    
                    chat = gemini_client.chats.create(
                        model="gemini-1.5-flash",
                        config={"system_instruction": sys_prompt},
                        history=history
                    )
                    
                    for chunk in chat.send_message_stream(prompt):
                        if chunk.text:
                            full_response += chunk.text
                            message_placeholder.markdown(full_response + "▌")
                    message_placeholder.markdown(full_response)
                    
                    st.session_state.messages.append({"role": "assistant", "content": full_response})
            except Exception as e:
                st.error(f"Error: {e}")

# ─────────────────────────────────────────────────────────────────
# Export Chat
# ─────────────────────────────────────────────────────────────────
if st.session_state.messages:
    export_lines = ["# AskDoc AI Export", f"Date: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}", "---"]
    for m in st.session_state.messages:
        role = "User" if m["role"] == "user" else "AI"
        export_lines.append(f"### {role}\n{m['content']}\n")
    
    st.download_button(
        label="📥 Export Chat (Markdown)",
        data="\n".join(export_lines),
        file_name=f"chat_export_{st.session_state.session_id[:8]}.md",
        mime="text/markdown"
    )
