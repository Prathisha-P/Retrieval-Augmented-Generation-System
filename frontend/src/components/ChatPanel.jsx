import { useState, useRef, useEffect } from 'react'
import { useStore } from '../store'

const C = { bg:'#0a0a0f',surface:'#111118',border:'#1e1e2e',accent:'#00d4ff',accent2:'#7c3aed',accent3:'#10b981',text:'#e2e8f0',muted:'#64748b' }
const STAGES = ['Embed Query','Vector DB','Retrieve','DuckDuckGo','LLaMA3','Respond']
const QUICK = [
  'Summarize all my uploaded documents',
  'What are the key topics in my documents?',
  'Latest AI news today',
  'Explain RAG architecture',
  'What are transformer models?',
  'Recent breakthroughs in machine learning 2025',
]

function Dots() {
  return <div style={{ display:'flex',gap:5,padding:'4px 0' }}>
    {[0,1,2].map(i=><div key={i} className="dot" style={{width:8,height:8,borderRadius:'50%',background:C.accent,animationDelay:`${i*0.2}s`}}/>)}
  </div>
}

function Pipeline({ active, stage }) {
  return <div style={{ background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'10px 14px',marginBottom:12 }}>
    <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:8 }}>⚡ RAG Pipeline (Free Stack)</div>
    <div style={{ display:'flex',alignItems:'center',overflowX:'auto',gap:0 }}>
      {STAGES.map((s,i)=>(
        <div key={s} style={{ display:'flex',alignItems:'center',flexShrink:0 }}>
          <div style={{
            padding:'4px 9px',borderRadius:6,fontSize:10,fontWeight:600,whiteSpace:'nowrap',
            background: active&&i<=stage ? `${C.accent}18` : C.border,
            color: active&&i<=stage ? C.accent : C.muted,
            border:`1px solid ${active&&i===stage?C.accent:'transparent'}`,
            transition:'all 0.3s',
          }}>{s}</div>
          {i<STAGES.length-1&&<div style={{ width:14,height:1,background:active&&i<stage?C.accent:C.border,transition:'all 0.3s',flexShrink:0 }}/>}
        </div>
      ))}
    </div>
  </div>
}

function Message({ msg }) {
  const isUser = msg.role==='user'
  const html = (t) => t
    .replace(/\*\*(.*?)\*\*/g,`<strong style="color:${C.accent}">$1</strong>`)
    .replace(/\[Doc: (.*?)\]/g,`<span style="background:${C.accent3}18;color:${C.accent3};padding:1px 7px;border-radius:4px;font-size:11px;font-weight:700">[📄 $1]</span>`)
    .replace(/\[Web: (.*?)\]/g,`<span style="background:${C.accent}18;color:${C.accent};padding:1px 7px;border-radius:4px;font-size:11px;font-weight:700">[🌐 $1]</span>`)
    .replace(/• /g,`<span style="color:${C.accent}">▸ </span>`)
    .replace(/\n/g,'<br/>')
  return (
    <div className="slide-up" style={{ display:'flex',justifyContent:isUser?'flex-end':'flex-start',marginBottom:18,gap:9 }}>
      {!isUser&&<div style={{ width:30,height:30,borderRadius:8,flexShrink:0,marginTop:3,background:`linear-gradient(135deg,${C.accent},${C.accent2})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14 }}>⚡</div>}
      <div style={{
        maxWidth:'76%',
        background: isUser ? `${C.accent2}22` : C.surface,
        border:`1px solid ${isUser?C.accent2+'44':C.border}`,
        borderRadius: isUser?'16px 16px 4px 16px':'16px 16px 16px 4px',
        padding:'13px 16px',color:C.text,fontSize:13,lineHeight:1.75,
      }}>
        {msg.typing?<Dots/>:<div dangerouslySetInnerHTML={{__html:html(msg.content)}}/>}
        {msg.meta&&!msg.typing&&(
          <div style={{ marginTop:10,paddingTop:9,borderTop:`1px solid ${C.border}`,display:'flex',gap:8,flexWrap:'wrap' }}>
            {msg.meta.confidence>0&&<span style={{ fontSize:10,color:C.accent3,background:`${C.accent3}12`,padding:'2px 8px',borderRadius:20 }}>✓ {msg.meta.confidence}% confidence</span>}
            {msg.meta.docs_used>0&&<span style={{ fontSize:10,color:C.accent,background:`${C.accent}12`,padding:'2px 8px',borderRadius:20 }}>📄 {msg.meta.docs_used} chunks</span>}
            {msg.meta.web_searched&&<span style={{ fontSize:10,color:'#f59e0b',background:'#f59e0b12',padding:'2px 8px',borderRadius:20 }}>🌐 DuckDuckGo searched</span>}
          </div>
        )}
      </div>
      {isUser&&<div style={{ width:30,height:30,borderRadius:8,flexShrink:0,marginTop:3,background:`${C.accent2}33`,border:`1px solid ${C.accent2}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13 }}>👤</div>}
    </div>
  )
}

