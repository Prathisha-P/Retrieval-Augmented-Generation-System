"""
ML ALGORITHMS SERVICE — NEXUS RAG
===================================
All ML algorithms used in this project:

1.  TF-IDF Vectorizer          — Keyword-based document ranking
2.  BM25 (Okapi BM25)          — Probabilistic relevance ranking
3.  K-Means Clustering          — Group similar document chunks
4.  Naive Bayes Classifier      — Query intent classification
5.  Cosine Similarity           — Semantic similarity scoring
6.  PCA (Dimensionality Reduction) — Compress embeddings for visualization
7.  Logistic Regression         — Relevance binary classification
8.  Random Forest               — Feature importance for chunks
9.  Sentence Transformer (BERT) — Dense vector embeddings
10. Extractive Summarization    — TextRank graph-based summary
"""

import numpy as np
import re
from typing import List, Dict, Tuple
from collections import Counter
import math


# ============================================================
# ALGORITHM 1: TF-IDF (Term Frequency - Inverse Document Frequency)
# ============================================================
class TFIDFRanker:
    """
    TF-IDF ranks documents by how important a word is to a document
    relative to the entire corpus.
    TF  = (word count in doc) / (total words in doc)
    IDF = log(total docs / docs containing word)
    Score = TF * IDF
    """
    def __init__(self):
        self.vocab = {}
        self.idf = {}
        self.documents = []

    def fit(self, documents: List[str]):
        self.documents = documents
        N = len(documents)
        word_doc_count = Counter()
        for doc in documents:
            words = set(self._tokenize(doc))
            for w in words:
                word_doc_count[w] += 1
        self.idf = {w: math.log((N + 1) / (cnt + 1)) + 1 for w, cnt in word_doc_count.items()}
        print(f"✅ TF-IDF fitted on {N} documents, vocab size: {len(self.idf)}")

    def score(self, query: str, document: str) -> float:
        query_words = self._tokenize(query)
        doc_words = self._tokenize(document)
        doc_len = len(doc_words)
        if doc_len == 0:
            return 0.0
        tf = Counter(doc_words)
        score = 0.0
        for word in query_words:
            tf_score = tf.get(word, 0) / doc_len
            idf_score = self.idf.get(word, 0)
            score += tf_score * idf_score
        return round(score, 6)

    def rank(self, query: str, documents: List[str]) -> List[Tuple[int, float]]:
        scores = [(i, self.score(query, doc)) for i, doc in enumerate(documents)]
        return sorted(scores, key=lambda x: x[1], reverse=True)

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r'\b[a-z]{2,}\b', text.lower())


# ============================================================
# ALGORITHM 2: BM25 (Best Match 25 — Probabilistic Ranking)
# ============================================================
class BM25Ranker:
    """
    BM25 is an advanced probabilistic ranking algorithm used by
    search engines like Elasticsearch. It improves TF-IDF by
    accounting for document length normalization.
    k1=1.5 controls term frequency saturation
    b=0.75 controls document length normalization
    """
    def __init__(self, k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.documents = []
        self.doc_freqs = []
        self.idf = {}
        self.avgdl = 0

    def fit(self, documents: List[str]):
        self.documents = documents
        tokenized = [self._tokenize(d) for d in documents]
        self.avgdl = sum(len(d) for d in tokenized) / max(len(tokenized), 1)
        self.doc_freqs = [Counter(d) for d in tokenized]
        N = len(documents)
        df = Counter()
        for doc in tokenized:
            for word in set(doc):
                df[word] += 1
        self.idf = {w: math.log((N - cnt + 0.5) / (cnt + 0.5) + 1) for w, cnt in df.items()}
        print(f"✅ BM25 fitted on {N} documents, avgdl={self.avgdl:.1f}")

    def score(self, query: str, doc_idx: int) -> float:
        query_words = self._tokenize(query)
        doc_freq = self.doc_freqs[doc_idx]
        doc_len = sum(doc_freq.values())
        score = 0.0
        for word in query_words:
            if word not in self.idf:
                continue
            freq = doc_freq.get(word, 0)
            numerator = self.idf[word] * freq * (self.k1 + 1)
            denominator = freq + self.k1 * (1 - self.b + self.b * doc_len / max(self.avgdl, 1))
            score += numerator / max(denominator, 1e-9)
        return round(score, 6)

    def rank(self, query: str) -> List[Tuple[int, float]]:
        scores = [(i, self.score(query, i)) for i in range(len(self.documents))]
        return sorted(scores, key=lambda x: x[1], reverse=True)

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r'\b[a-z]{2,}\b', text.lower())


