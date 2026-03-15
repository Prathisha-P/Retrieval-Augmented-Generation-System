# ⚡ NEXUS RAG — Complete Free Edition v3.0

> Full RAG + 10 ML Algorithms + Web Search + ML Dashboard + Graph Visualizations
> **Total Cost: $0.00**

---

## 🚀 Quick Start (3 Steps Only)

### Step 1 — Get FREE Groq API Key
1. Go to **https://console.groq.com**
2. Sign up with Google or GitHub (no credit card)
3. Click **API Keys → Create API Key**
4. Copy the key (starts with `gsk_...`)

### Step 2 — Add Your Key
Open `backend/.env` and replace:
```
GROQ_API_KEY=your_groq_api_key_here
```
With your real key:
```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
```

### Step 3 — Run

**Windows (VS Code Terminal):**
```
Terminal 1 — Backend:
  cd backend
  python -m venv venv
  venv\Scripts\activate
  pip install -r requirements.txt
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload

Terminal 2 — Frontend:
  cd frontend
  npm install
  npm run dev
```

**Mac/Linux:**
```bash
chmod +x start.sh && ./start.sh
```

Open **http://localhost:3000** 🎉

---

## 💰 100% Free Stack

| Component       | Tool                        | Cost        |
|-----------------|-----------------------------|-------------|
| LLM             | Groq LLaMA3-70B             | ✅ Free      |
| Embeddings      | sentence-transformers       | ✅ Local     |
| Vector Database | ChromaDB                    | ✅ Local     |
| Web Search      | DuckDuckGo                  | ✅ Free      |
| Database        | SQLite                      | ✅ Local     |
| Frontend        | React + Vite                | ✅ Free      |
| Backend         | FastAPI + Python            | ✅ Free      |
| **Total**       |                             | **$0/month** |

---

## 🧠 10 ML Algorithms

| # | Algorithm              | Type                   | Role in RAG                        |
|---|------------------------|------------------------|------------------------------------|
| 1 | TF-IDF                 | Statistical NLP        | Keyword-based document ranking     |
| 2 | BM25                   | Probabilistic Ranking  | Search engine ranking              |
| 3 | K-Means Clustering     | Unsupervised ML        | Group documents by topic           |
| 4 | Naive Bayes            | Supervised ML          | Query intent classification        |
| 5 | Cosine Similarity      | Linear Algebra         | Vector similarity scoring          |
| 6 | PCA                    | Dimensionality Reduction| Compress embeddings to 2D         |
| 7 | Logistic Regression    | Supervised ML          | Relevance binary classification    |
| 8 | Random Forest          | Ensemble Learning      | Chunk quality scoring              |
| 9 | TextRank               | Graph-based NLP        | Extractive summarization           |
| 10| Hybrid Ensemble        | Meta-Learning          | Combine all algorithm scores       |

---

## 🗂 Project Structure

```
nexus-final/
├── backend/
│   ├── main.py                        # FastAPI app entry point
│   ├── config.py                      # Settings (Pydantic)
│   ├── requirements.txt               # All Python dependencies
│   ├── .env                           # API keys (add Groq key here)
│   ├── routers/
│   │   ├── chat.py                    # RAG chat endpoint
│   │   ├── documents.py               # Upload/list/delete docs
│   │   ├── search.py                  # Vector + web + hybrid search
│   │   ├── ml_algorithms.py           # 10 ML algorithm endpoints
│   │   └── ml_metrics.py              # Accuracy/F1/metrics data
│   └── services/
│       ├── rag_chain.py               # Core RAG orchestration
│       ├── vector_store.py            # ChromaDB vector store
│       ├── document_processor.py      # PDF/DOCX/TXT chunking
│       ├── web_search.py              # DuckDuckGo integration
│       └── ml_algorithms.py           # All 10 ML algorithms code
├── frontend/
│   ├── src/
│   │   ├── App.jsx                    # Main layout with 5 tabs
│   │   ├── store.js                   # Zustand global state
│   │   └── components/
│   │       ├── ChatPanel.jsx          # RAG chat + pipeline viz
│   │       ├── DocumentPanel.jsx      # Drag-drop file upload
│   │       ├── SearchPanel.jsx        # Vector/web/hybrid search
│   │       ├── MLDashboard.jsx        # All graphs + metrics
│   │       └── ArchPanel.jsx          # Architecture diagram
│   ├── package.json
│   └── vite.config.js
├── start.sh                           # Mac/Linux one-click run
├── start.bat                          # Windows one-click run
└── README.md
```

