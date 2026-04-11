from google import genai
import os
from dotenv import load_dotenv

# Load key from .env
load_dotenv('d:/Askdoc-ai/askdoc-ai/backend/.env')
API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=API_KEY)

print(f"Key loaded: {API_KEY[:8]}...")
print("\nListing models...")
try:
    models = client.models.list()
    found = False
    for m in models:
        found = True
        if "embed" in m.name.lower():
            print(f"  {m.name} → {m.supported_actions}")
    if not found:
        print("No models found.")
except Exception as e:
    print(f"FAILED: {e}")
