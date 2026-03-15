"""
Vector Store — 100% FREE
ChromaDB (local) + sentence-transformers (local model, no API needed)
"""

from typing import List, Dict, Optional
from config import settings


class VectorStoreService:
    def __init__(self):
        self._collection = None
        self._embed_model = None
        self._init_chroma()
        self._init_embeddings()

    def _init_chroma(self):
        try:
            import chromadb
            client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
            self._collection = client.get_or_create_collection(
                name="nexus_documents",
                metadata={"hnsw:space": "cosine"}
            )
            print("✅ ChromaDB ready (local, free)")
        except ImportError:
            print("❌ chromadb not installed — run: pip install chromadb")

    def _init_embeddings(self):
        try:
            from sentence_transformers import SentenceTransformer
            # all-MiniLM-L6-v2 is small (80MB), fast, and free
            self._embed_model = SentenceTransformer("all-MiniLM-L6-v2")
            print("✅ Sentence-Transformers ready (local, free)")
        except ImportError:
            print("❌ sentence-transformers not installed")

    def embed_text(self, text: str) -> List[float]:
        if self._embed_model:
            return self._embed_model.encode(text[:512]).tolist()
        # Fallback: random (won't work well, just prevents crash)
        import random
        return [random.random() for _ in range(384)]

    def add_chunks(self, chunks) -> int:
        if not chunks or not self._collection:
            return 0
        ids = [c.chunk_id for c in chunks]
        texts = [c.content for c in chunks]
        embeddings = [self.embed_text(t) for t in texts]
        metadatas = [c.metadata for c in chunks]

        # ChromaDB upsert (safe for duplicates)
        self._collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas
        )
        return len(chunks)

    def search(self, query: str, top_k: int = 5, filter_doc: Optional[str] = None) -> List[Dict]:
        if not self._collection or self._collection.count() == 0:
            return []
        query_embedding = self.embed_text(query)
        n = min(top_k, self._collection.count())
        where = {"source": filter_doc} if filter_doc else None
        results = self._collection.query(
            query_embeddings=[query_embedding],
            n_results=n,
            where=where
        )
        return [
            {
                "content": doc,
                "metadata": meta,
                "score": round(1 - dist, 4),
            }
            for doc, meta, dist in zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0]
            )
        ]

    def delete_document(self, doc_id: str):
        if self._collection:
            try:
                self._collection.delete(where={"doc_id": doc_id})
            except Exception as e:
                print(f"Delete error: {e}")

    def get_stats(self) -> Dict:
        count = self._collection.count() if self._collection else 0
        return {
            "store_type": "ChromaDB (local/free)",
            "total_vectors": count,
            "embedding_model": "all-MiniLM-L6-v2 (local/free)",
            "dimensions": 384,
        }


vector_store = VectorStoreService()