export default function ChatPanel() {
  const { messages, loading, sendMessage, documents } = useStore()
  const [input, setInput] = useState('')
  const [pActive, setPActive] = useState(false)
  const [pStage, setPStage] = useState(0)
  const endRef = useRef(null)

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:'smooth'}) },[messages,loading])

  const runPipeline = async () => {
    setPActive(true)
    for(let i=0;i<6;i++){ setPStage(i); await new Promise(r=>setTimeout(r,380)) }
    setPActive(false)
  }

  const send = async (text) => {
    const msg = text||input
    if(!msg.trim()||loading) return
    setInput('')
    runPipeline()
    await sendMessage(msg)
  }

  return (
    <div style={{ display:'flex',flex:1,overflow:'hidden' }}>
      {/* Sidebar */}
      <div style={{ width:250,borderRight:`1px solid ${C.border}`,background:C.surface,padding:14,display:'flex',flexDirection:'column',gap:14,overflowY:'auto' }}>
        <div>
          <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:8 }}>📁 Indexed ({documents.length})</div>
          {documents.length===0
            ? <div style={{ color:C.muted,fontSize:11,lineHeight:1.7 }}>No documents yet.<br/>Go to Documents tab to upload files.</div>
            : documents.map(d=>(
              <div key={d.doc_id} style={{ padding:'7px 9px',background:C.bg,border:`1px solid ${C.border}`,borderRadius:7,marginBottom:5 }}>
                <div style={{ color:C.text,fontSize:11,fontWeight:600,wordBreak:'break-word' }}>{d.filename}</div>
                <div style={{ color:C.muted,fontSize:10 }}>{d.chunks} chunks · {d.pages} pages</div>
              </div>
            ))
          }
        </div>
        <div style={{ borderTop:`1px solid ${C.border}`,paddingTop:12 }}>
          <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:8 }}>💡 Try These</div>
          {QUICK.map(q=>(
            <button key={q} onClick={()=>send(q)} style={{
              width:'100%',textAlign:'left',background:'transparent',
              border:`1px solid ${C.border}`,borderRadius:7,color:C.muted,
              cursor:'pointer',fontSize:10,padding:'6px 9px',marginBottom:4,lineHeight:1.5,
            }}>{q}</button>
          ))}
        </div>
        <div style={{ borderTop:`1px solid ${C.border}`,paddingTop:12,marginTop:'auto' }}>
          <div style={{ color:C.muted,fontSize:9,letterSpacing:2,textTransform:'uppercase',marginBottom:8 }}>🆓 Free Stack</div>
          {[['LLM','Groq LLaMA3'],['Embed','all-MiniLM-L6'],['VectorDB','ChromaDB'],['Search','DuckDuckGo']].map(([k,v])=>(
            <div key={k} style={{ display:'flex',justifyContent:'space-between',marginBottom:5 }}>
              <span style={{ color:C.muted,fontSize:10 }}>{k}</span>
              <span style={{ color:C.accent3,fontSize:10,fontWeight:700 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Chat */}
      <div style={{ flex:1,display:'flex',flexDirection:'column' }}>
        <div style={{ padding:'12px 20px 0' }}><Pipeline active={pActive} stage={pStage}/></div>
        <div style={{ flex:1,overflowY:'auto',padding:'0 20px 16px' }}>
          {messages.map((m,i)=><Message key={i} msg={m}/>)}
          {loading&&<Message msg={{role:'assistant',typing:true}}/>}
          <div ref={endRef}/>
        </div>
        <div style={{ padding:'12px 20px',borderTop:`1px solid ${C.border}`,background:C.surface }}>
          <div style={{ display:'flex',gap:10,alignItems:'flex-end',background:C.bg,border:`1px solid ${C.border}`,borderRadius:11,padding:'10px 14px' }}>
            <textarea value={input} onChange={e=>setInput(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}}
              placeholder="Ask anything across your documents + web (free)..."
              disabled={loading} rows={1}
              style={{ flex:1,background:'none',border:'none',color:C.text,fontSize:13,resize:'none',lineHeight:1.6,minHeight:38,maxHeight:120 }}
            />
            <button onClick={()=>send()} disabled={!input.trim()||loading} style={{
              padding:'8px 16px',borderRadius:8,border:'none',fontWeight:700,fontSize:12,
              background:input.trim()&&!loading?`linear-gradient(135deg,${C.accent},${C.accent2})`:'#1e1e2e',
              color:input.trim()&&!loading?'#fff':C.muted,
              cursor:input.trim()&&!loading?'pointer':'default',
            }}>Send ↑</button>
          </div>
          <div style={{ color:C.muted,fontSize:10,marginTop:5,textAlign:'center' }}>Enter to send · Shift+Enter for newline · Web search auto-triggers for recent queries</div>
        </div>
      </div>
    </div>
  )
}
