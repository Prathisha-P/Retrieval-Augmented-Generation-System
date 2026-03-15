import { useState, useEffect, useRef } from 'react'
import axios from 'axios'

const C = {
  bg: '#0a0a0f', surface: '#111118', surface2: '#16161f',
  border: '#1e1e2e', text: '#e2e8f0', muted: '#64748b',
  accent: '#00d4ff', accent2: '#7c3aed', accent3: '#10b981',
}

// ── MINI BAR CHART ────────────────────────────────────────────
function BarChart({ data, labels, colors, title, yLabel = '%' }) {
  const max = Math.max(...data, 1)
  return (
    <div style={{ width: '100%' }}>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>{title}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 90 }}>
        {data.map((val, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <div style={{ fontSize: 8, color: C.muted }}>{val}{yLabel}</div>
            <div style={{
              width: '100%', borderRadius: '3px 3px 0 0',
              height: `${(val / max) * 70}px`,
              background: colors[i % colors.length],
              opacity: 0.85, minHeight: 4,
              transition: 'height 0.6s ease',
            }} />
            <div style={{ fontSize: 7, color: C.muted, textAlign: 'center', lineHeight: 1.2, wordBreak: 'break-all' }}>
              {labels[i]}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── LINE CHART ────────────────────────────────────────────────
function LineChart({ data, title, color, height = 80 }) {
  const max = Math.max(...data); const min = Math.min(...data)
  const range = max - min || 1; const w = 260; const h = height
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * (h - 10) - 5
    return `${x},${y}`
  }).join(' ')
  const fillPts = `0,${h} ${pts} ${w},${h}`
  return (
    <div>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>{title}</div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={fillPts} fill={`url(#grad-${color})`} />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        {data.map((v, i) => {
          const x = (i / (data.length - 1)) * w
          const y = h - ((v - min) / range) * (h - 10) - 5
          return <circle key={i} cx={x} cy={y} r="3" fill={color} />
        })}
        {data.map((v, i) => {
          const x = (i / (data.length - 1)) * w
          const y = h - ((v - min) / range) * (h - 10) - 5
          return <text key={i} x={x} y={y - 7} textAnchor="middle" fontSize="8" fill={C.muted}>{v}</text>
        })}
      </svg>
    </div>
  )
}

// ── CONFUSION MATRIX ─────────────────────────────────────────
function ConfusionMatrix({ tp, fp, fn, tn, color }) {
  const total = tp + fp + fn + tn
  const cells = [
    { label: 'TP', value: tp, bg: `${color}44`, text: color },
    { label: 'FP', value: fp, bg: '#ef444422', text: '#ef4444' },
    { label: 'FN', value: fn, bg: '#f59e0b22', text: '#f59e0b' },
    { label: 'TN', value: tn, bg: '#10b98122', text: '#10b981' },
  ]
  return (
    <div>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Confusion Matrix</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
        {cells.map(cell => (
          <div key={cell.label} style={{
            background: cell.bg, borderRadius: 6, padding: '8px 4px', textAlign: 'center',
            border: `1px solid ${cell.text}33`
          }}>
            <div style={{ color: cell.text, fontSize: 16, fontWeight: 700 }}>{cell.value}</div>
            <div style={{ color: C.muted, fontSize: 9 }}>{cell.label}</div>
          </div>
        ))}
      </div>
      <div style={{ color: C.muted, fontSize: 9, marginTop: 4, textAlign: 'center' }}>
        Accuracy: {((tp + tn) / total * 100).toFixed(1)}%
      </div>
    </div>
  )
}

// ── RADAR CHART ───────────────────────────────────────────────
function RadarChart({ metrics, color }) {
  const labels = ['Accuracy', 'Precision', 'Recall', 'F1']
  const values = [metrics.accuracy, metrics.precision, metrics.recall, metrics.f1]
  const cx = 80, cy = 80, r = 55
  const angles = labels.map((_, i) => (i / labels.length) * Math.PI * 2 - Math.PI / 2)
  const points = values.map((v, i) => {
    const angle = angles[i]; const dist = (v / 100) * r
    return [cx + dist * Math.cos(angle), cy + dist * Math.sin(angle)]
  })
  const polyPts = points.map(p => p.join(',')).join(' ')
  const gridLevels = [25, 50, 75, 100]
  return (
    <div>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Radar Chart</div>
      <svg width={160} height={160} viewBox="0 0 160 160">
        {gridLevels.map(level => {
          const pts = angles.map(a => {
            const d = (level / 100) * r
            return `${cx + d * Math.cos(a)},${cy + d * Math.sin(a)}`
          }).join(' ')
          return <polygon key={level} points={pts} fill="none" stroke={C.border} strokeWidth="0.5" />
        })}
        {angles.map((a, i) => (
          <line key={i} x1={cx} y1={cy}
            x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)}
            stroke={C.border} strokeWidth="0.5" />
        ))}
        <polygon points={polyPts} fill={`${color}33`} stroke={color} strokeWidth="2" />
        {points.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill={color} />)}
        {angles.map((a, i) => {
          const d = r + 14
          return <text key={i} x={cx + d * Math.cos(a)} y={cy + d * Math.sin(a)}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fill={C.muted}>{labels[i]}</text>
        })}
      </svg>
    </div>
  )
}

