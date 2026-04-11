from google import genai
import numpy as np
from dotenv import load_dotenv
from typing import List
import os

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Discover available embedding models and pick the best one
def _get_embed_model():
    try:
        models = client.models.list()
        available = [
            m.name for m in models
            if m.supported_actions and "embed_content" in [a.lower() for a in m.supported_actions]
        ]
        # Prefer text-embedding-004, then embedding-001
        for preferred in ["models/text-embedding-004", "models/embedding-001"]:
            if preferred in available:
                return preferred
        if available:
            return available[0]
    except Exception as e:
        print(f"Error listing models: {e}")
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
    """Embed a list of strings."""
    try:
        res = client.models.embed_content(
            model=EMBED_MODEL,
            contents=texts,
            config={"task_type": "RETRIEVAL_DOCUMENT"}
        )
        return [e.values for e in res.embeddings]
    except Exception as e:
        print(f"Embedding failed: {e}")
        # Individual fallback if batch fails
        embeddings = []
        for text in texts:
            r = client.models.embed_content(
                model=EMBED_MODEL,
                contents=text,
                config={"task_type": "RETRIEVAL_DOCUMENT"}
            )
            embeddings.append(r.embeddings[0].values)
        return embeddings

def embed_query(query: str) -> List[float]:
    """Embed a single search query."""
    res = client.models.embed_content(
        model=EMBED_MODEL,
        contents=query,
        config={"task_type": "RETRIEVAL_QUERY"}
    )
    return res.embeddings[0].values

def top_k_chunks(query_embedding: List[float],
                  chunk_embeddings: List[List[float]],
                  chunks: List[str],
                  k: int = 5) -> List[str]:
    """Return the k most similar chunks by cosine similarity."""
    scores = [_safe_cosine(query_embedding, emb) for emb in chunk_embeddings]
    top_indices = np.argsort(scores)[::-1][:k]
    return [chunks[i] for i in top_indices]