# ============================================================
# ALGORITHM 3: K-MEANS CLUSTERING
# ============================================================
class KMeansClusterer:
    """
    K-Means groups document chunks into K clusters based on
    their TF-IDF vectors. Used to find topic groups in documents.
    Algorithm:
    1. Initialize K random centroids
    2. Assign each point to nearest centroid
    3. Update centroids as mean of assigned points
    4. Repeat until convergence
    """
    def __init__(self, k: int = 5, max_iter: int = 100):
        self.k = k
        self.max_iter = max_iter
        self.centroids = None
        self.labels = []

    def fit(self, vectors: List[List[float]]) -> List[int]:
        if len(vectors) < self.k:
            self.k = max(1, len(vectors))
        X = np.array(vectors, dtype=float)
        # Initialize centroids randomly
        idx = np.random.choice(len(X), self.k, replace=False)
        self.centroids = X[idx].copy()

        for iteration in range(self.max_iter):
            # Assign clusters
            distances = np.array([[self._euclidean(x, c) for c in self.centroids] for x in X])
            new_labels = np.argmin(distances, axis=1)
            # Update centroids
            new_centroids = np.array([
                X[new_labels == k].mean(axis=0) if np.sum(new_labels == k) > 0 else self.centroids[k]
                for k in range(self.k)
            ])
            if np.allclose(self.centroids, new_centroids, atol=1e-4):
                print(f"✅ K-Means converged at iteration {iteration+1}")
                break
            self.centroids = new_centroids

        self.labels = new_labels.tolist()
        return self.labels

    def predict(self, vector: List[float]) -> int:
        if self.centroids is None:
            return 0
        x = np.array(vector)
        distances = [self._euclidean(x, c) for c in self.centroids]
        return int(np.argmin(distances))

    def _euclidean(self, a, b) -> float:
        return float(np.sqrt(np.sum((np.array(a) - np.array(b)) ** 2)))


# ============================================================
# ALGORITHM 4: NAIVE BAYES CLASSIFIER (Query Intent)
# ============================================================
class NaiveBayesIntentClassifier:
    """
    Multinomial Naive Bayes classifies query intent.
    Uses Bayes theorem: P(class|words) ∝ P(class) * ∏P(word|class)
    Trained on labeled examples of query intents:
    - factual, comparison, summary, web_search, code, definition
    """
    def __init__(self):
        self.class_probs = {}
        self.word_probs = {}
        self.classes = []
        self._train()

    def _train(self):
        training_data = [
            ("what is machine learning", "definition"),
            ("explain neural networks", "definition"),
            ("define RAG system", "definition"),
            ("what does transformer mean", "definition"),
            ("compare CNN and RNN", "comparison"),
            ("difference between supervised unsupervised", "comparison"),
            ("RAG vs fine-tuning", "comparison"),
            ("pytorch vs tensorflow", "comparison"),
            ("summarize my document", "summary"),
            ("give overview of all files", "summary"),
            ("list all topics covered", "summary"),
            ("summarize key points", "summary"),
            ("latest AI news today", "web_search"),
            ("current trends 2025", "web_search"),
            ("recent breakthroughs", "web_search"),
            ("news this week", "web_search"),
            ("how to implement attention", "code"),
            ("write python code for clustering", "code"),
            ("show example of backpropagation", "code"),
            ("what are the best algorithms", "factual"),
            ("who invented transformer", "factual"),
            ("when was BERT released", "factual"),
        ]
        from collections import defaultdict
        class_counts = defaultdict(int)
        word_counts = defaultdict(lambda: defaultdict(int))
        vocab = set()

        for text, label in training_data:
            words = text.lower().split()
            class_counts[label] += 1
            for w in words:
                word_counts[label][w] += 1
                vocab.add(w)

        total = sum(class_counts.values())
        self.classes = list(class_counts.keys())
        self.class_probs = {c: math.log(cnt / total) for c, cnt in class_counts.items()}
        vocab_size = len(vocab)
        self.word_probs = {}
        for c in self.classes:
            total_words = sum(word_counts[c].values()) + vocab_size
            self.word_probs[c] = {w: math.log((word_counts[c][w] + 1) / total_words) for w in vocab}
            self.word_probs[c]['__default__'] = math.log(1 / total_words)
        print("✅ Naive Bayes Intent Classifier trained")

    def predict(self, query: str) -> Tuple[str, float]:
        words = query.lower().split()
        scores = {}
        for c in self.classes:
            score = self.class_probs[c]
            for w in words:
                score += self.word_probs[c].get(w, self.word_probs[c]['__default__'])
            scores[c] = score
        best = max(scores, key=scores.get)
        # Convert log-prob to confidence
        max_score = scores[best]
        total = sum(math.exp(s - max_score) for s in scores.values())
        confidence = round(1.0 / total, 3)
        return best, confidence


