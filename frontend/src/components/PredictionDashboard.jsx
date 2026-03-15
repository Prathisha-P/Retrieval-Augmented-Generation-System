import { useState, useEffect } from 'react'
import axios from 'axios'

const C = {
  bg: '#0a0a0f', surface: '#111118', surface2: '#16161f',
  border: '#1e1e2e', text: '#e2e8f0', muted: '#64748b',
  accent: '#00d4ff', accent2: '#7c3aed', accent3: '#10b981',
}

const ALGO_META = {
  tfidf:               { label: 'TF-IDF',              color: '#00d4ff', desc: 'Keyword ranking' },
  bm25:                { label: 'BM25',                 color: '#7c3aed', desc: 'Probabilistic search' },
  cosine:              { label: 'Cosine Similarity',    color: '#10b981', desc: 'Vector similarity' },
  naive_bayes:         { label: 'Naive Bayes',          color: '#f59e0b', desc: 'Intent classification' },
  logistic_regression: { label: 'Logistic Regression',  color: '#ec4899', desc: 'Relevance scoring' },
  random_forest:       { label: 'Random Forest',        color: '#f97316', desc: 'Chunk quality' },
  textrank:            { label: 'TextRank',             color: '#a78bfa', desc: 'Summarization' },
  bert_embedding:      { label: 'BERT Embedding',       color: '#06b6d4', desc: 'Semantic vectors' },
  kmeans:              { label: 'K-Means',              color: '#84cc16', desc: 'Topic clustering' },
  hybrid:              { label: 'Hybrid Ensemble',      color: '#ff6b6b', desc: 'Combined score' },
}

const INTENT_COLORS = {
  definition: '#00d4ff', comparison: '#7c3aed', summary: '#10b981',
  web_search: '#f59e0b', code: '#ec4899', factual: '#84cc16',
}

// ── HORIZONTAL BAR ─────────────────────────────────────────
function HBar({ label, value, color, desc, rank }) {
  const pct = Math.round(value * 100)
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {rank && <span style={{ color: C.muted, fontSize: 10, width: 16 }}>#{rank}</span>}
          <span style={{ color: C.text, fontSize: 12, fontWeight: 600 }}>{label}</span>
          <span style={{ color: C.muted, fontSize: 10 }}>{desc}</span>
        </div>
        <span style={{
          color: color, fontSize: 12, fontWeight: 700,
          background: `${color}18`, padding: '2px 8px', borderRadius: 20,
          minWidth: 48, textAlign: 'center'
        }}>{pct}%</span>
      </div>
      <div style={{ height: 8, background: C.border, borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: `linear-gradient(to right, ${color}88, ${color})`,
          borderRadius: 4,
          transition: 'width 0.8s ease',
          minWidth: pct > 0 ? 4 : 0,
        }} />
      </div>
    </div>
  )
}

// ── RADAR CHART ────────────────────────────────────────────
function RadarChart({ scores }) {
  const keys = Object.keys(ALGO_META)
  const values = keys.map(k => scores[k] || 0)
  const n = keys.length
  const cx = 110, cy = 110, r = 80
  const angles = keys.map((_, i) => (i / n) * Math.PI * 2 - Math.PI / 2)
  const points = values.map((v, i) => {
    const a = angles[i]; const d = v * r
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)]
  })
  const polyPts = points.map(p => p.join(',')).join(' ')
  const gridLevels = [0.25, 0.5, 0.75, 1.0]
  return (
    <svg width={220} height={220} viewBox="0 0 220 220">
      {gridLevels.map(level => {
        const gpts = angles.map(a => `${cx + level*r*Math.cos(a)},${cy + level*r*Math.sin(a)}`).join(' ')
        return <polygon key={level} points={gpts} fill="none" stroke={C.border} strokeWidth="0.8" />
      })}
      {angles.map((a, i) => (
        <line key={i} x1={cx} y1={cy} x2={cx+r*Math.cos(a)} y2={cy+r*Math.sin(a)} stroke={C.border} strokeWidth="0.5" />
      ))}
      <defs>
        <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={C.accent} stopOpacity="0.4" />
          <stop offset="100%" stopColor={C.accent2} stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <polygon points={polyPts} fill="url(#radarFill)" stroke={C.accent} strokeWidth="2" />
      {points.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="3" fill={ALGO_META[keys[i]].color} />
      ))}
      {angles.map((a, i) => {
        const d = r + 16
        const label = ALGO_META[keys[i]].label.split(' ')[0]
        return (
          <text key={i} x={cx + d*Math.cos(a)} y={cy + d*Math.sin(a)}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="7" fill={C.muted}>{label}</text>
        )
      })}
    </svg>
  )
}

