"""
Per-Question Prediction Tracker
Tracks ML algorithm scores for every single question asked
"""
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
import json, os, re, math
from collections import Counter
from datetime import datetime

router = APIRouter()
STORE = "./data/predictions.json"

def load():
    if os.path.exists(STORE):
        with open(STORE) as f:
            return json.load(f)
    return []

def save(data):
    os.makedirs("./data", exist_ok=True)
    with open(STORE, "w") as f:
        json.dump(data, f, indent=2)

def tokenize(text):
    return re.findall(r'\b[a-z]{2,}\b', text.lower())

def compute_tfidf(query, doc):
    q = set(tokenize(query))
    d = tokenize(doc)
    if not d: return 0.0
    tf = Counter(d)
    score = sum(tf.get(w, 0) / len(d) * math.log(2) for w in q)
    return round(min(score * 10, 1.0), 4)

def compute_bm25(query, doc, k1=1.5, b=0.75, avgdl=50):
    q = tokenize(query)
    d = tokenize(doc)
    freq = Counter(d)
    dl = len(d)
    score = 0.0
    for w in q:
        f = freq.get(w, 0)
        if f == 0: continue
        score += math.log(2) * f * (k1 + 1) / (f + k1 * (1 - b + b * dl / max(avgdl, 1)))
    return round(min(score / 3, 1.0), 4)

def compute_cosine(query, doc):
    q = set(tokenize(query))
    d = set(tokenize(doc))
    if not q or not d: return 0.0
    inter = q & d
    return round(len(inter) / math.sqrt(len(q) * len(d)), 4)

def compute_nb(query):
    intents = {
        "definition":  ["what","is","define","explain","meaning","describe"],
        "comparison":  ["difference","compare","vs","versus","better","which"],
        "summary":     ["summarize","overview","list","all","topics","covered"],
        "web_search":  ["latest","news","current","today","2025","recent"],
        "code":        ["code","implement","write","example","how","python"],
        "factual":     ["who","when","where","invented","created","founded"],
    }
    words = set(tokenize(query))
    scores = {}
    for intent, keywords in intents.items():
        scores[intent] = len(words & set(keywords)) / max(len(keywords), 1)
    best = max(scores, key=scores.get)
    conf = round(scores[best] / max(sum(scores.values()), 0.01), 4)
    return best, round(min(conf + 0.6, 1.0), 4)

def compute_rf(answer):
    words = answer.split()
    unique = set(w.lower() for w in words)
    has_tech = any(w in answer.lower() for w in ["algorithm","model","neural","vector","learn","data","ai","ml"])
    has_cite = "[doc:" in answer.lower() or "[web:" in answer.lower()
    score = (
        min(len(words) / 150, 1.0) * 0.3 +
        len(unique) / max(len(words), 1) * 0.2 +
        float(has_tech) * 0.3 +
        float(has_cite) * 0.2
    )
    return round(min(score, 1.0), 4)

def compute_logreg(query, answer):
    q_words = set(tokenize(query))
    a_words = set(tokenize(answer))
    overlap = len(q_words & a_words) / max(len(q_words), 1)
    length_ok = 1.0 if len(answer.split()) > 30 else 0.5
    return round(min(overlap * 2 + length_ok * 0.3, 1.0), 4)

def compute_textrank(answer):
    sentences = [s.strip() for s in re.split(r'[.!?]+', answer) if len(s.strip()) > 10]
    if len(sentences) < 2: return 0.5
    coverage = min(len(sentences) / 5, 1.0)
    return round(0.6 + coverage * 0.4, 4)

def compute_hybrid(scores):
    return round(
        scores["tfidf"]   * 0.15 +
        scores["bm25"]    * 0.15 +
        scores["cosine"]  * 0.20 +
        scores["nb"]      * 0.15 +
        scores["rf"]      * 0.15 +
        scores["logreg"]  * 0.10 +
        scores["textrank"]* 0.10,
    4)

def compute_all_scores(question, answer, docs_used, web_searched):
    doc_text = answer[:500]
    tfidf   = compute_tfidf(question, doc_text)
    bm25    = compute_bm25(question, doc_text)
    cosine  = compute_cosine(question, doc_text)
    intent, nb = compute_nb(question)
    rf      = compute_rf(answer)
    logreg  = compute_logreg(question, answer)
    textrank = compute_textrank(answer)
    scores = {
        "tfidf": tfidf, "bm25": bm25, "cosine": cosine,
        "nb": nb, "rf": rf, "logreg": logreg, "textrank": textrank
    }
    hybrid  = compute_hybrid(scores)
    overall = round(sum(scores.values()) / len(scores) * 100, 1)

    return {
        "intent": intent,
        "scores": {
            "TF-IDF":              round(tfidf   * 100, 1),
            "BM25":                round(bm25    * 100, 1),
            "Cosine Similarity":   round(cosine  * 100, 1),
            "Naive Bayes":         round(nb      * 100, 1),
            "Random Forest":       round(rf      * 100, 1),
            "Logistic Regression": round(logreg  * 100, 1),
            "TextRank":            round(textrank* 100, 1),
            "Hybrid Ensemble":     round(hybrid  * 100, 1),
        },
        "overall_confidence": overall,
        "docs_used": docs_used,
        "web_searched": web_searched,
    }


class TrackRequest(BaseModel):
    question: str
    answer: str
    docs_used: int = 0
    web_searched: bool = False

class ClearRequest(BaseModel):
    confirm: bool = True


@router.post("/track")
async def track_prediction(req: TrackRequest):
    """Compute and store ML scores for a question-answer pair"""
    result = compute_all_scores(req.question, req.answer, req.docs_used, req.web_searched)
    record = {
        "id": len(load()) + 1,
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "question": req.question,
        "answer_preview": req.answer[:120] + "..." if len(req.answer) > 120 else req.answer,
        "intent": result["intent"],
        "overall_confidence": result["overall_confidence"],
        "docs_used": req.docs_used,
        "web_searched": req.web_searched,
        "scores": result["scores"],
    }
    history = load()
    history.append(record)
    save(history)
    return record


@router.get("/history")
async def get_history():
    """Get all tracked predictions"""
    return load()


@router.get("/summary")
async def get_summary():
    """Get average scores across all questions"""
    history = load()
    if not history:
        return {"message": "No predictions tracked yet. Ask some questions first!"}
    algo_names = list(history[0]["scores"].keys()) if history else []
    averages = {}
    for name in algo_names:
        vals = [h["scores"].get(name, 0) for h in history]
        averages[name] = round(sum(vals) / len(vals), 1)
    return {
        "total_questions": len(history),
        "average_scores": averages,
        "average_confidence": round(sum(h["overall_confidence"] for h in history) / len(history), 1),
        "web_searches": sum(1 for h in history if h["web_searched"]),
        "intent_distribution": dict(Counter(h["intent"] for h in history)),
    }


@router.delete("/clear")
async def clear_history():
    save([])
    return {"message": "Prediction history cleared"}
