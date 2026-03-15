from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import List
import os, json
from config import settings
from services.document_processor import DocumentProcessor
from services.vector_store import vector_store

router = APIRouter()
processor = DocumentProcessor(settings.chunk_size, settings.chunk_overlap)
REGISTRY_PATH = "./data/documents.json"

def load_registry():
    if os.path.exists(REGISTRY_PATH):
        with open(REGISTRY_PATH) as f:
            return json.load(f)
    return []

def save_registry(docs):
    os.makedirs("./data", exist_ok=True)
    with open(REGISTRY_PATH, "w") as f:
        json.dump(docs, f, indent=2)

class DocumentInfo(BaseModel):
    doc_id: str
    filename: str
    file_size: int
    pages: int
    chunks: int
    status: str

@router.post("/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    results = []
    registry = load_registry()
    for file in files:
        ext = file.filename.split(".")[-1].lower()
        if ext not in settings.allowed_ext_list:
            results.append({"filename": file.filename, "status": "error", "message": f"Unsupported: .{ext}"})
            continue
        content = await file.read()
        if len(content) / 1024 / 1024 > settings.max_file_size_mb:
            results.append({"filename": file.filename, "status": "error", "message": "File too large"})
            continue
        save_path = os.path.join(settings.upload_dir, file.filename)
        with open(save_path, "wb") as f:
            f.write(content)
        try:
            chunks = processor.process_file(save_path, file.filename)
            added = vector_store.add_chunks(chunks)
            entry = {
                "doc_id": chunks[0].doc_id if chunks else "unknown",
                "filename": file.filename,
                "file_size": len(content),
                "pages": max((c.page_number for c in chunks), default=1),
                "chunks": added,
                "status": "indexed"
            }
            registry = [d for d in registry if d["filename"] != file.filename]
            registry.append(entry)
            results.append({**entry, "message": f"Indexed {added} chunks"})
        except Exception as e:
            results.append({"filename": file.filename, "status": "error", "message": str(e)})
    save_registry(registry)
    return {"uploaded": len(results), "results": results}

@router.get("/", response_model=List[DocumentInfo])
async def list_documents():
    return load_registry()

@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    registry = load_registry()
    doc = next((d for d in registry if d["doc_id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    vector_store.delete_document(doc_id)
    path = os.path.join(settings.upload_dir, doc["filename"])
    if os.path.exists(path):
        os.remove(path)
    save_registry([d for d in registry if d["doc_id"] != doc_id])
    return {"deleted": doc_id}

@router.get("/stats")
async def stats():
    return vector_store.get_stats()