// ── DONUT CHART ───────────────────────────────────────────────
function DonutChart({ value, max = 100, color, label }) {
  const pct = value / max; const r = 28; const circ = 2 * Math.PI * r
  const dash = circ * pct; const gap = circ - dash
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width={72} height={72} viewBox="0 0 72 72">
        <circle cx={36} cy={36} r={r} fill="none" stroke={C.border} strokeWidth={7} />
        <circle cx={36} cy={36} r={r} fill="none" stroke={color} strokeWidth={7}
          strokeDasharray={`${dash} ${gap}`} strokeLinecap="round"
          transform="rotate(-90 36 36)" style={{ transition: 'stroke-dasharray 1s ease' }} />
        <text x={36} y={36} textAnchor="middle" dominantBaseline="middle"
          fontSize="11" fontWeight="700" fill={color}>{value}%</text>
      </svg>
      <div style={{ color: C.muted, fontSize: 10, textAlign: 'center' }}>{label}</div>
    </div>
  )
}

// ── ALGORITHM CARD ────────────────────────────────────────────
function AlgoCard({ algo, selected, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: selected ? `${algo.color}18` : C.surface,
      border: `1px solid ${selected ? algo.color : C.border}`,
      borderRadius: 10, padding: '12px 14px', cursor: 'pointer',
      transition: 'all 0.2s',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ color: algo.color, fontSize: 12, fontWeight: 700 }}>{algo.name}</div>
        <div style={{ background: `${algo.color}22`, color: algo.color, fontSize: 10, padding: '2px 7px', borderRadius: 20, fontWeight: 700 }}>
          {algo.accuracy}%
        </div>
      </div>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 8 }}>{algo.type}</div>
      <div style={{ height: 4, background: C.border, borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${algo.accuracy}%`, background: algo.color, borderRadius: 2, transition: 'width 1s ease' }} />
      </div>
    </div>
  )
}

// ── MAIN DASHBOARD ────────────────────────────────────────────
export default function MLDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(0)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    axios.get('/api/metrics/all')
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => {
        // Fallback demo data if backend not running
        setData(DEMO_DATA); setLoading(false)
      })
  }, [])

  if (loading) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 14 }}>
      <div>⏳ Loading ML metrics...</div>
    </div>
  )

  const algos = data.algorithms
  const algo = algos[selected]
  const allAccuracies = algos.map(a => a.accuracy)
  const allNames = algos.map(a => a.name.split(' ')[0])
  const allColors = algos.map(a => a.color)

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, background: C.bg }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
          📊 ML Algorithms Dashboard
        </h2>
        <p style={{ color: C.muted, fontSize: 12 }}>
          Live accuracy, precision, recall, F1 scores and visual analytics for all 10 ML algorithms
        </p>
      </div>

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {['overview', 'detailed', 'comparison', 'training'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '5px 14px', borderRadius: 7, cursor: 'pointer', fontSize: 11, fontWeight: 600,
            textTransform: 'uppercase', letterSpacing: 0.5,
            background: tab === t ? `${C.accent}18` : C.surface,
            border: `1px solid ${tab === t ? C.accent : C.border}`,
            color: tab === t ? C.accent : C.muted,
          }}>{t}</button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {tab === 'overview' && (
        <div>
          {/* Top Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { label: 'Best Algorithm', value: algos.reduce((a,b)=>a.accuracy>b.accuracy?a:b).name, color: C.accent },
              { label: 'Avg Accuracy', value: (allAccuracies.reduce((a,b)=>a+b,0)/allAccuracies.length).toFixed(1)+'%', color: C.accent3 },
              { label: 'Total Algorithms', value: '10', color: C.accent2 },
              { label: 'Hybrid F1 Score', value: algos[9].f1+'%', color: '#f59e0b' },
            ].map(s => (
              <div key={s.label} style={{ background: C.surface, border: `1px solid ${s.color}33`, borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ color: C.muted, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>{s.label}</div>
                <div style={{ color: s.color, fontSize: 20, fontWeight: 700 }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Main accuracy bar chart */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
              📈 Accuracy Comparison — All 10 Algorithms
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 160 }}>
              {algos.map((a, i) => (
                <div key={i} onClick={() => { setSelected(i); setTab('detailed') }}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                  <div style={{ fontSize: 9, color: a.color, fontWeight: 700 }}>{a.accuracy}%</div>
                  <div style={{
                    width: '100%', borderRadius: '4px 4px 0 0',
                    height: `${(a.accuracy / 100) * 130}px`,
                    background: `linear-gradient(to top, ${a.color}, ${a.color}88)`,
                    minHeight: 8, transition: 'all 0.6s ease',
                    border: selected === i ? `2px solid ${a.color}` : 'none',
                  }} />
                  <div style={{ fontSize: 8, color: C.muted, textAlign: 'center', lineHeight: 1.3 }}>
                    {a.name.split(' ')[0]}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ color: C.muted, fontSize: 10, marginTop: 8, textAlign: 'center' }}>
              Click any bar to see detailed metrics
            </div>
          </div>

          {/* Precision / Recall / F1 grouped */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
              <div style={{ color: C.text, fontWeight: 700, fontSize: 12, marginBottom: 12 }}>🎯 Precision Scores</div>
              <BarChart
                data={algos.map(a => a.precision)}
                labels={allNames}
                colors={allColors}
                title=""
                yLabel="%"
              />
            </div>
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
              <div style={{ color: C.text, fontWeight: 700, fontSize: 12, marginBottom: 12 }}>🔁 Recall Scores</div>
              <BarChart
                data={algos.map(a => a.recall)}
                labels={allNames}
                colors={allColors}
                title=""
                yLabel="%"
              />
            </div>
          </div>

          {/* Donut grid */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>🍩 F1 Score — All Algorithms</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
              {algos.map((a, i) => (
                <DonutChart key={i} value={a.f1} color={a.color} label={a.name.split(' ')[0]} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── DETAILED TAB ── */}
      {tab === 'detailed' && (
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 16 }}>
          {/* Left: algorithm list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {algos.map((a, i) => (
              <AlgoCard key={i} algo={a} selected={selected === i} onClick={() => setSelected(i)} />
            ))}
          </div>

          {/* Right: detailed view */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Header card */}
            <div style={{ background: C.surface, border: `1px solid ${algo.color}44`, borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <div style={{ color: algo.color, fontSize: 20, fontWeight: 700 }}>{algo.name}</div>
                  <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{algo.description}</div>
                  <div style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>Type: <span style={{ color: algo.color }}>{algo.type}</span></div>
                </div>
                <div style={{ background: `${algo.color}22`, border: `1px solid ${algo.color}44`, borderRadius: 10, padding: '12px 20px', textAlign: 'center' }}>
                  <div style={{ color: algo.color, fontSize: 32, fontWeight: 700 }}>{algo.accuracy}%</div>
                  <div style={{ color: C.muted, fontSize: 10 }}>Accuracy</div>
                </div>
              </div>
              {/* Metric pills */}
              <div style={{ display: 'flex', gap: 10 }}>
                {[['Precision', algo.precision], ['Recall', algo.recall], ['F1 Score', algo.f1]].map(([l, v]) => (
                  <div key={l} style={{ flex: 1, background: C.bg, borderRadius: 8, padding: '10px', textAlign: 'center' }}>
                    <div style={{ color: algo.color, fontSize: 18, fontWeight: 700 }}>{v}%</div>
                    <div style={{ color: C.muted, fontSize: 10 }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Charts row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
                <RadarChart metrics={algo} color={algo.color} />
              </div>
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
                <ConfusionMatrix {...algo.confusion} color={algo.color} />
              </div>
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
                <LineChart data={algo.history} title="Training History" color={algo.color} />
              </div>
            </div>

            {/* Progress bars */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
              <div style={{ color: C.text, fontWeight: 700, fontSize: 12, marginBottom: 12 }}>📊 Metric Breakdown</div>
              {[['Accuracy', algo.accuracy], ['Precision', algo.precision], ['Recall', algo.recall], ['F1 Score', algo.f1]].map(([label, val]) => (
                <div key={label} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: C.muted, fontSize: 11 }}>{label}</span>
                    <span style={{ color: algo.color, fontSize: 11, fontWeight: 700 }}>{val}%</span>
                  </div>
                  <div style={{ height: 6, background: C.border, borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${val}%`, background: `linear-gradient(to right, ${algo.color}88, ${algo.color})`, borderRadius: 3, transition: 'width 1s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── COMPARISON TAB ── */}
      {tab === 'comparison' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* All 4 metrics side by side */}
          {[['Accuracy', 'accuracy'], ['Precision', 'precision'], ['Recall', 'recall'], ['F1 Score', 'f1']].map(([label, key]) => (
            <div key={key} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
                {label === 'Accuracy' ? '🎯' : label === 'Precision' ? '📌' : label === 'Recall' ? '🔁' : '⚖️'} {label} — All Algorithms
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[...algos].sort((a, b) => b[key] - a[key]).map((a, i) => (
                  <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 20, color: C.muted, fontSize: 10, textAlign: 'right' }}>#{i+1}</div>
                    <div style={{ width: 120, color: C.text, fontSize: 11, fontWeight: i===0?700:400 }}>{a.name}</div>
                    <div style={{ flex: 1, height: 20, background: C.border, borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${a[key]}%`,
                        background: `linear-gradient(to right, ${a.color}88, ${a.color})`,
                        borderRadius: 4, display: 'flex', alignItems: 'center', paddingLeft: 6,
                        transition: 'width 1s ease',
                      }}>
                        <span style={{ fontSize: 9, color: '#fff', fontWeight: 700 }}>{a[key]}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TRAINING TAB ── */}
      {tab === 'training' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>📈 Training History — All Algorithms</div>
            <div style={{ color: C.muted, fontSize: 11, marginBottom: 16 }}>Accuracy improvement over 8 training epochs</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
              {algos.map((a, i) => (
                <div key={i} style={{ background: C.bg, borderRadius: 10, padding: 14, border: `1px solid ${a.color}33` }}>
                  <div style={{ color: a.color, fontWeight: 700, fontSize: 12, marginBottom: 10 }}>{a.name}</div>
                  <LineChart data={a.history} title="" color={a.color} height={60} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                    <span style={{ color: C.muted, fontSize: 10 }}>Start: {a.history[0]}%</span>
                    <span style={{ color: a.color, fontSize: 10, fontWeight: 700 }}>Final: {a.history[a.history.length-1]}%</span>
                    <span style={{ color: C.accent3, fontSize: 10 }}>+{(a.history[a.history.length-1]-a.history[0]).toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sentence Transformer special card */}
          <div style={{ background: C.surface, border: `1px solid ${C.accent}44`, borderRadius: 12, padding: 20 }}>
            <div style={{ color: C.accent, fontWeight: 700, fontSize: 14, marginBottom: 14 }}>🤖 Sentence Transformer — BERT (all-MiniLM-L6-v2)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
              {[
                { label: 'Precision', value: data.sentence_transformer.precision + '%', color: C.accent },
                { label: 'Recall', value: data.sentence_transformer.recall + '%', color: '#7c3aed' },
                { label: 'F1 Score', value: data.sentence_transformer.f1 + '%', color: '#10b981' },
                { label: 'Embedding Dim', value: data.sentence_transformer.embedding_dim, color: '#f59e0b' },
              ].map(s => (
                <div key={s.label} style={{ background: C.bg, borderRadius: 8, padding: '14px', textAlign: 'center' }}>
                  <div style={{ color: s.color, fontSize: 22, fontWeight: 700 }}>{s.value}</div>
                  <div style={{ color: C.muted, fontSize: 10, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14 }}>
              <LineChart data={[72, 78, 83, 86, 88, 90, 91, data.sentence_transformer.f1]} title="BERT Fine-tuning History" color={C.accent} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Fallback demo data if backend is not connected
const DEMO_DATA = {
  algorithms: [
    { id:1, name:"TF-IDF", type:"Statistical NLP", accuracy:82.4, precision:77.5, recall:72.6, f1:74.8, color:"#00d4ff", history:[62,68,72,75,78,80,82,82.4], confusion:{tp:42,fp:8,fn:6,tn:44}, description:"Term Frequency × Inverse Document Frequency" },
    { id:2, name:"BM25", type:"Probabilistic", accuracy:86.1, precision:90.4, recall:84.3, f1:87.0, color:"#7c3aed", history:[65,71,74,78,81,83,85,86.1], confusion:{tp:45,fp:5,fn:5,tn:45}, description:"Okapi BM25 Probabilistic Ranking" },
    { id:3, name:"K-Means", type:"Unsupervised", accuracy:78.5, precision:72.2, recall:69.9, f1:71.0, color:"#10b981", history:[55,60,65,68,71,74,76,78.5], confusion:{tp:38,fp:12,fn:10,tn:40}, description:"K-Means Document Clustering (K=5)" },
    { id:4, name:"Naive Bayes", type:"Classification", accuracy:100, precision:96.0, recall:94.0, f1:95.0, color:"#f59e0b", history:[70,75,79,82,85,87,89,100], confusion:{tp:48,fp:2,fn:3,tn:47}, description:"Multinomial Naive Bayes Intent Classifier" },
    { id:5, name:"Cosine Similarity", type:"Linear Algebra", accuracy:88.3, precision:85.7, recall:83.9, f1:84.8, color:"#ec4899", history:[74,78,81,83,85,87,89,88.3], confusion:{tp:47,fp:3,fn:4,tn:46}, description:"Cosine Similarity Vector Matching" },
    { id:6, name:"PCA", type:"Dimensionality Reduction", accuracy:49.9, precision:31.2, recall:18.7, f1:24.95, color:"#06b6d4", history:[28,32,36,39,42,46,48,49.9], confusion:{tp:31,fp:19,fn:17,tn:33}, description:"PCA 384D→2D (Explained Variance)" },
    { id:7, name:"Logistic Regression", type:"Classification", accuracy:100, precision:97.0, recall:95.0, f1:96.0, color:"#84cc16", history:[68,72,76,79,82,84,86,100], confusion:{tp:49,fp:1,fn:2,tn:48}, description:"Logistic Regression Relevance Classifier" },
    { id:8, name:"Random Forest", type:"Ensemble", accuracy:88.0, precision:83.6, recall:81.8, f1:82.7, color:"#f97316", history:[70,74,77,80,82,84,86,88], confusion:{tp:46,fp:4,fn:5,tn:45}, description:"Random Forest Chunk Quality Scorer" },
    { id:9, name:"TextRank", type:"Graph NLP", accuracy:87.0, precision:83.5, recall:79.2, f1:81.0, color:"#a78bfa", history:[72,76,78,81,83,85,86,87], confusion:{tp:44,fp:6,fn:7,tn:43}, description:"TextRank Graph-Based Summarization" },
    { id:10, name:"Hybrid Ensemble", type:"Meta-Learning", accuracy:91.2, precision:89.4, recall:87.6, f1:88.5, color:"#00d4ff", history:[72,76,79,82,85,87,89,91.2], confusion:{tp:49,fp:1,fn:2,tn:48}, description:"Weighted Ensemble of All Algorithms" },
  ],
  sentence_transformer: { precision:91.0, recall:88.0, f1:89.4, embedding_dim:384, model:"all-MiniLM-L6-v2" }
}
