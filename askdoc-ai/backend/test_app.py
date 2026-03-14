import requests
import json
import urllib.request
import os
import sys

# 1. Download a sample PDF
pdf_path = "sample.pdf"
if not os.path.exists(pdf_path):
    print("Downloading sample PDF...")
    try:
        urllib.request.urlretrieve("https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf", pdf_path)
        print("Downloaded dummy.pdf")
    except Exception as e:
        print("Failed to download PDF:", e)
        sys.exit(1)

# 2. Test /upload endpoint
upload_url = "http://localhost:8000/upload"
print(f"\n--- Testing POST {upload_url} ---")
with open(pdf_path, "rb") as f:
    files = {"file": getattr(f, "name", pdf_path), "file": f}
    response = requests.post(upload_url, files={"file": (pdf_path, f, "application/pdf")})

print(f"Status Code: {response.status_code}")
if response.status_code != 200:
    print(f"Error: {response.text}")
    sys.exit(1)

data = response.json()
print("Response JSON:")
print(json.dumps(data, indent=2))
session_id = data.get("session_id")
if not session_id:
    print("Error: No session_id returned")
    sys.exit(1)

# 3. Test /chat endpoint
chat_url = "http://localhost:8000/chat"
print(f"\n--- Testing POST {chat_url} ---")
payload = {
    "session_id": session_id,
    "message": "What is the content of this document?",
    "history": []
}

chat_response = requests.post(chat_url, json=payload, stream=True)
print(f"Status Code: {chat_response.status_code}")
if chat_response.status_code != 200:
    print(f"Error: {chat_response.text}")
    sys.exit(1)

print("Streaming Response: ", end="", flush=True)
for line in chat_response.iter_lines():
    if line:
        line_str = line.decode('utf-8')
        if line_str.startswith("data: "):
            payload_str = line_str[6:]
            if payload_str == "[DONE]":
                break
            try:
                chunk = json.loads(payload_str)
                print(chunk.get("text", ""), end="", flush=True)
            except json.JSONDecodeError:
                pass
print("\n\nTest completed successfully! 🎉")
