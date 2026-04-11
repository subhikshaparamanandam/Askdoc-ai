import fitz  # PyMuPDF
import io
import os
from google import genai
from typing import List, Tuple

def extract_text(file_bytes: bytes) -> Tuple[str, int]:
    """Extract full text and AI image descriptions from PDF bytes."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = []
    
    gemini_client = None
    if os.getenv("GEMINI_API_KEY") and os.getenv("GEMINI_API_KEY") != "your_gemini_key_here":
        try:
            gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
            print("👁️ Vision RAG enabled for image extraction.")
        except Exception as e:
            print("Vision setup failed:", e)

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
                    desc = res.text.strip()
                    if desc:
                        page_text += f"\n\n[IMAGE DESCRIPTION: {desc}]\n"
                except Exception as e:
                    print(f"Image extract skipped: {e}")
                    
        if page_text:
            pages.append(page_text)
            
    return "\n\n".join(pages), len(doc)

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> List[str]:
    """Split text into overlapping chunks for better RAG retrieval."""
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunk = " ".join(words[start:end])
        if chunk.strip():
            chunks.append(chunk)
        if end == len(words):
            break
        start += chunk_size - overlap
    return chunks
