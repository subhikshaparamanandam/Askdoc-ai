import sys
import os

# Add the backend directory to the sys.path so it can find its direct imports
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

# Import the FastAPI app instance from backend/main.py
from main import app
