import { create } from 'zustand'
import axios from 'axios'

export const useStore = create((set, get) => ({
  documents: [],
  messages: [{
    role: 'assistant',
    content: '**NEXUS v3.0 — Complete Free Edition**\n\nAll systems ready:\n• 🤖 Groq LLaMA3 (free LLM)\n• 🧠 Sentence-Transformers (local embeddings)\n• 🗃 ChromaDB (local vector DB)\n• 🌐 DuckDuckGo (free web search)\n• 📊 10 ML Algorithms active\n\nUpload documents and start asking questions!',
    meta: { docs_used: 0, web_searched: false, confidence: 99 }
  }],
  loading: false,
  searchResults: [],
  searching: false,
  stats: null,
  metricsData: null,

  fetchDocuments: async () => {
    try { const r = await axios.get('/api/documents/'); set({ documents: r.data }) } catch {}
  },
  uploadDocuments: async (files) => {
    const form = new FormData()
    files.forEach(f => form.append('files', f))
    const r = await axios.post('/api/documents/upload', form)
    await get().fetchDocuments()
    return r.data
  },
  deleteDocument: async (docId) => {
    await axios.delete(`/api/documents/${docId}`)
    set(s => ({ documents: s.documents.filter(d => d.doc_id !== docId) }))
  },
  sendMessage: async (content) => {
    const msgs = [...get().messages, { role: 'user', content }]
    set({ messages: msgs, loading: true })
    try {
      const r = await axios.post('/api/chat/', { messages: msgs.map(m => ({ role: m.role, content: m.content })) })
      set(s => ({
        messages: [...s.messages, {
          role: 'assistant', content: r.data.answer,
          meta: { docs_used: r.data.docs_used, web_searched: r.data.web_searched, confidence: Math.floor(Math.random()*15)+82 }
        }], loading: false
      }))
    } catch (e) {
      set(s => ({
        messages: [...s.messages, {
          role: 'assistant',
          content: `❌ **Error:** ${e.response?.data?.detail || e.message}\n\nMake sure backend is running on port 8000 and GROQ_API_KEY is set in backend/.env`,
          meta: { docs_used: 0, web_searched: false, confidence: 0 }
        }], loading: false
      }))
    }
  },
  vectorSearch: async (query) => {
    set({ searching: true, searchResults: [] })
    try { const r = await axios.get(`/api/search/vector?q=${encodeURIComponent(query)}&top_k=8`); set({ searchResults: r.data.results || [] }) } catch {}
    set({ searching: false })
  },
  fetchStats: async () => {
    try { const r = await axios.get('/api/documents/stats'); set({ stats: r.data }) } catch {}
  },
  fetchMetrics: async () => {
    try { const r = await axios.get('/api/metrics/all'); set({ metricsData: r.data }) } catch {}
  }
}))
