import { useState, useEffect } from 'react'
import axios from 'axios'

const C = {
  bg:'#0a0a0f', surface:'#111118', surface2:'#16161f',
  border:'#1e1e2e', text:'#e2e8f0', muted:'#64748b',
  accent:'#00d4ff', accent2:'#7c3aed', accent3:'#10b981',
}

const ALGO_COLORS = {
  'TF-IDF':              '#00d4ff',
  'BM25':                '#7c3aed',
  'Cosine Similarity':   '#10b981',
  'Naive Bayes':         '#f59e0b',
  'Random Forest':       '#f97316',
  'Logistic Regression': '#84cc16',
  'TextRank':            '#a78bfa',
  'Hybrid Ensemble':     '#ec4899',
}

const INTENT_COLORS = {
  definition: '#00d4ff', comparison: '#7c3aed',
  summary: '#10b981', web_search: '#f59e0b',
  code: '#f97316', factual: '#84cc16',
}

// ── Mini Horizontal Bar ─────────────────────────────────────
function HBar({ label, value, color, rank }) {
  return (
    <div style={{ marginBottom: 7 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 3 }}>
        <div style={{ display:'flex', alignItems:'center', gap: 6 }}>
          {rank && <span style={{ color: C.muted, fontSize: 9, width: 14 }}>#{rank}</span>}
          <span style={{ color: C.text, fontSize: 11 }}>{label}</span>
        </div>
        <span style={{ color, fontSize: 11, fontWeight: 700 }}>{value}%</span>
      </div>
      <div style={{ height: 6, background: C.border, borderRadius: 3 }}>
        <div style={{
          height: '100%', width: `${value}%`, borderRadius: 3,
          background: `linear-gradient(to right, ${color}88, ${color})`,
          transition: 'width 0.8s ease',
        }} />
      </div>
    </div>
  )
}

// ── Spider / Radar ────────────────────────────────────────────
function RadarMini({ scores, color }) {
  const entries = Object.entries(scores)
  const n = entries.length
  const cx = 70, cy = 70, r = 50
  const angles = entries.map((_, i) => (i / n) * Math.PI * 2 - Math.PI / 2)
  const points = entries.map(([, v], i) => {
    const d = (v / 100) * r
    return [cx + d * Math.cos(angles[i]), cy + d * Math.sin(angles[i])]
  })
  const poly = points.map(p => p.join(',')).join(' ')
  const gridPts = (pct) => angles.map(a => {
    const d = (pct / 100) * r
    return `${cx + d * Math.cos(a)},${cy + d * Math.sin(a)}`
  }).join(' ')
  return (
    <svg width={140} height={140} viewBox="0 0 140 140">
      {[25,50,75,100].map(p => <polygon key={p} points={gridPts(p)} fill="none" stroke={C.border} strokeWidth="0.5"/>)}
      {angles.map((a,i) => <line key={i} x1={cx} y1={cy} x2={cx+r*Math.cos(a)} y2={cy+r*Math.sin(a)} stroke={C.border} strokeWidth="0.5"/>)}
      <polygon points={poly} fill={`${color}33`} stroke={color} strokeWidth="1.5"/>
      {points.map((p,i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill={color}/>)}
      {entries.map(([name], i) => {
        const d = r + 16
        return <text key={i} x={cx+d*Math.cos(angles[i])} y={cy+d*Math.sin(angles[i])}
          textAnchor="middle" dominantBaseline="middle" fontSize="6.5" fill={C.muted}
        >{name.split(' ')[0]}</text>
      })}
    </svg>
  )
}

// ── Donut ─────────────────────────────────────────────────────
function Donut({ value, color, size = 56 }) {
  const r = size/2 - 6; const circ = 2*Math.PI*r
  const dash = circ * (value/100)
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.border} strokeWidth="5"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="5"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition:'stroke-dasharray 1s ease' }}/>
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="middle"
        fontSize="9" fontWeight="700" fill={color}>{value}%</text>
    </svg>
  )
}

