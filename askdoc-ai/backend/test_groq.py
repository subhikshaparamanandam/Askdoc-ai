import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv(override=True)
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

try:
    messages = [
        {"role": "system", "content": "You are a helpful AI."},
        {"role": "user", "content": "Hello"}
    ]
    stream = groq_client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=messages,
        max_tokens=50,
        stream=True
    )
    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            print(delta, end="")
    print("\nSUCCESS")
except Exception as e:
    print("\nERROR:", e)
