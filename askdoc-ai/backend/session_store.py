import os
import json
import uuid
from typing import Dict, List, Any

# Simple persistent storage using a directory of JSON files
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SESSIONS_DIR = os.path.join(BASE_DIR, "sessions")
os.makedirs(SESSIONS_DIR, exist_ok=True)

def _get_path(session_id: str) -> str:
    return os.path.join(SESSIONS_DIR, f"{session_id}.json")

def create_session() -> str:
    session_id = str(uuid.uuid4())
    save_session(session_id, {})
    return session_id

def get_session(session_id: str) -> Any:
    path = _get_path(session_id)
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading session {session_id}: {e}")
            return None
    return None

def save_session(session_id: str, data: Any):
    try:
        with open(_get_path(session_id), "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Error saving session {session_id}: {e}")

def delete_session(session_id: str):
    path = _get_path(session_id)
    if os.path.exists(path):
        try:
            os.remove(path)
            return True
        except:
            return False
    return False

def rename_session(session_id: str, new_filename: str):
    session = get_session(session_id)
    if session:
        # We rename the primary filename display, not the physical file ID
        session["filename"] = new_filename
        if "filenames" in session and len(session["filenames"]) > 0:
            session["filenames"][0] = new_filename
        save_session(session_id, session)
        return True
    return False
