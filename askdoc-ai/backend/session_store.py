from typing import Dict, List, Any
import uuid

# Key: session_id (str)
# Value: { "filename": str, "chunks": List[str], "embeddings": List[List[float]], "page_count": int }
sessions: Dict[str, Any] = {}

def create_session() -> str:
    session_id = str(uuid.uuid4())
    sessions[session_id] = {}
    return session_id

def get_session(session_id: str) -> Any:
    return sessions.get(session_id)

def save_session(session_id: str, data: Any):
    sessions[session_id] = data
