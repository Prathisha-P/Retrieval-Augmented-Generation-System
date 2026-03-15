from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
from routers import chat, documents, search, ml_algorithms, ml_metrics, prediction_tracker

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 NEXUS RAG starting — 100% Free Edition")
    print("✅ Groq LLaMA3       — Free LLM")
    print("✅ Sentence-Transformers — Free local embeddings")
    print("✅ ChromaDB          — Free local vector store")
    print("✅ DuckDuckGo        — Free web search")
    print("✅ 10 ML Algorithms  — TF-IDF, BM25, KMeans, NaiveBayes, Cosine, PCA, LogReg, RF, TextRank, Hybrid")
    yield
    print("🛑 NEXUS shutting down...")

app = FastAPI(
    title="NEXUS RAG API — Complete Edition",
    description="100% free RAG + 10 ML Algorithms + Web Search + Graphs",
    version="3.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router,          prefix="/api/chat",    tags=["Chat"])
app.include_router(documents.router,     prefix="/api/documents", tags=["Documents"])
app.include_router(search.router,        prefix="/api/search",  tags=["Search"])
app.include_router(ml_algorithms.router, prefix="/api/ml",      tags=["ML Algorithms"])
app.include_router(ml_metrics.router,         prefix="/api/metrics",     tags=["ML Metrics"])
app.include_router(prediction_tracker.router, prefix="/api/predictions", tags=["Prediction Tracker"])

@app.get("/")
async def root():
    return {
        "system": "NEXUS RAG — Complete Free Edition",
        "version": "3.0.0",
        "llm": "Groq LLaMA3 (free)",
        "embeddings": "sentence-transformers all-MiniLM-L6-v2 (local)",
        "vector_db": "ChromaDB (local)",
        "web_search": "DuckDuckGo (free)",
        "ml_algorithms": 10,
        "api_docs": "/docs"
    }

@app.get("/health")
async def health():
    return {"status": "healthy", "version": "3.0.0"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

# Import and register prediction tracker
from routers import prediction_tracker
app.include_router(prediction_tracker.router, prefix="/api/predictions", tags=["Predictions"])