// ── MINI DONUT ─────────────────────────────────────────────
function MiniDonut({ value, color, label }) {
  const pct = Math.round(value * 100)
  const r = 22, circ = 2 * Math.PI * r
  const dash = circ * value, gap = circ - dash
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
      <svg width={56} height={56} viewBox="0 0 56 56">
        <circle cx={28} cy={28} r={r} fill="none" stroke={C.border} strokeWidth={5} />
        <circle cx={28} cy={28} r={r} fill="none" stroke={color} strokeWidth={5}
          strokeDasharray={`${dash} ${gap}`} strokeLinecap="round"
          transform="rotate(-90 28 28)" style={{ transition: 'stroke-dasharray 1s ease' }} />
        <text x={28} y={28} textAnchor="middle" dominantBaseline="middle"
          fontSize="10" fontWeight="700" fill={color}>{pct}%</text>
      </svg>
      <span style={{ color: C.muted, fontSize: 9, textAlign: 'center', lineHeight: 1.3 }}>
        {ALGO_META[label]?.label.split(' ')[0] || label}
      </span>
    </div>
  )
}

// ── QUESTION CARD ──────────────────────────────────────────
function QuestionCard({ record, index, expanded, onToggle }) {
  const scores = record.algorithm_scores || {}
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const topAlgo = sorted[0]
  const hybridScore = scores.hybrid || 0
  const intentColor = INTENT_COLORS[record.intent] || C.muted

  return (
    <div style={{
      background: C.surface,
      border: `1px solid ${expanded ? C.accent : C.border}`,
      borderLeft: `3px solid ${C.accent}`,
      borderRadius: 12, marginBottom: 12,
      transition: 'all 0.2s',
    }}>
      {/* Header — always visible */}
      <div onClick={onToggle} style={{
        padding: '14px 18px', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: `${C.accent}22`, border: `1px solid ${C.accent}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: C.accent, fontSize: 11, fontWeight: 700
        }}>Q{index + 1}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: C.text, fontSize: 13, fontWeight: 600, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {record.question}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ background: `${intentColor}18`, color: intentColor, fontSize: 10, padding: '1px 7px', borderRadius: 20, fontWeight: 600 }}>
              {record.intent}
            </span>
            {record.docs_used > 0 && (
              <span style={{ background: `${C.accent3}15`, color: C.accent3, fontSize: 10, padding: '1px 7px', borderRadius: 20 }}>
                📄 {record.docs_used} chunks
              </span>
            )}
            {record.web_searched && (
              <span style={{ background: '#f59e0b15', color: '#f59e0b', fontSize: 10, padding: '1px 7px', borderRadius: 20 }}>
                🌐 Web
              </span>
            )}
            {topAlgo && (
              <span style={{ background: `${ALGO_META[topAlgo[0]]?.color || C.muted}18`, color: ALGO_META[topAlgo[0]]?.color || C.muted, fontSize: 10, padding: '1px 7px', borderRadius: 20 }}>
                🏆 {ALGO_META[topAlgo[0]]?.label || topAlgo[0]}
              </span>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ color: C.accent, fontSize: 20, fontWeight: 700 }}>
            {Math.round(hybridScore * 100)}%
          </div>
          <div style={{ color: C.muted, fontSize: 9 }}>hybrid score</div>
        </div>

        <div style={{ color: C.muted, fontSize: 16 }}>{expanded ? '▲' : '▼'}</div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${C.border}` }}>
          <div style={{ paddingTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

            {/* Left: All algorithm bars */}
            <div>
              <div style={{ color: C.muted, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 }}>
                📊 All 10 Algorithm Scores — This Question
              </div>
              {sorted.map(([key, val], i) => {
                const meta = ALGO_META[key] || { label: key, color: C.muted, desc: '' }
                return (
                  <HBar key={key} label={meta.label} value={val}
                    color={meta.color} desc={meta.desc} rank={i + 1} />
                )
              })}
            </div>

            {/* Right: Radar + donuts */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ color: C.muted, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>
                  🕸 Radar Chart
                </div>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <RadarChart scores={scores} />
                </div>
              </div>

              <div>
                <div style={{ color: C.muted, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>
                  🍩 Score Breakdown
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {Object.entries(scores).map(([key, val]) => (
                    <MiniDonut key={key} value={val} color={ALGO_META[key]?.color || C.muted} label={key} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Answer preview */}
          <div style={{ marginTop: 14, background: C.bg, borderRadius: 8, padding: 12, border: `1px solid ${C.border}` }}>
            <div style={{ color: C.muted, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>Answer Preview</div>
            <div style={{ color: C.text, fontSize: 12, lineHeight: 1.6 }}>{record.answer_preview}...</div>
          </div>

          <div style={{ color: C.muted, fontSize: 10, marginTop: 8, textAlign: 'right' }}>
            {new Date(record.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  )
}

// ── COMPARISON CHART ───────────────────────────────────────
function ComparisonChart({ predictions }) {
  if (!predictions || predictions.length < 2) return null
  const last5 = predictions.slice(-5)
  const algoKeys = Object.keys(ALGO_META)

  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, marginBottom: 16 }}>
      <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
        📈 Algorithm Scores Across Last {last5.length} Questions
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr>
              <th style={{ color: C.muted, padding: '6px 10px', textAlign: 'left', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' }}>Algorithm</th>
              {last5.map((p, i) => (
                <th key={i} style={{ color: C.muted, padding: '6px 8px', textAlign: 'center', borderBottom: `1px solid ${C.border}`, maxWidth: 100 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 80, fontSize: 9 }}>
                    Q{predictions.indexOf(p) + 1}: {p.question.slice(0, 20)}...
                  </div>
                </th>
              ))}
              <th style={{ color: C.muted, padding: '6px 8px', textAlign: 'center', borderBottom: `1px solid ${C.border}` }}>Avg</th>
            </tr>
          </thead>
          <tbody>
            {algoKeys.map(key => {
              const meta = ALGO_META[key]
              const vals = last5.map(p => (p.algorithm_scores?.[key] || 0) * 100)
              const avg = vals.reduce((a, b) => a + b, 0) / vals.length
              return (
                <tr key={key}>
                  <td style={{ padding: '6px 10px', borderBottom: `1px solid ${C.border}22` }}>
                    <span style={{ color: meta.color, fontWeight: 600 }}>{meta.label}</span>
                  </td>
                  {vals.map((val, i) => (
                    <td key={i} style={{ padding: '6px 8px', textAlign: 'center', borderBottom: `1px solid ${C.border}22` }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                        <span style={{ color: meta.color, fontWeight: 700 }}>{val.toFixed(0)}%</span>
                        <div style={{ width: 40, height: 3, background: C.border, borderRadius: 2 }}>
                          <div style={{ height: '100%', width: `${val}%`, background: meta.color, borderRadius: 2 }} />
                        </div>
                      </div>
                    </td>
                  ))}
                  <td style={{ padding: '6px 8px', textAlign: 'center', borderBottom: `1px solid ${C.border}22` }}>
                    <span style={{
                      color: meta.color, fontWeight: 700,
                      background: `${meta.color}18`, padding: '2px 8px', borderRadius: 12
                    }}>{avg.toFixed(1)}%</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── MAIN COMPONENT ─────────────────────────────────────────
export default function PredictionDashboard() {
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [tab, setTab] = useState('questions')
  const [filter, setFilter] = useState('all')

  const fetchPredictions = async () => {
    try {
      const r = await axios.get('/api/predictions/all')
      setPredictions(r.data.reverse())
    } catch {
      setPredictions([])
    }
    setLoading(false)
  }

  useEffect(() => { fetchPredictions() }, [])

  const handleClear = async () => {
    if (!confirm('Clear all prediction history?')) return
    await axios.delete('/api/predictions/clear')
    setPredictions([])
  }

  const filtered = filter === 'all'
    ? predictions
    : predictions.filter(p => p.intent === filter)

  const intents = [...new Set(predictions.map(p => p.intent))]

  const avgScores = {}
  if (predictions.length > 0) {
    Object.keys(ALGO_META).forEach(key => {
      const vals = predictions.map(p => (p.algorithm_scores?.[key] || 0) * 100)
      avgScores[key] = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
    })
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, background: C.bg }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ color: C.text, fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
            🎯 Per-Question Prediction Tracker
          </h2>
          <p style={{ color: C.muted, fontSize: 12 }}>
            Every question you ask shows individual scores for all 10 ML algorithms
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={fetchPredictions} style={{
            padding: '7px 14px', borderRadius: 8, border: `1px solid ${C.accent}`,
            background: `${C.accent}15`, color: C.accent,
            cursor: 'pointer', fontSize: 11, fontWeight: 600,
          }}>🔄 Refresh</button>
          <button onClick={handleClear} style={{
            padding: '7px 14px', borderRadius: 8, border: `1px solid #ef4444`,
            background: '#ef444415', color: '#ef4444',
            cursor: 'pointer', fontSize: 11, fontWeight: 600,
          }}>🗑 Clear All</button>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 20 }}>
        {[
          { label: 'Questions Asked', value: predictions.length, color: C.accent },
          { label: 'Avg Hybrid Score', value: avgScores['hybrid'] ? avgScores['hybrid'] + '%' : '—', color: '#ff6b6b' },
          { label: 'Best Algorithm', value: Object.entries(avgScores).sort((a,b)=>b[1]-a[1])[0]?.[0] ? ALGO_META[Object.entries(avgScores).sort((a,b)=>b[1]-a[1])[0][0]]?.label.split(' ')[0] : '—', color: C.accent3 },
          { label: 'Avg BERT Score', value: avgScores['bert_embedding'] ? avgScores['bert_embedding'] + '%' : '—', color: '#06b6d4' },
          { label: 'Avg BM25 Score', value: avgScores['bm25'] ? avgScores['bm25'] + '%' : '—', color: C.accent2 },
        ].map(s => (
          <div key={s.label} style={{ background: C.surface, border: `1px solid ${s.color}33`, borderRadius: 10, padding: '12px 14px' }}>
            <div style={{ color: C.muted, fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 18, fontWeight: 700 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {['questions', 'comparison', 'averages'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '5px 14px', borderRadius: 7, cursor: 'pointer',
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5,
            background: tab === t ? `${C.accent}18` : C.surface,
            border: `1px solid ${tab === t ? C.accent : C.border}`,
            color: tab === t ? C.accent : C.muted,
          }}>{t === 'questions' ? '📋 Questions' : t === 'comparison' ? '📊 Comparison' : '📈 Averages'}</button>
        ))}
      </div>

      {/* No data message */}
      {predictions.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>💬</div>
          <div style={{ color: C.text, fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
            No predictions yet!
          </div>
          <div style={{ color: C.muted, fontSize: 13 }}>
            Go to the <strong style={{ color: C.accent }}>💬 Chat</strong> tab and ask a question.
            <br />Each question will automatically appear here with all 10 algorithm scores.
          </div>
        </div>
      )}

      {/* Questions Tab */}
      {tab === 'questions' && predictions.length > 0 && (
        <div>
          {/* Intent filter */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
            <button onClick={() => setFilter('all')} style={{
              padding: '4px 12px', borderRadius: 20, cursor: 'pointer',
              fontSize: 11, fontWeight: 600,
              background: filter === 'all' ? `${C.accent}22` : C.surface,
              border: `1px solid ${filter === 'all' ? C.accent : C.border}`,
              color: filter === 'all' ? C.accent : C.muted,
            }}>All ({predictions.length})</button>
            {intents.map(intent => (
              <button key={intent} onClick={() => setFilter(intent)} style={{
                padding: '4px 12px', borderRadius: 20, cursor: 'pointer',
                fontSize: 11, fontWeight: 600,
                background: filter === intent ? `${INTENT_COLORS[intent] || C.muted}22` : C.surface,
                border: `1px solid ${filter === intent ? (INTENT_COLORS[intent] || C.muted) : C.border}`,
                color: filter === intent ? (INTENT_COLORS[intent] || C.muted) : C.muted,
              }}>{intent} ({predictions.filter(p => p.intent === intent).length})</button>
            ))}
          </div>

          {filtered.map((record, i) => (
            <QuestionCard
              key={i} record={record} index={predictions.indexOf(record)}
              expanded={expanded === i} onToggle={() => setExpanded(expanded === i ? null : i)}
            />
          ))}
        </div>
      )}

      {/* Comparison Tab */}
      {tab === 'comparison' && predictions.length > 0 && (
        <ComparisonChart predictions={[...predictions].reverse()} />
      )}

      {/* Averages Tab */}
      {tab === 'averages' && predictions.length > 0 && (
        <div>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
              📊 Average Algorithm Scores Across All {predictions.length} Questions
            </div>
            {Object.entries(avgScores)
              .sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))
              .map(([key, val], i) => {
                const meta = ALGO_META[key] || { label: key, color: C.muted, desc: '' }
                return (
                  <HBar key={key} label={meta.label} value={parseFloat(val) / 100}
                    color={meta.color} desc={meta.desc} rank={i + 1} />
                )
              })}
          </div>

          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
              🍩 Average Score Donuts
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
              {Object.entries(avgScores).map(([key, val]) => (
                <MiniDonut key={key} value={parseFloat(val) / 100}
                  color={ALGO_META[key]?.color || C.muted} label={key} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