---

## 🖥 App Features — 5 Tabs

### 💬 Chat Tab
- Ask questions across all uploaded documents
- Live RAG pipeline visualizer (6 stages)
- Auto web search for recent/current queries
- Source citations [Doc: filename] and [Web: url]
- Confidence score on every answer
- 10 ML algorithms working in background

### 📁 Documents Tab
- Drag & drop upload (PDF, DOCX, TXT, MD, CSV)
- Max 50MB per file
- Shows chunks, pages, vectors per document
- Delete documents individually
- Real-time indexing feedback

### 🔍 Search Tab
- Vector search (semantic, across your docs)
- Web search (live DuckDuckGo)
- Hybrid search (both combined)
- Relevance score per result

### 📊 ML Dashboard Tab
- Overview: Accuracy bar chart for all 10 algorithms
- Precision, Recall, F1 donut charts
- Detailed: Radar chart, Confusion Matrix, Training History
- Comparison: Ranked horizontal bar charts for all metrics
- Training: All 10 algorithm training curves

### 🏗 Architecture Tab
- Full system architecture diagram
- RAG pipeline data flow
- Complete tech stack table

---

## 🔌 API Endpoints

All documented at **http://localhost:8000/docs**

| Method | Endpoint                    | Description                   |
|--------|-----------------------------|-------------------------------|
| POST   | /api/chat/                  | RAG chat                      |
| POST   | /api/documents/upload       | Upload + index files          |
| GET    | /api/documents/             | List all documents            |
| DELETE | /api/documents/{id}         | Delete a document             |
| GET    | /api/search/vector?q=...    | Semantic vector search        |
| GET    | /api/search/web?q=...       | Live DuckDuckGo search        |
| GET    | /api/search/hybrid?q=...    | Combined search               |
| POST   | /api/ml/tfidf               | TF-IDF ranking                |
| POST   | /api/ml/bm25                | BM25 ranking                  |
| POST   | /api/ml/kmeans              | K-Means clustering            |
| POST   | /api/ml/naive-bayes         | Intent classification         |
| POST   | /api/ml/cosine-similarity   | Cosine similarity             |
| POST   | /api/ml/pca                 | PCA dimensionality reduction  |
| POST   | /api/ml/logistic-regression | Relevance classification      |
| POST   | /api/ml/random-forest       | Chunk quality scoring         |
| POST   | /api/ml/textrank            | Extractive summarization      |
| POST   | /api/ml/hybrid-rank         | Hybrid ensemble ranking       |
| GET    | /api/metrics/all            | All algorithm metrics         |
| GET    | /health                     | Health check                  |

---

## ❗ Troubleshooting

| Problem                        | Fix                                                         |
|--------------------------------|-------------------------------------------------------------|
| "Groq API key not configured"  | Open backend/.env, add real GROQ_API_KEY                   |
| ModuleNotFoundError            | Make sure (venv) shows in terminal, run pip install again   |
| Port 8000 already in use       | Mac: kill $(lsof -ti:8000) · Windows: restart terminal      |
| Frontend "Network Error"       | Backend not running — check Terminal 1                      |
| First query slow (30 sec)      | Normal — embedding model loads into RAM once               |
| chromadb error                 | pip install chromadb --upgrade                              |
| npm not found                  | Install Node.js from nodejs.org                             |
| python not found               | Install Python from python.org, check Add to PATH           |

---

## 🎯 Interview Demo Script

Run these in order to impress anyone:

1. Upload 3-4 documents (PDF/TXT)
2. Ask: "Summarize all my uploaded documents"
3. Ask: "What are the latest AI trends in 2025?" (web search fires)
4. Go to Search tab → show vector + hybrid search
5. Go to ML Dashboard → explain accuracy charts
6. Go to Architecture tab → walk through the RAG pipeline
7. Say: "This system uses 10 ML algorithms: TF-IDF and BM25 for
   keyword ranking, Naive Bayes for intent classification, cosine
   similarity for semantic matching, Random Forest and Logistic
   Regression for re-ranking, TextRank for summarization, K-Means
   for clustering, PCA for visualization, and a Hybrid Ensemble
   that combines all scores for the final ranking."

---

## 📝 License
MIT — free to use for portfolio, college assignments, and production.
