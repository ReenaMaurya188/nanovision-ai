import os
import uuid
from pathlib import Path

# Base directory for uploads
UPLOAD_DIR = Path(os.path.dirname(__file__)).parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

def save_upload_file(file_bytes: bytes, filename: str) -> str:
    """
    Saves uploaded file bytes to disk and returns a unique file_id.
    """
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(filename)[1]
    safe_filename = f"{file_id}{ext}"
    
    file_path = UPLOAD_DIR / safe_filename
    
    with open(file_path, "wb") as f:
        f.write(file_bytes)
        
    return file_id

def get_file_path(file_id: str) -> Path:
    """
    Returns the file path for a given file_id.
    Raises FileNotFoundError if it doesn't exist.
    """
    # Look for any file starting with file_id in the uploads folder
    for file_path in UPLOAD_DIR.glob(f"{file_id}.*"):
        return file_path
    raise FileNotFoundError(f"File with ID {file_id} not found.")

def get_file_bytes(file_id: str) -> bytes:
    """
    Reads the file bytes for a given file_id.
    """
    file_path = get_file_path(file_id)
    with open(file_path, "rb") as f:
        return f.read()

def cleanup_old_files():
    """
    Optional: utility to clean up old files if they accumulate.
    (Can be called by a background task)
    """
    pass
