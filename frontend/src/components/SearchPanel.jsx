import { useState } from 'react'
import { useStore } from '../store'
import axios from 'axios'

const C = { bg:'#0a0a0f',surface:'#111118',border:'#1e1e2e',accent:'#00d4ff',accent2:'#7c3aed',accent3:'#10b981',text:'#e2e8f0',muted:'#64748b' }

export default function SearchPanel() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('vector')
  const [webResults, setWebResults] = useState([])
  const [webSearching, setWebSearching] = useState(false)
  const { searchResults, searching, vectorSearch } = useStore()

  const handle = async () => {
    if(!query.trim()) return
    if(mode==='vector'||mode==='hybrid') await vectorSearch(query)
    if(mode==='web'||mode==='hybrid') {
      setWebSearching(true)
      try {
        const r = await axios.get(`/api/search/web?q=${encodeURIComponent(query)}&max_results=5`)
        setWebResults(r.data.results||[])
      } catch { setWebResults([]) }
      setWebSearching(false)
    }
  }

  return (
    <div style={{ flex:1,padding:24,overflowY:'auto' }}>
      <h2 style={{ color:C.text,fontSize:20,fontWeight:700,marginBottom:4 }}>🔍 Search Engine</h2>
      <p style={{ color:C.muted,fontSize:12,marginBottom:20 }}>Vector = semantic search across your docs · Web = live DuckDuckGo (free) · Hybrid = both</p>

      <div style={{ display:'flex',gap:9,marginBottom:18,flexWrap:'wrap' }}>
        <input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handle()}
          placeholder="Enter search query..."
          style={{ flex:1,minWidth:200,padding:'10px 14px',background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,color:C.text,fontSize:13 }}
        />
        <div style={{ display:'flex',gap:5 }}>
          {['vector','web','hybrid'].map(m=>(
            <button key={m} onClick={()=>setMode(m)} style={{
              padding:'9px 13px',borderRadius:7,cursor:'pointer',
              background:mode===m?`${C.accent}15`:C.surface,
              border:`1px solid ${mode===m?C.accent:C.border}`,
              color:mode===m?C.accent:C.muted,
              fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:0.5,
            }}>{m}</button>
          ))}
        </div>
        <button onClick={handle} style={{
          padding:'9px 20px',borderRadius:8,border:'none',fontWeight:700,
          background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
          color:'#fff',cursor:'pointer',fontSize:12,
        }}>Search</button>
      </div>

      <div style={{ display:'grid',gridTemplateColumns:mode==='hybrid'?'1fr 1fr':'1fr',gap:18 }}>
        {(mode==='vector'||mode==='hybrid')&&(
          <div>
            <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:10 }}>📄 Vector Results ({searchResults.length})</div>
            {searching ? <div style={{ color:C.muted,textAlign:'center',padding:30 }}>Searching vectors...</div>
            : searchResults.length===0 ? <div style={{ color:C.muted,fontSize:12,textAlign:'center',padding:30 }}>Upload documents then search.</div>
            : searchResults.map((r,i)=>(
              <div key={i} className="slide-up" style={{ background:C.surface,border:`1px solid ${C.border}`,borderLeft:`3px solid ${C.accent}`,borderRadius:9,padding:14,marginBottom:10 }}>
                <div style={{ display:'flex',justifyContent:'space-between',marginBottom:6 }}>
                  <span style={{ color:C.accent,fontSize:11,fontWeight:700 }}>📄 {r.metadata?.source||'document'}</span>
                  <span style={{ background:`${C.accent3}15`,color:C.accent3,padding:'2px 7px',borderRadius:20,fontSize:10,fontWeight:700 }}>{((r.score||0)*100).toFixed(0)}%</span>
                </div>
                {r.metadata?.page&&<div style={{ color:C.muted,fontSize:10,marginBottom:5 }}>Page {r.metadata.page}</div>}
                <div style={{ color:C.text,fontSize:12,lineHeight:1.6 }}>{(r.content||'').slice(0,280)}...</div>
              </div>
            ))}
          </div>
        )}
        {(mode==='web'||mode==='hybrid')&&(
          <div>
            <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:10 }}>🌐 DuckDuckGo Results ({webResults.length})</div>
            {webSearching ? <div style={{ color:C.muted,textAlign:'center',padding:30 }}>Searching DuckDuckGo...</div>
            : webResults.length===0 ? <div style={{ color:C.muted,fontSize:12,textAlign:'center',padding:30 }}>Run a search to see live web results.</div>
            : webResults.map((r,i)=>(
              <div key={i} className="slide-up" style={{ background:C.surface,border:`1px solid ${C.border}`,borderLeft:`3px solid ${C.accent2}`,borderRadius:9,padding:14,marginBottom:10 }}>
                <div style={{ color:C.accent2,fontSize:11,fontWeight:700,marginBottom:5 }}>{r.title}</div>
                <div style={{ color:C.muted,fontSize:10,marginBottom:7,wordBreak:'break-all' }}>{r.url}</div>
                <div style={{ color:C.text,fontSize:12,lineHeight:1.6 }}>{(r.content||'').slice(0,280)}...</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
