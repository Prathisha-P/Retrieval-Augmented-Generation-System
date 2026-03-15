import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { useStore } from './store'
import ChatPanel from './components/ChatPanel'
import DocumentPanel from './components/DocumentPanel'
import SearchPanel from './components/SearchPanel'
import MLDashboard from './components/MLDashboard'
import ArchPanel from './components/ArchPanel'
import PredictionTracker from './components/PredictionTracker'

const C = { bg:'#0a0a0f',surface:'#111118',border:'#1e1e2e',accent:'#00d4ff',accent2:'#7c3aed',accent3:'#10b981',text:'#e2e8f0',muted:'#64748b' }

const TABS = [
  { id:'chat',       label:'💬 Chat' },
  { id:'docs',       label:'📁 Documents' },
  { id:'search',     label:'🔍 Search' },
  { id:'ml',         label:'📊 ML Dashboard' },
  { id:'predictions',label:'🎯 Predictions' },
  { id:'arch',       label:'🏗 Architecture' },
]

export default function App() {
  const [tab, setTab] = useState('chat')
  const { documents, fetchDocuments, fetchStats, stats } = useStore()
  useEffect(() => { fetchDocuments(); fetchStats() }, [])

  return (
    <div style={{ minHeight:'100vh', background:C.bg, display:'flex', flexDirection:'column' }}>
      <Toaster position="top-right" toastOptions={{ style:{ background:C.surface, color:C.text, border:`1px solid ${C.border}`, fontFamily:'JetBrains Mono', fontSize:13 } }} />

      <header style={{ height:60, padding:'0 20px', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${C.border}`, background:`${C.surface}ee`, backdropFilter:'blur(10px)', position:'sticky', top:0, zIndex:100 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div className="glow" style={{ width:34,height:34,borderRadius:9,background:`linear-gradient(135deg,${C.accent},${C.accent2})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17 }}>⚡</div>
          <div>
            <div style={{ fontWeight:700,fontSize:16,color:C.text }}>NEXUS RAG</div>
            <div style={{ fontSize:9,color:C.muted,letterSpacing:2,textTransform:'uppercase' }}>Complete Free Edition v3.0</div>
          </div>
        </div>

        <nav style={{ display:'flex', gap:5 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              padding:'5px 14px',borderRadius:7,cursor:'pointer',fontSize:11,fontWeight:600,
              textTransform:'uppercase',letterSpacing:0.5,transition:'all 0.2s',
              background:tab===t.id?`${C.accent}18`:'transparent',
              border:`1px solid ${tab===t.id?C.accent:C.border}`,
              color:tab===t.id?C.accent:C.muted,
            }}>{t.label}</button>
          ))}
        </nav>

        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
          <span style={{ fontSize:11,color:C.muted }}>
            <span style={{ display:'inline-block',width:7,height:7,borderRadius:'50%',background:C.accent3,marginRight:5 }}/>
            {documents.length} docs · {stats?.total_vectors??0} vectors
          </span>
          <span style={{ padding:'3px 10px',borderRadius:20,fontSize:10,fontWeight:700,background:`${C.accent3}18`,border:`1px solid ${C.accent3}44`,color:C.accent3 }}>FREE</span>
        </div>
      </header>

      <main style={{ flex:1,display:'flex',overflow:'hidden',height:'calc(100vh - 60px)' }}>
        {tab==='chat'        && <ChatPanel />}
        {tab==='docs'        && <DocumentPanel />}
        {tab==='search'      && <SearchPanel />}
        {tab==='ml'          && <MLDashboard />}
        {tab==='predictions' && <PredictionTracker />}
        {tab==='arch'        && <ArchPanel />}
      </main>
    </div>
  )
}
