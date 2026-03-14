import google.generativeai as genai
import numpy as np
from dotenv import load_dotenv
from typing import List
import os

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# Discover available embedding models and pick the best one
def _get_embed_model():
    try:
        models = [
            m.name for m in genai.list_models()
            if "embedContent" in m.supported_generation_methods
        ]
        # Prefer text-embedding-004, then gemini-embedding variants
        for preferred in ["models/text-embedding-004", "models/embedding-001"]:
            if preferred in models:
                return preferred
        # Fall back to first available embedding model
        if models:
            return models[0]
    except Exception:
        pass
    return "models/text-embedding-004"

EMBED_MODEL = _get_embed_model()
print(f"Using embedding model: {EMBED_MODEL}")

def _safe_cosine(a, b):
    """Cosine similarity that handles zero vectors."""
    try:
        from scipy.spatial.distance import cosine as scipy_cosine
        return 1 - scipy_cosine(a, b)
    except Exception:
        return 0.0

def embed_texts(texts: List[str]) -> List[List[float]]:
    """Embed a list of strings one-by-one for API compatibility."""
    embeddings = []
    for text in texts:
        result = genai.embed_content(
            model=EMBED_MODEL,
            content=text,
            task_type="retrieval_document"
        )
        embeddings.append(result["embedding"])
    return embeddings

def embed_query(query: str) -> List[float]:
    """Embed a single search query."""
    result = genai.embed_content(
        model=EMBED_MODEL,
        content=query,
        task_type="retrieval_query"
    )
    return result["embedding"]

def top_k_chunks(query_embedding: List[float],
                  chunk_embeddings: List[List[float]],
                  chunks: List[str],
                  k: int = 5) -> List[str]:
    """Return the k most similar chunks by cosine similarity."""
    scores = [_safe_cosine(query_embedding, emb) for emb in chunk_embeddings]
    top_indices = np.argsort(scores)[::-1][:k]
    return [chunks[i] for i in top_indices]