// ── Trend Sparkline ───────────────────────────────────────────
function Sparkline({ values, color }) {
  if (values.length < 2) return null
  const max = Math.max(...values); const min = Math.min(...values)
  const range = max - min || 1; const w = 120; const h = 30
  const pts = values.map((v, i) => {
    const x = (i / (values.length-1)) * w
    const y = h - ((v-min)/range)*(h-4) - 2
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round"/>
      {values.map((v,i) => {
        const x = (i/(values.length-1))*w
        const y = h-((v-min)/range)*(h-4)-2
        return <circle key={i} cx={x} cy={y} r="2.5" fill={color}/>
      })}
    </svg>
  )
}

// ── Question Card ─────────────────────────────────────────────
function QuestionCard({ record, index, expanded, onToggle }) {
  const sorted = Object.entries(record.scores).sort((a,b) => b[1]-a[1])
  const best = sorted[0]
  const worst = sorted[sorted.length-1]
  const overallColor = record.overall_confidence >= 80 ? C.accent3
    : record.overall_confidence >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <div style={{
      background: C.surface, border: `1px solid ${expanded ? C.accent : C.border}`,
      borderRadius: 12, marginBottom: 12, overflow:'hidden',
      transition:'border-color 0.2s',
    }}>
      {/* Header */}
      <div onClick={onToggle} style={{
        padding:'14px 16px', cursor:'pointer',
        display:'flex', alignItems:'center', gap:12,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: `${overallColor}22`, border: `1px solid ${overallColor}44`,
          display:'flex', alignItems:'center', justifyContent:'center',
          color: overallColor, fontSize: 11, fontWeight: 700,
        }}>Q{record.id}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: C.text, fontSize: 12, fontWeight: 600,
            whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
            {record.question}
          </div>
          <div style={{ display:'flex', gap:8, marginTop:4, flexWrap:'wrap' }}>
            <span style={{ fontSize:10, color: INTENT_COLORS[record.intent]||C.muted,
              background:`${INTENT_COLORS[record.intent]||C.muted}18`,
              padding:'1px 7px', borderRadius:20, fontWeight:600 }}>
              {record.intent}
            </span>
            {record.docs_used > 0 && <span style={{ fontSize:10, color:C.accent3,
              background:`${C.accent3}15`, padding:'1px 7px', borderRadius:20 }}>
              📄 {record.docs_used} docs
            </span>}
            {record.web_searched && <span style={{ fontSize:10, color:'#f59e0b',
              background:'#f59e0b15', padding:'1px 7px', borderRadius:20 }}>
              🌐 web
            </span>}
            <span style={{ fontSize:10, color:C.muted }}>{record.timestamp}</span>
          </div>
        </div>

        {/* Score pills */}
        <div style={{ display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
          <div style={{
            background:`${overallColor}22`, border:`1px solid ${overallColor}44`,
            borderRadius:8, padding:'4px 10px', textAlign:'center',
          }}>
            <div style={{ color:overallColor, fontSize:16, fontWeight:700 }}>{record.overall_confidence}%</div>
            <div style={{ color:C.muted, fontSize:9 }}>Overall</div>
          </div>
          <div style={{ color:C.muted, fontSize:16 }}>{expanded ? '▲' : '▼'}</div>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div style={{ borderTop:`1px solid ${C.border}`, padding:16 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 140px', gap:16 }}>

            {/* Left: All algo scores */}
            <div>
              <div style={{ color:C.muted, fontSize:10, letterSpacing:1,
                textTransform:'uppercase', marginBottom:10 }}>
                📊 Algorithm Scores (Ranked)
              </div>
              {sorted.map(([name, val], i) => (
                <HBar key={name} label={name} value={val}
                  color={ALGO_COLORS[name]||C.accent} rank={i+1} />
              ))}
            </div>

            {/* Middle: Best/Worst + Answer preview */}
            <div>
              <div style={{ color:C.muted, fontSize:10, letterSpacing:1,
                textTransform:'uppercase', marginBottom:10 }}>
                🏆 Performance Highlights
              </div>

              <div style={{ background:C.bg, borderRadius:8, padding:12, marginBottom:10 }}>
                <div style={{ color:C.muted, fontSize:9, marginBottom:4 }}>BEST ALGORITHM</div>
                <div style={{ color:ALGO_COLORS[best[0]]||C.accent, fontWeight:700, fontSize:13 }}>
                  {best[0]}
                </div>
                <div style={{ color:ALGO_COLORS[best[0]]||C.accent, fontSize:20, fontWeight:700 }}>
                  {best[1]}%
                </div>
              </div>

              <div style={{ background:C.bg, borderRadius:8, padding:12, marginBottom:10 }}>
                <div style={{ color:C.muted, fontSize:9, marginBottom:4 }}>LOWEST ALGORITHM</div>
                <div style={{ color:'#ef4444', fontWeight:700, fontSize:13 }}>
                  {worst[0]}
                </div>
                <div style={{ color:'#ef4444', fontSize:20, fontWeight:700 }}>
                  {worst[1]}%
                </div>
              </div>

              <div style={{ background:C.bg, borderRadius:8, padding:10 }}>
                <div style={{ color:C.muted, fontSize:9, marginBottom:4 }}>ANSWER PREVIEW</div>
                <div style={{ color:C.text, fontSize:10, lineHeight:1.6 }}>
                  {record.answer_preview}
                </div>
              </div>
            </div>

            {/* Right: Radar */}
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
              <div style={{ color:C.muted, fontSize:10, letterSpacing:1,
                textTransform:'uppercase' }}>Radar</div>
              <RadarMini scores={record.scores} color={overallColor} />
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, width:'100%' }}>
                {sorted.slice(0,4).map(([name, val]) => (
                  <div key={name} style={{ background:C.bg, borderRadius:6, padding:'6px 8px', textAlign:'center' }}>
                    <div style={{ color:ALGO_COLORS[name]||C.accent, fontSize:13, fontWeight:700 }}>{val}%</div>
                    <div style={{ color:C.muted, fontSize:8 }}>{name.split(' ')[0]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── MAIN COMPONENT ────────────────────────────────────────────
export default function PredictionTracker() {
  const [history, setHistory] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [filter, setFilter] = useState('all')
  const [autoRefresh, setAutoRefresh] = useState(true)

  const load = async () => {
    try {
      const [h, s] = await Promise.all([
        axios.get('/api/predictions/history'),
        axios.get('/api/predictions/summary'),
      ])
      setHistory(h.data.reverse())
      setSummary(s.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(load, 3000)
    return () => clearInterval(interval)
  }, [autoRefresh])

  const clearAll = async () => {
    if (!confirm('Clear all prediction history?')) return
    await axios.delete('/api/predictions/clear')
    setHistory([]); setSummary(null)
  }

  const filtered = filter === 'all' ? history
    : history.filter(h => h.intent === filter)

  const intents = [...new Set(history.map(h => h.intent))]

  // Trend data per algorithm
  const trendData = {}
  if (history.length > 1) {
    const reversed = [...history].reverse()
    Object.keys(ALGO_COLORS).forEach(name => {
      trendData[name] = reversed.map(h => h.scores[name] || 0)
    })
  }

  if (loading) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', color:C.muted }}>
      ⏳ Loading prediction history...
    </div>
  )

  return (
    <div style={{ flex:1, overflowY:'auto', padding:20, background:C.bg }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
        <div>
          <h2 style={{ color:C.text, fontSize:20, fontWeight:700, marginBottom:4 }}>
            🎯 Per-Question ML Prediction Tracker
          </h2>
          <p style={{ color:C.muted, fontSize:12 }}>
            Every question you ask is scored by all 8 ML algorithms in real-time
          </p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <div style={{ width:8, height:8, borderRadius:'50%',
              background: autoRefresh ? C.accent3 : C.muted,
              animation: autoRefresh ? 'glow 2s infinite' : 'none' }}/>
            <span style={{ color:C.muted, fontSize:11 }}>Auto-refresh</span>
            <button onClick={() => setAutoRefresh(!autoRefresh)} style={{
              padding:'3px 10px', borderRadius:6, border:`1px solid ${C.border}`,
              background: autoRefresh ? `${C.accent3}22` : C.surface,
              color: autoRefresh ? C.accent3 : C.muted,
              cursor:'pointer', fontSize:10,
            }}>{autoRefresh ? 'ON' : 'OFF'}</button>
          </div>
          <button onClick={load} style={{
            padding:'6px 14px', borderRadius:8, border:`1px solid ${C.border}`,
            background:C.surface, color:C.text, cursor:'pointer', fontSize:11,
          }}>🔄 Refresh</button>
          <button onClick={clearAll} style={{
            padding:'6px 14px', borderRadius:8, border:'1px solid #ef444444',
            background:'#ef444418', color:'#ef4444', cursor:'pointer', fontSize:11,
          }}>🗑 Clear</button>
        </div>
      </div>

      {history.length === 0 ? (
        /* Empty State */
        <div style={{
          background:C.surface, border:`2px dashed ${C.border}`,
          borderRadius:16, padding:60, textAlign:'center',
        }}>
          <div style={{ fontSize:48, marginBottom:16 }}>💬</div>
          <div style={{ color:C.text, fontSize:16, fontWeight:700, marginBottom:8 }}>
            No questions asked yet
          </div>
          <div style={{ color:C.muted, fontSize:13, marginBottom:24 }}>
            Go to the Chat tab and ask any question. Every answer will be automatically
            tracked here with individual ML algorithm scores.
          </div>
          <div style={{ color:C.accent, fontSize:12 }}>
            Try asking: "What is machine learning?" or "Summarize my documents"
          </div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          {summary && summary.total_questions && (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
              {[
                { label:'Questions Asked', value:summary.total_questions, color:C.accent },
                { label:'Avg Confidence', value:summary.average_confidence+'%', color:C.accent3 },
                { label:'Web Searches', value:summary.web_searches, color:'#f59e0b' },
                { label:'Best Algorithm', value:Object.entries(summary.average_scores||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]?.split(' ')[0]||'N/A', color:C.accent2 },
              ].map(s => (
                <div key={s.label} style={{
                  background:C.surface, border:`1px solid ${s.color}33`,
                  borderRadius:10, padding:'12px 16px',
                }}>
                  <div style={{ color:C.muted, fontSize:10, textTransform:'uppercase', letterSpacing:1, marginBottom:4 }}>{s.label}</div>
                  <div style={{ color:s.color, fontSize:20, fontWeight:700 }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Average scores bar chart */}
          {summary && summary.average_scores && (
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:12, padding:16, marginBottom:16 }}>
              <div style={{ color:C.text, fontWeight:700, fontSize:13, marginBottom:12 }}>
                📊 Average Score Per Algorithm — Across All {summary.total_questions} Questions
              </div>
              <div style={{ display:'flex', alignItems:'flex-end', gap:6, height:100 }}>
                {Object.entries(summary.average_scores).sort((a,b)=>b[1]-a[1]).map(([name, val]) => (
                  <div key={name} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                    <div style={{ fontSize:9, color:ALGO_COLORS[name]||C.accent, fontWeight:700 }}>{val}%</div>
                    <div style={{
                      width:'100%', borderRadius:'3px 3px 0 0',
                      height:`${(val/100)*80}px`, minHeight:4,
                      background:`linear-gradient(to top, ${ALGO_COLORS[name]||C.accent}88, ${ALGO_COLORS[name]||C.accent})`,
                      transition:'height 0.8s ease',
                    }}/>
                    <div style={{ fontSize:7, color:C.muted, textAlign:'center', lineHeight:1.3 }}>
                      {name.split(' ')[0]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trend lines */}
          {history.length >= 2 && (
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:12, padding:16, marginBottom:16 }}>
              <div style={{ color:C.text, fontWeight:700, fontSize:13, marginBottom:12 }}>
                📈 Score Trend — Each Algorithm Over Time
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
                {Object.entries(trendData).map(([name, vals]) => (
                  <div key={name} style={{ background:C.bg, borderRadius:8, padding:10 }}>
                    <div style={{ color:ALGO_COLORS[name]||C.accent, fontSize:10, fontWeight:700, marginBottom:6 }}>{name}</div>
                    <Sparkline values={vals} color={ALGO_COLORS[name]||C.accent} />
                    <div style={{ display:'flex', justifyContent:'space-between', marginTop:4 }}>
                      <span style={{ color:C.muted, fontSize:9 }}>Q1: {vals[0]}%</span>
                      <span style={{ color:ALGO_COLORS[name]||C.accent, fontSize:9, fontWeight:700 }}>
                        Latest: {vals[vals.length-1]}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Intent filter */}
          <div style={{ display:'flex', gap:6, marginBottom:14, flexWrap:'wrap' }}>
            <span style={{ color:C.muted, fontSize:11, alignSelf:'center' }}>Filter:</span>
            {['all', ...intents].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding:'4px 12px', borderRadius:20, cursor:'pointer', fontSize:10, fontWeight:600,
                background: filter===f ? `${INTENT_COLORS[f]||C.accent}22` : C.surface,
                border: `1px solid ${filter===f ? INTENT_COLORS[f]||C.accent : C.border}`,
                color: filter===f ? INTENT_COLORS[f]||C.accent : C.muted,
              }}>{f === 'all' ? `All (${history.length})` : `${f} (${history.filter(h=>h.intent===f).length})`}</button>
            ))}
          </div>

          {/* Question cards */}
          <div>
            {filtered.map((record) => (
              <QuestionCard
                key={record.id}
                record={record}
                index={record.id}
                expanded={expanded === record.id}
                onToggle={() => setExpanded(expanded === record.id ? null : record.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
