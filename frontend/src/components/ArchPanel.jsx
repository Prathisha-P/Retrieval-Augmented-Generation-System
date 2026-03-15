const C = { bg:'#0a0a0f',surface:'#111118',border:'#1e1e2e',accent:'#00d4ff',accent2:'#7c3aed',accent3:'#10b981',text:'#e2e8f0',muted:'#64748b' }

export default function ArchPanel() {
  const cards = [
    { title:'🤖 LLM — Groq LLaMA3', color:'#00d4ff', items:['Groq free tier (no credit card)','LLaMA3-8B model (llama3-8b-8192)','~800 tokens/sec inference speed','RAG-augmented prompt injection','8-turn conversation memory'] },
    { title:'🧠 Embeddings — Local', color:'#7c3aed', items:['sentence-transformers library','all-MiniLM-L6-v2 model (80MB)','384-dimension embeddings','Runs fully on your machine','No API calls, no cost ever'] },
    { title:'🗃 Vector DB — ChromaDB', color:'#10b981', items:['ChromaDB local persistent store','Cosine similarity search','Stored in ./data/chroma folder','Survives restarts automatically','Top-K configurable retrieval'] },
    { title:'🌐 Web Search — DuckDuckGo', color:'#f59e0b', items:['duckduckgo-search Python library','Zero API key required','Auto-triggers on recent queries','latest, today, news, 2025…','5 results per search'] },
    { title:'📥 Document Parsing', color:'#ec4899', items:['PDF: PyMuPDF (fitz)','DOCX: python-docx','TXT / MD: native Python','CSV: Pandas','512-token sliding window chunks'] },
    { title:'🔒 Backend', color:'#64748b', items:['FastAPI + Uvicorn','SQLite local database','JSON document registry','CORS configured for React','Swagger UI at /docs'] },
  ]
  const flow = ['User Query','Local Embed','ChromaDB','Top-K Chunks','DuckDuckGo?','Groq LLaMA3','Cited Answer']
  const stack = [['LLM','Groq LLaMA3 (free)'],['Embeddings','all-MiniLM-L6-v2 (local)'],['Vector DB','ChromaDB (local)'],['Web Search','DuckDuckGo (free)'],['Backend','FastAPI + Python'],['Frontend','React + Vite'],['Database','SQLite (local)'],['Cost','$0.00 / month']]

  return (
    <div style={{ flex:1,padding:24,overflowY:'auto' }}>
      <h2 style={{ color:C.text,fontSize:20,fontWeight:700,marginBottom:4 }}>🏗 System Architecture</h2>
      <p style={{ color:C.muted,fontSize:12,marginBottom:20 }}>Every component is free and open-source. Runs 100% locally except LLM inference (Groq free tier).</p>

      <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14,marginBottom:20 }}>
        {cards.map(card=>(
          <div key={card.title} className="slide-up" style={{ background:C.surface,border:`1px solid ${C.border}`,borderLeft:`3px solid ${card.color}`,borderRadius:11,padding:18 }}>
            <div style={{ color:card.color,fontWeight:700,fontSize:13,marginBottom:12 }}>{card.title}</div>
            {card.items.map(item=>(
              <div key={item} style={{ display:'flex',gap:7,marginBottom:6,color:C.text,fontSize:11,lineHeight:1.5 }}>
                <span style={{ color:card.color,flexShrink:0 }}>▸</span>{item}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ background:C.surface,border:`1px solid ${C.accent}44`,borderRadius:11,padding:20,marginBottom:16 }}>
        <div style={{ color:C.accent,fontWeight:700,fontSize:13,marginBottom:14 }}>🔄 RAG Data Flow</div>
        <div style={{ display:'flex',alignItems:'center',flexWrap:'wrap',gap:6 }}>
          {flow.map((s,i)=>(
            <div key={s} style={{ display:'flex',alignItems:'center',gap:6 }}>
              <span style={{ background:`${C.accent}12`,border:`1px solid ${C.accent}30`,color:C.text,padding:'5px 11px',borderRadius:7,fontSize:11,fontWeight:600 }}>{s}</span>
              {i<flow.length-1&&<span style={{ color:C.muted }}>→</span>}
            </div>
          ))}
        </div>
      </div>

      <div style={{ background:C.surface,border:`1px solid ${C.border}`,borderRadius:11,padding:20 }}>
        <div style={{ color:C.text,fontWeight:700,fontSize:13,marginBottom:14 }}>💰 Free Stack Summary</div>
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:0 }}>
          {[['Layer','Technology',...stack.map(([a,b])=>[a,b])].flat()].map((_,i)=>null)}
          <div style={{ padding:'8px 12px',background:`${C.accent}12`,borderBottom:`1px solid ${C.border}`,color:C.accent,fontSize:11,fontWeight:700 }}>Layer</div>
          <div style={{ padding:'8px 12px',background:`${C.accent}12`,borderBottom:`1px solid ${C.border}`,color:C.accent,fontSize:11,fontWeight:700 }}>Technology</div>
          {stack.map(([l,r])=>(
            <>
              <div key={l} style={{ padding:'8px 12px',borderBottom:`1px solid ${C.border}`,color:C.muted,fontSize:11 }}>{l}</div>
              <div key={r} style={{ padding:'8px 12px',borderBottom:`1px solid ${C.border}`,color:l==='Cost'?C.accent3:C.text,fontSize:11,fontWeight:l==='Cost'?700:400 }}>{r}</div>
            </>
          ))}
        </div>
      </div>
    </div>
  )
}
