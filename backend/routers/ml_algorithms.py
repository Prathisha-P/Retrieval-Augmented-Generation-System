"""
ML Algorithms API Router
Exposes all 10 ML algorithms as REST endpoints
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.ml_algorithms import (
    tfidf_ranker, bm25_ranker, kmeans_clusterer,
    nb_classifier, cosine_sim, pca_reducer,
    logreg_relevance, rf_scorer, textrank_summarizer,
    hybrid_ranker, TFIDFRanker, BM25Ranker
)

router = APIRouter()


# ── REQUEST MODELS ──────────────────────────────────────────
class QueryDocsRequest(BaseModel):
    query: str
    documents: List[str]

class ClusterRequest(BaseModel):
    documents: List[str]
    k: int = 5

class IntentRequest(BaseModel):
    query: str

class SimilarityRequest(BaseModel):
    vec_a: List[float]
    vec_b: List[float]

class RelevanceRequest(BaseModel):
    query: str
    chunk: str

class SummarizeRequest(BaseModel):
    text: str
    top_k: int = 3

class HybridRequest(BaseModel):
    query: str
    documents: List[str]


# ── ALGORITHM 1: TF-IDF ─────────────────────────────────────
@router.post("/tfidf")
async def tfidf_rank(req: QueryDocsRequest):
    """TF-IDF keyword-based document ranking"""
    try:
        ranker = TFIDFRanker()
        ranker.fit(req.documents)
        ranked = ranker.rank(req.query, req.documents)
        return {
            "algorithm": "TF-IDF",
            "description": "Term Frequency × Inverse Document Frequency ranking",
            "query": req.query,
            "results": [
                {"rank": i+1, "index": idx, "score": score,
                 "preview": req.documents[idx][:120] + "..."}
                for i, (idx, score) in enumerate(ranked[:5])
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 2: BM25 ───────────────────────────────────────
@router.post("/bm25")
async def bm25_rank(req: QueryDocsRequest):
    """BM25 probabilistic relevance ranking"""
    try:
        ranker = BM25Ranker()
        ranker.fit(req.documents)
        ranked = ranker.rank(req.query)
        return {
            "algorithm": "BM25 (Okapi BM25)",
            "description": "Probabilistic ranking with length normalization (k1=1.5, b=0.75)",
            "query": req.query,
            "results": [
                {"rank": i+1, "index": idx, "score": score,
                 "preview": req.documents[idx][:120] + "..."}
                for i, (idx, score) in enumerate(ranked[:5])
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 3: K-MEANS ────────────────────────────────────
@router.post("/kmeans")
async def kmeans_cluster(req: ClusterRequest):
    """K-Means clustering of documents"""
    try:
        from services.vector_store import vector_store
        embeddings = [vector_store.embed_text(doc) for doc in req.documents[:20]]
        from services.ml_algorithms import KMeansClusterer
        clusterer = KMeansClusterer(k=min(req.k, len(req.documents)))
        labels = clusterer.fit(embeddings)
        clusters = {}
        for i, label in enumerate(labels):
            clusters.setdefault(str(label), []).append({
                "index": i,
                "preview": req.documents[i][:100] + "..."
            })
        return {
            "algorithm": "K-Means Clustering",
            "description": f"Grouped {len(req.documents)} documents into {req.k} topic clusters",
            "k": req.k,
            "clusters": clusters
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 4: NAIVE BAYES ────────────────────────────────
@router.post("/naive-bayes")
async def intent_classify(req: IntentRequest):
    """Naive Bayes query intent classification"""
    try:
        intent, confidence = nb_classifier.predict(req.query)
        all_intents = {}
        for cls in nb_classifier.classes:
            score = nb_classifier.class_probs[cls]
            for w in req.query.lower().split():
                score += nb_classifier.word_probs[cls].get(w, nb_classifier.word_probs[cls]['__default__'])
            all_intents[cls] = round(score, 3)
        return {
            "algorithm": "Naive Bayes Classifier",
            "description": "Multinomial Naive Bayes for query intent detection",
            "query": req.query,
            "predicted_intent": intent,
            "confidence": confidence,
            "all_scores": all_intents
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 5: COSINE SIMILARITY ──────────────────────────
@router.post("/cosine-similarity")
async def cosine_similarity(req: SimilarityRequest):
    """Cosine similarity between two vectors"""
    try:
        score = cosine_sim.score(req.vec_a, req.vec_b)
        return {
            "algorithm": "Cosine Similarity",
            "description": "Measures angle between two vectors: (A·B)/(|A||B|)",
            "score": score,
            "interpretation": (
                "Identical" if score > 0.95 else
                "Very Similar" if score > 0.8 else
                "Similar" if score > 0.6 else
                "Somewhat Related" if score > 0.4 else
                "Unrelated"
            )
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 6: PCA ────────────────────────────────────────
@router.post("/pca")
async def pca_reduce(req: ClusterRequest):
    """PCA dimensionality reduction for visualization"""
    try:
        from services.vector_store import vector_store
        embeddings = [vector_store.embed_text(doc) for doc in req.documents[:15]]
        from services.ml_algorithms import PCAReducer
        reducer = PCAReducer(n_components=2)
        reduced = reducer.fit_transform(embeddings)
        return {
            "algorithm": "PCA (Principal Component Analysis)",
            "description": f"Reduced {len(embeddings[0]) if embeddings else 384}D embeddings to 2D",
            "original_dimensions": len(embeddings[0]) if embeddings else 384,
            "reduced_dimensions": 2,
            "points": [{"x": round(p[0], 4), "y": round(p[1], 4),
                        "label": req.documents[i][:40]}
                       for i, p in enumerate(reduced)]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 7: LOGISTIC REGRESSION ───────────────────────
@router.post("/logistic-regression")
async def relevance_check(req: RelevanceRequest):
    """Logistic Regression relevance binary classification"""
    try:
        label, prob = logreg_relevance.predict(req.query, req.chunk)
        return {
            "algorithm": "Logistic Regression",
            "description": "Binary relevance classifier: is this chunk relevant to the query?",
            "query": req.query,
            "chunk_preview": req.chunk[:100] + "...",
            "is_relevant": bool(label),
            "relevance_probability": prob,
            "decision": "✅ Relevant" if label == 1 else "❌ Not Relevant"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 8: RANDOM FOREST ──────────────────────────────
@router.post("/random-forest")
async def chunk_quality(req: QueryDocsRequest):
    """Random Forest chunk quality scoring"""
    try:
        scored = [(i, rf_scorer.score(doc), doc) for i, doc in enumerate(req.documents)]
        scored.sort(key=lambda x: x[1], reverse=True)
        return {
            "algorithm": "Random Forest",
            "description": "Ensemble of decision trees scoring chunk quality",
            "n_trees": rf_scorer.n_trees,
            "results": [
                {"rank": i+1, "index": idx, "quality_score": score,
                 "preview": doc[:100] + "..."}
                for i, (idx, score, doc) in enumerate(scored[:5])
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 9: TEXTRANK ───────────────────────────────────
@router.post("/textrank")
async def summarize(req: SummarizeRequest):
    """TextRank graph-based extractive summarization"""
    try:
        summary = textrank_summarizer.summarize(req.text, top_k=req.top_k)
        compression = round(len(summary) / max(len(req.text), 1) * 100, 1)
        return {
            "algorithm": "TextRank (PageRank for text)",
            "description": "Graph-based extractive summarization",
            "original_length": len(req.text),
            "summary_length": len(summary),
            "compression_ratio": f"{compression}%",
            "summary": summary
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── ALGORITHM 10: HYBRID RANKER ─────────────────────────────
@router.post("/hybrid-rank")
async def hybrid_rank(req: HybridRequest):
    """Hybrid ensemble of all algorithms"""
    try:
        from services.vector_store import vector_store
        query_emb = vector_store.embed_text(req.query)
        doc_embs = [vector_store.embed_text(d) for d in req.documents[:10]]
        results = hybrid_ranker.rank(req.query, req.documents, doc_embs, query_emb)
        return {
            "algorithm": "Hybrid Ensemble Ranker",
            "description": "Weighted combination: TF-IDF(25%) + BM25(25%) + Cosine(25%) + LogReg(15%) + RF(10%)",
            "query": req.query,
            "results": [
                {
                    "rank": i+1,
                    "final_score": r["final_score"],
                    "preview": r["content"][:120] + "...",
                    "breakdown": r["scores"]
                }
                for i, r in enumerate(results[:5])
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── OVERVIEW ─────────────────────────────────────────────────
@router.get("/overview")
async def algorithms_overview():
    """List all ML algorithms used in this project"""
    return {
        "project": "NEXUS RAG — ML Algorithms",
        "total_algorithms": 10,
        "algorithms": [
            {"id": 1, "name": "TF-IDF", "type": "Statistical NLP", "endpoint": "/api/ml/tfidf"},
            {"id": 2, "name": "BM25", "type": "Probabilistic Ranking", "endpoint": "/api/ml/bm25"},
            {"id": 3, "name": "K-Means Clustering", "type": "Unsupervised Learning", "endpoint": "/api/ml/kmeans"},
            {"id": 4, "name": "Naive Bayes", "type": "Supervised Classification", "endpoint": "/api/ml/naive-bayes"},
            {"id": 5, "name": "Cosine Similarity", "type": "Linear Algebra / NLP", "endpoint": "/api/ml/cosine-similarity"},
            {"id": 6, "name": "PCA", "type": "Dimensionality Reduction", "endpoint": "/api/ml/pca"},
            {"id": 7, "name": "Logistic Regression", "type": "Supervised Classification", "endpoint": "/api/ml/logistic-regression"},
            {"id": 8, "name": "Random Forest", "type": "Ensemble Learning", "endpoint": "/api/ml/random-forest"},
            {"id": 9, "name": "TextRank", "type": "Graph-based NLP", "endpoint": "/api/ml/textrank"},
            {"id": 10, "name": "Hybrid Ensemble", "type": "Meta-learning", "endpoint": "/api/ml/hybrid-rank"},
        ]
    }