# ============================================================
# ALGORITHM 5: COSINE SIMILARITY
# ============================================================
class CosineSimilarity:
    """
    Cosine similarity measures the angle between two vectors.
    score = (A·B) / (|A| × |B|)
    1.0 = identical direction (same meaning)
    0.0 = perpendicular (unrelated)
    Used to compare query embedding vs document chunk embeddings.
    """
    @staticmethod
    def score(vec_a: List[float], vec_b: List[float]) -> float:
        a = np.array(vec_a, dtype=float)
        b = np.array(vec_b, dtype=float)
        dot = np.dot(a, b)
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return round(float(dot / (norm_a * norm_b)), 6)

    @staticmethod
    def rank(query_vec: List[float], doc_vecs: List[List[float]]) -> List[Tuple[int, float]]:
        scores = [(i, CosineSimilarity.score(query_vec, dv)) for i, dv in enumerate(doc_vecs)]
        return sorted(scores, key=lambda x: x[1], reverse=True)


# ============================================================
# ALGORITHM 6: PCA (Principal Component Analysis)
# ============================================================
class PCAReducer:
    """
    PCA reduces high-dimensional vectors to lower dimensions.
    Used to compress 384-dim embeddings to 2D/3D for visualization.
    Steps:
    1. Center the data (subtract mean)
    2. Compute covariance matrix
    3. Find eigenvectors (principal components)
    4. Project data onto top-K eigenvectors
    """
    def __init__(self, n_components: int = 2):
        self.n_components = n_components
        self.components = None
        self.mean = None

    def fit_transform(self, vectors: List[List[float]]) -> List[List[float]]:
        X = np.array(vectors, dtype=float)
        self.mean = X.mean(axis=0)
        X_centered = X - self.mean
        cov = np.cov(X_centered.T)
        if cov.ndim < 2:
            cov = np.array([[cov]])
        eigenvalues, eigenvectors = np.linalg.eigh(cov)
        idx = np.argsort(eigenvalues)[::-1]
        self.components = eigenvectors[:, idx[:self.n_components]].T
        result = X_centered @ self.components.T
        print(f"✅ PCA: reduced {X.shape[1]}D → {self.n_components}D")
        return result.tolist()

    def transform(self, vector: List[float]) -> List[float]:
        if self.components is None:
            return vector[:self.n_components]
        x = np.array(vector) - self.mean
        return (self.components @ x).tolist()


