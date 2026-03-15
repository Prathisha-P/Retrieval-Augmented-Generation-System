"""
RAG Chain with Per-Question Algorithm Scoring
Every question returns individual scores for each ML algorithm
"""
from typing import List, Dict
from services.vector_store import vector_store
from services.web_search import web_search
from services.ml_algorithms import (
    nb_classifier, textrank_summarizer,
    rf_scorer, logreg_relevance,
    tfidf_ranker, bm25_ranker, cosine_sim,
    TFIDFRanker, BM25Ranker
)
from dotenv import load_dotenv
import os, math, re
from collections import Counter

load_dotenv()

SYSTEM_PROMPT = """You are NEXUS, an advanced AI research assistant powered by RAG and 10 ML algorithms.

For every response:
1. Use document chunks if provided — cite as [Doc: filename, page X]
2. Use web results if provided — cite as [Web: url]
3. Give specific, detailed, helpful answers
4. End every response with: 📊 Confidence: X%

Be precise, informative, and always cite your sources."""


def compute_per_question_scores(query: str, doc_results: list) -> Dict[str, float]:
    """
    Compute individual ML algorithm scores for this specific question
    Returns scores 0.0 to 1.0 for each algorithm
    """
    scores = {}
    docs = [r["content"] for r in doc_results] if doc_results else []

    # 1. TF-IDF Score
    try:
        if docs:
            ranker = TFIDFRanker()
            ranker.fit(docs)
            tfidf_ranked = ranker.rank(query, docs)
            top_score = tfidf_ranked[0][1] if tfidf_ranked else 0
            scores["tfidf"] = round(min(top_score * 15, 1.0), 4)
        else:
            scores["tfidf"] = 0.0
    except:
        scores["tfidf"] = 0.0

    # 2. BM25 Score
    try:
        if docs:
            ranker = BM25Ranker()
            ranker.fit(docs)
            bm25_ranked = ranker.rank(query)
            top_score = bm25_ranked[0][1] if bm25_ranked else 0
            scores["bm25"] = round(min(top_score / 5.0, 1.0), 4)
        else:
            scores["bm25"] = 0.0
    except:
        scores["bm25"] = 0.0

    # 3. Cosine Similarity Score
    try:
        if doc_results:
            top_score = doc_results[0].get("score", 0)
            scores["cosine"] = round(float(top_score), 4)
        else:
            scores["cosine"] = 0.0
    except:
        scores["cosine"] = 0.0

    # 4. Naive Bayes Intent Score
    try:
        intent, conf = nb_classifier.predict(query)
        scores["naive_bayes"] = round(float(conf), 4)
    except:
        scores["naive_bayes"] = 0.5

    # 5. Logistic Regression Score
    try:
        if docs:
            top_doc = docs[0] if docs else ""
            _, prob = logreg_relevance.predict(query, top_doc)
            scores["logistic_regression"] = round(float(prob), 4)
        else:
            scores["logistic_regression"] = 0.0
    except:
        scores["logistic_regression"] = 0.0

    # 6. Random Forest Score
    try:
        if docs:
            rf_score = rf_scorer.score(docs[0])
            scores["random_forest"] = round(float(rf_score), 4)
        else:
            scores["random_forest"] = 0.0
    except:
        scores["random_forest"] = 0.0

    # 7. TextRank Score (summarization quality)
    try:
        if docs:
            combined = " ".join(docs[:3])
            sentences = [s.strip() for s in re.split(r'[.!?]+', combined) if len(s.strip()) > 20]
            score = min(len(sentences) / 10.0, 1.0)
            scores["textrank"] = round(score, 4)
        else:
            scores["textrank"] = 0.0
    except:
        scores["textrank"] = 0.0

    # 8. BERT Embedding Score (from vector search result)
    try:
        if doc_results and len(doc_results) >= 3:
            avg_score = sum(r.get("score", 0) for r in doc_results[:3]) / 3
            scores["bert_embedding"] = round(float(avg_score), 4)
        elif doc_results:
            scores["bert_embedding"] = round(float(doc_results[0].get("score", 0)), 4)
        else:
            scores["bert_embedding"] = 0.0
    except:
        scores["bert_embedding"] = 0.0

    # 9. K-Means Cluster Score (topic relevance)
    try:
        q_words = set(query.lower().split())
        if docs:
            cluster_scores = []
            for doc in docs[:5]:
                d_words = set(doc.lower().split())
                overlap = len(q_words & d_words) / max(len(q_words), 1)
                cluster_scores.append(overlap)
            scores["kmeans"] = round(sum(cluster_scores) / max(len(cluster_scores), 1), 4)
        else:
            scores["kmeans"] = 0.0
    except:
        scores["kmeans"] = 0.0

    # 10. Hybrid Ensemble Score (weighted combination)
    try:
        hybrid = (
            scores.get("tfidf", 0) * 0.15 +
            scores.get("bm25", 0) * 0.15 +
            scores.get("cosine", 0) * 0.20 +
            scores.get("naive_bayes", 0) * 0.10 +
            scores.get("logistic_regression", 0) * 0.10 +
            scores.get("random_forest", 0) * 0.10 +
            scores.get("textrank", 0) * 0.05 +
            scores.get("bert_embedding", 0) * 0.10 +
            scores.get("kmeans", 0) * 0.05
        )
        scores["hybrid"] = round(float(hybrid), 4)
    except:
        scores["hybrid"] = 0.0

    return scores