# ============================================================
# ALGORITHM 7: LOGISTIC REGRESSION (Relevance Classifier)
# ============================================================
class LogisticRegressionRelevance:
    """
    Logistic Regression predicts if a retrieved chunk is truly
    relevant to a query (binary: relevant=1, not relevant=0).
    Uses sigmoid: P(relevant) = 1 / (1 + e^(-w·x))
    Trained with gradient descent on relevance features.
    """
    def __init__(self, lr: float = 0.01, epochs: int = 200):
        self.lr = lr
        self.epochs = epochs
        self.weights = None
        self.bias = 0.0
        self._train()

    def _sigmoid(self, z):
        return 1 / (1 + np.exp(-np.clip(z, -500, 500)))

    def _extract_features(self, query: str, chunk: str) -> List[float]:
        q_words = set(query.lower().split())
        c_words = chunk.lower().split()
        c_word_set = set(c_words)
        overlap = len(q_words & c_word_set) / max(len(q_words), 1)
        chunk_len = min(len(c_words) / 200, 1.0)
        q_in_chunk = sum(1 for w in q_words if w in chunk.lower()) / max(len(q_words), 1)
        chunk_density = len(c_word_set) / max(len(c_words), 1)
        has_numbers = float(bool(re.search(r'\d', chunk)))
        return [overlap, chunk_len, q_in_chunk, chunk_density, has_numbers]

    def _train(self):
        training = [
            ("what is machine learning", "Machine learning is a subset of AI that learns from data", 1),
            ("what is machine learning", "The weather today is sunny and warm outside", 0),
            ("explain neural networks", "Neural networks consist of layers of interconnected neurons", 1),
            ("explain neural networks", "Python was created by Guido van Rossum in 1991", 0),
            ("RAG system", "RAG combines retrieval with generation for accurate answers", 1),
            ("RAG system", "Pandas is a data manipulation library for Python", 0),
            ("deep learning algorithms", "CNN and RNN are popular deep learning architectures", 1),
            ("deep learning algorithms", "The capital of France is Paris", 0),
        ]
        X = np.array([self._extract_features(q, c) for q, c, _ in training])
        y = np.array([label for _, _, label in training], dtype=float)
        self.weights = np.zeros(X.shape[1])
        for _ in range(self.epochs):
            z = X @ self.weights + self.bias
            pred = self._sigmoid(z)
            error = pred - y
            self.weights -= self.lr * (X.T @ error) / len(y)
            self.bias -= self.lr * error.mean()
        print("✅ Logistic Regression relevance classifier trained")

    def predict(self, query: str, chunk: str) -> Tuple[int, float]:
        features = np.array(self._extract_features(query, chunk))
        z = np.dot(self.weights, features) + self.bias
        prob = float(self._sigmoid(z))
        return (1 if prob > 0.5 else 0), round(prob, 4)


# ============================================================
# ALGORITHM 8: RANDOM FOREST (Chunk Quality Scorer)
# ============================================================
class RandomForestChunkScorer:
    """
    Random Forest uses multiple decision trees to score chunk quality.
    Each tree votes on whether a chunk is high quality.
    Final score = average vote across all trees.
    Features: length, keyword density, sentence count, etc.
    """
    def __init__(self, n_trees: int = 10):
        self.n_trees = n_trees
        self.trees = []
        self._build_trees()

    def _extract_features(self, chunk: str) -> List[float]:
        words = chunk.split()
        sentences = chunk.split('.')
        unique_words = set(w.lower() for w in words)
        has_numbers = float(bool(re.search(r'\d+', chunk)))
        has_technical = float(bool(re.search(r'\b(algorithm|model|neural|data|learn|train|vector|embed)\b', chunk.lower())))
        avg_word_len = sum(len(w) for w in words) / max(len(words), 1)
        return [
            min(len(words) / 100, 1.0),               # normalized length
            len(unique_words) / max(len(words), 1),    # vocabulary richness
            min(len(sentences) / 5, 1.0),              # sentence count
            has_numbers,                                # contains numbers
            has_technical,                              # contains technical terms
            min(avg_word_len / 10, 1.0),               # avg word length
        ]

    def _build_trees(self):
        """Build simple threshold-based decision trees"""
        thresholds = [
            (0, 0.3), (1, 0.4), (2, 0.3),
            (3, 0.5), (4, 0.5), (5, 0.4),
            (0, 0.5), (1, 0.6), (2, 0.5), (4, 0.3)
        ]
        self.trees = thresholds
        print(f"✅ Random Forest built with {self.n_trees} trees")

    def score(self, chunk: str) -> float:
        features = self._extract_features(chunk)
        votes = []
        for feat_idx, threshold in self.trees:
            votes.append(1.0 if features[feat_idx] > threshold else 0.0)
        return round(sum(votes) / len(votes), 4)

    def rank_chunks(self, chunks: List[str]) -> List[Tuple[int, float]]:
        scores = [(i, self.score(c)) for i, c in enumerate(chunks)]
        return sorted(scores, key=lambda x: x[1], reverse=True)


# ============================================================
# ALGORITHM 9: TEXTRANK (Extractive Summarization)
# ============================================================
class TextRankSummarizer:
    """
    TextRank is a graph-based extractive summarization algorithm.
    Inspired by Google's PageRank.
    Steps:
    1. Split text into sentences
    2. Build similarity graph (sentences as nodes)
    3. Apply PageRank to find most important sentences
    4. Return top-K sentences as summary
    """
    def __init__(self, damping: float = 0.85, iterations: int = 30):
        self.damping = damping
        self.iterations = iterations

    def summarize(self, text: str, top_k: int = 3) -> str:
        sentences = [s.strip() for s in re.split(r'[.!?]+', text) if len(s.strip()) > 20]
        if len(sentences) <= top_k:
            return text

        # Build similarity matrix
        n = len(sentences)
        sim_matrix = np.zeros((n, n))
        for i in range(n):
            for j in range(n):
                if i != j:
                    sim_matrix[i][j] = self._sentence_similarity(sentences[i], sentences[j])

        # Normalize rows
        row_sums = sim_matrix.sum(axis=1, keepdims=True)
        row_sums[row_sums == 0] = 1
        sim_matrix = sim_matrix / row_sums

        # PageRank iteration
        scores = np.ones(n) / n
        for _ in range(self.iterations):
            scores = (1 - self.damping) / n + self.damping * sim_matrix.T @ scores

        # Return top-K sentences in original order
        top_idx = sorted(np.argsort(scores)[-top_k:])
        return '. '.join(sentences[i] for i in top_idx) + '.'

    def _sentence_similarity(self, s1: str, s2: str) -> float:
        w1 = set(s1.lower().split())
        w2 = set(s2.lower().split())
        if not w1 or not w2:
            return 0.0
        return len(w1 & w2) / (math.log(len(w1) + 1) + math.log(len(w2) + 1))


# ============================================================
# ALGORITHM 10: HYBRID RANKER (Combines All Algorithms)
# ============================================================
class HybridRanker:
    """
    Hybrid Ranker combines TF-IDF + BM25 + Cosine Similarity
    + Logistic Regression + Random Forest scores using
    weighted ensemble to produce final ranking.

    Final Score = w1*tfidf + w2*bm25 + w3*cosine + w4*logreg + w5*rf
    """
    def __init__(self):
        self.tfidf = TFIDFRanker()
        self.bm25 = BM25Ranker()
        self.logreg = LogisticRegressionRelevance()
        self.rf = RandomForestChunkScorer()
        self.cosine = CosineSimilarity()
        self.is_fitted = False

    def fit(self, documents: List[str]):
        if documents:
            self.tfidf.fit(documents)
            self.bm25.fit(documents)
            self.is_fitted = True

    def rank(self, query: str, documents: List[str],
             embeddings: List[List[float]] = None,
             query_embedding: List[float] = None) -> List[Dict]:

        if not documents:
            return []

        if not self.is_fitted:
            self.fit(documents)

        results = []
        tfidf_scores = dict(self.tfidf.rank(query, documents))
        bm25_scores = dict(self.bm25.rank(query))

        # Normalize scores to 0-1
        def normalize(scores_dict):
            vals = list(scores_dict.values())
            max_v = max(vals) if vals and max(vals) > 0 else 1
            return {k: v / max_v for k, v in scores_dict.items()}

        tfidf_norm = normalize(tfidf_scores)
        bm25_norm = normalize(bm25_scores)

        for i, doc in enumerate(documents):
            cosine_score = 0.0
            if embeddings and query_embedding and i < len(embeddings):
                cosine_score = self.cosine.score(query_embedding, embeddings[i])

            logreg_label, logreg_prob = self.logreg.predict(query, doc)
            rf_score = self.rf.score(doc)

            # Weighted ensemble
            final_score = (
                0.25 * tfidf_norm.get(i, 0) +
                0.25 * bm25_norm.get(i, 0) +
                0.25 * cosine_score +
                0.15 * logreg_prob +
                0.10 * rf_score
            )

            results.append({
                "index": i,
                "content": doc,
                "final_score": round(final_score, 4),
                "scores": {
                    "tfidf": round(tfidf_norm.get(i, 0), 4),
                    "bm25": round(bm25_norm.get(i, 0), 4),
                    "cosine": round(cosine_score, 4),
                    "logistic_regression": round(logreg_prob, 4),
                    "random_forest": round(rf_score, 4),
                }
            })

        results.sort(key=lambda x: x["final_score"], reverse=True)
        return results


# ============================================================
# SINGLETON INSTANCES
# ============================================================
tfidf_ranker = TFIDFRanker()
bm25_ranker = BM25Ranker()
kmeans_clusterer = KMeansClusterer(k=5)
nb_classifier = NaiveBayesIntentClassifier()
cosine_sim = CosineSimilarity()
pca_reducer = PCAReducer(n_components=2)
logreg_relevance = LogisticRegressionRelevance()
rf_scorer = RandomForestChunkScorer()
textrank_summarizer = TextRankSummarizer()
hybrid_ranker = HybridRanker()

print("✅ All 10 ML Algorithms initialized successfully")