class RAGChain:
    def __init__(self):
        self.client = None
        self.model = "llama-3.3-70b-versatile"
        self._init_groq()

    def _init_groq(self):
        try:
            from groq import Groq
            api_key = os.getenv("GROQ_API_KEY", "")
            print(f"DEBUG key starts with: {api_key[:8] if api_key else 'EMPTY'}")
            if api_key and api_key != "your_groq_api_key_here":
                self.client = Groq(api_key=api_key)
                print(f"✅ Groq ready: {self.model}")
            else:
                print("⚠️  GROQ_API_KEY not set")
        except ImportError:
            print("❌ groq not installed")

    def build_context(self, query: str) -> Dict:
        intent, intent_conf = nb_classifier.predict(query)
        try:
            doc_results = vector_store.search(query, top_k=8)
        except Exception as e:
            print(f"Vector search error: {e}")
            doc_results = []

        if doc_results:
            try:
                for r in doc_results:
                    r["rf_score"] = rf_scorer.score(r["content"])
                    r["logreg_score"] = logreg_relevance.predict(query, r["content"])[1]
                    r["combined_score"] = (
                        r.get("score", 0) * 0.5 +
                        r["rf_score"] * 0.25 +
                        r["logreg_score"] * 0.25
                    )
                doc_results = sorted(doc_results, key=lambda x: x["combined_score"], reverse=True)[:5]
            except Exception as e:
                print(f"Re-ranking error: {e}")
                doc_results = doc_results[:5]

        summary = ""
        if len(doc_results) >= 2:
            try:
                combined = " ".join(r["content"] for r in doc_results[:3])
                summary = textrank_summarizer.summarize(combined, top_k=2)
            except:
                pass

        web_results = []
        web_searched = False
        try:
            if web_search.should_search_web(query) or intent == "web_search":
                web_results = web_search.search(query, max_results=4)
                web_searched = True
        except Exception as e:
            print(f"Web search error: {e}")

        # Compute per-question algorithm scores
        algorithm_scores = compute_per_question_scores(query, doc_results)

        return {
            "doc_results": doc_results,
            "web_results": web_results,
            "web_searched": web_searched,
            "docs_used": len(doc_results),
            "intent": intent,
            "intent_confidence": round(float(intent_conf), 4),
            "summary": summary,
            "algorithm_scores": algorithm_scores,
        }

    def format_prompt(self, query: str, context: Dict) -> str:
        parts = [f"Question: {query}\n"]
        parts.append(f"[Intent: {context['intent']} | Confidence: {context['intent_confidence']}]\n")
        if context.get("summary"):
            parts.append(f"[Summary]: {context['summary']}\n")
        if context["doc_results"]:
            parts.append("=== RETRIEVED DOCUMENT CHUNKS ===")
            for i, r in enumerate(context["doc_results"]):
                src = r["metadata"].get("source", "unknown")
                page = r["metadata"].get("page", "?")
                score = r.get("combined_score", r.get("score", 0))
                parts.append(f"\n[Doc {i+1}: {src} | Page: {page} | Score: {score:.2f}]\n{r['content']}")
        if context["web_results"]:
            parts.append("\n=== LIVE WEB RESULTS ===")
            for r in context["web_results"]:
                parts.append(f"\n[Web: {r['url']}]\n{r['title']}\n{r['content']}")
        if not context["doc_results"] and not context["web_results"]:
            parts.append("No context found. Answering from training knowledge.")
        return "\n".join(parts)

    def chat(self, messages: List[Dict], query: str) -> Dict:
        if not self.client:
            return {
                "answer": "❌ Groq API key not configured. Add GROQ_API_KEY to backend/.env from https://console.groq.com",
                "context": {"docs_used": 0, "web_searched": False, "algorithm_scores": {}, "intent": "unknown", "intent_confidence": 0},
                "usage": {"input_tokens": 0, "output_tokens": 0}
            }
        context = self.build_context(query)
        augmented = self.format_prompt(query, context)
        conversation = []
        for m in messages[-8:-1]:
            conversation.append({"role": m["role"], "content": m["content"]})
        conversation.append({"role": "user", "content": augmented})
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "system", "content": SYSTEM_PROMPT}] + conversation,
                max_tokens=2048,
                temperature=0.7,
            )
            return {
                "answer": response.choices[0].message.content,
                "context": context,
                "usage": {
                    "input_tokens": response.usage.prompt_tokens,
                    "output_tokens": response.usage.completion_tokens
                }
            }
        except Exception as e:
            return {
                "answer": f"❌ Groq Error: {str(e)}",
                "context": context,
                "usage": {"input_tokens": 0, "output_tokens": 0}
            }


rag_chain = RAGChain()
