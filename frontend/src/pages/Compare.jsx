import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { ingestClient } from '../api/client'
import { computeHealthScore, getScoreColor, getScoreLabel } from '../utils/healthScore'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid
} from 'recharts'

function RepoInput({ label, color, value, onChange, onAnalyze, loading, done }) {
  return (
    <div style={{
      flex: 1, background: '#161b22',
      border: `1px solid ${done ? color : '#30363d'}`,
      borderRadius: '12px', padding: '1.5rem',
      transition: 'border-color 0.3s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
        <span style={{ color, fontWeight: 600, fontSize: '0.9rem' }}>{label}</span>
      </div>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="https://github.com/owner/repo"
        disabled={loading || done}
        onKeyDown={e => e.key === 'Enter' && onAnalyze()}
        style={{
          width: '100%', background: '#0d1117',
          border: '1px solid #30363d', borderRadius: '8px',
          color: '#e6edf3', padding: '0.75rem 1rem',
          fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
          opacity: done ? 0.5 : 1,
        }}
      />
      <button
        onClick={onAnalyze}
        disabled={loading || done || !value.trim()}
        style={{
          marginTop: '0.75rem', width: '100%',
          background: done ? '#1a3a1a' : loading ? '#21262d' : color + '22',
          border: `1px solid ${done ? '#3fb950' : loading ? '#30363d' : color}`,
          color: done ? '#3fb950' : loading ? '#484f58' : color,
          padding: '0.6rem', borderRadius: '8px',
          cursor: loading || done ? 'not-allowed' : 'pointer',
          fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s',
        }}
      >
        {done ? '✓ Analyzed' : loading ? '⏳ Analyzing...' : 'Analyze'}
      </button>
    </div>
  )
}

function StatCompareRow({ label, a, b, colorA, colorB, higher = 'better' }) {
  const max = Math.max(a || 0, b || 0, 1)
  const aWins = higher === 'better' ? (a || 0) >= (b || 0) : (a || 0) <= (b || 0)
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between',
        color: '#8b949e', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
        <span style={{ color: aWins ? colorA : '#8b949e', fontWeight: aWins ? 600 : 400 }}>
          {(a ?? '–').toLocaleString()}
        </span>
        <span style={{ color: '#484f58' }}>{label}</span>
        <span style={{ color: !aWins ? colorB : '#8b949e', fontWeight: !aWins ? 600 : 400 }}>
          {(b ?? '–').toLocaleString()}
        </span>
      </div>
      <div style={{ display: 'flex', height: '6px', borderRadius: '3px', overflow: 'hidden', background: '#21262d' }}>
        <div style={{ width: `${((a || 0) / max) * 50}%`, background: colorA, transition: 'width 0.8s ease' }} />
        <div style={{ flex: 1 }} />
        <div style={{ width: `${((b || 0) / max) * 50}%`, background: colorB, transition: 'width 0.8s ease' }} />
      </div>
    </div>
  )
}

function HealthRing({ score, color, size = 100 }) {
  const r = size * 0.38
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#21262d" strokeWidth={size*0.08} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={size*0.08}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div style={{ position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
        <div style={{ color, fontSize: size * 0.22, fontWeight: 700, fontFamily: 'monospace', lineHeight: 1 }}>
          {score}
        </div>
        <div style={{ color: '#8b949e', fontSize: size * 0.1 }}>{getScoreLabel(score)}</div>
      </div>
    </div>
  )
}

function buildRadarData(a, b) {
  const total = (d) => d?.total_commits || 1
  const norm = (v, max) => Math.round(Math.min((v / max) * 100, 100))
  const maxCommits = Math.max(a?.total_commits || 0, b?.total_commits || 0, 1)
  const maxContrib = Math.max(a?.contributors?.length || 0, b?.contributors?.length || 0, 1)
  const maxMilest  = Math.max(a?.milestones?.length || 0, b?.milestones?.length || 0, 1)
  const testRatioA = ((a?.type_distribution?.test || 0) / total(a)) * 100
  const testRatioB = ((b?.type_distribution?.test || 0) / total(b)) * 100
  const maxTest = Math.max(testRatioA, testRatioB, 1)
  const docRatioA = ((a?.type_distribution?.docs || 0) / total(a)) * 100
  const docRatioB = ((b?.type_distribution?.docs || 0) / total(b)) * 100
  const maxDoc = Math.max(docRatioA, docRatioB, 1)
  return [
    { metric: 'Commits',      A: norm(a?.total_commits || 0, maxCommits), B: norm(b?.total_commits || 0, maxCommits) },
    { metric: 'Contributors', A: norm(a?.contributors?.length || 0, maxContrib), B: norm(b?.contributors?.length || 0, maxContrib) },
    { metric: 'Testing',      A: norm(testRatioA, maxTest), B: norm(testRatioB, maxTest) },
    { metric: 'Docs',         A: norm(docRatioA, maxDoc), B: norm(docRatioB, maxDoc) },
    { metric: 'Milestones',   A: norm(a?.milestones?.length || 0, maxMilest), B: norm(b?.milestones?.length || 0, maxMilest) },
    { metric: 'Health',       A: computeHealthScore(a)?.score || 0, B: computeHealthScore(b)?.score || 0 },
  ]
}

function buildTypeData(a, b) {
  const types = new Set([
    ...Object.keys(a?.type_distribution || {}),
    ...Object.keys(b?.type_distribution || {}),
  ])
  return [...types].map(t => ({
    type: t, A: a?.type_distribution?.[t] || 0, B: b?.type_distribution?.[t] || 0,
  })).sort((x, y) => (y.A + y.B) - (x.A + x.B)).slice(0, 6)
}

const COLOR_A = '#58a6ff'
const COLOR_B = '#f0883e'

const EXAMPLE_PAIRS = [
  { a: 'https://github.com/pallets/flask', b: 'https://github.com/bottlepy/bottle' },
  { a: 'https://github.com/psf/requests', b: 'https://github.com/httpie/cli' },
]

export default function Compare() {
  const navigate = useNavigate()
  const [urlA, setUrlA] = useState('')
  const [urlB, setUrlB] = useState('')
  const [loadingA, setLoadingA] = useState(false)
  const [loadingB, setLoadingB] = useState(false)
  const [dataA, setDataA] = useState(null)
  const [dataB, setDataB] = useState(null)
  const [nameA, setNameA] = useState('')
  const [nameB, setNameB] = useState('')
  const [errorA, setErrorA] = useState('')
  const [errorB, setErrorB] = useState('')

  const analyze = async (url, setLoading, setData, setName, setError) => {
    if (!url.trim()) return
    setLoading(true)
    setError('')
    try {
      const ingest = await ingestClient.post('/ingest', { repo_url: url })
      const analysis = await client.post('/analyze', {
      repo_name: ingest.data.repo_name,
      total_commits: ingest.data.total_commits,
      commits: ingest.data.commits,
      })
      setName(ingest.data.repo_name || url.split('/').pop())
      setData({ ...analysis.data, repo_name: ingest.data.repo_name })
    } catch (e) {
      setError(e?.message || 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  const healthA = dataA ? computeHealthScore(dataA) : null
  const healthB = dataB ? computeHealthScore(dataB) : null
  const bothReady = dataA && dataB
  const radarData = bothReady ? buildRadarData(dataA, dataB) : []
  const typeData  = bothReady ? buildTypeData(dataA, dataB) : []

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117', color: '#e6edf3' }}>
      <div style={{
        background: '#161b22', borderBottom: '1px solid #30363d',
        padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem'
      }}>
        <button onClick={() => navigate('/')} style={{
          background: 'none', border: 'none', color: '#58a6ff',
          cursor: 'pointer', fontSize: '0.9rem', padding: 0,
        }}>← Back</button>
        <h1 style={{ margin: 0, fontSize: '1.1rem', color: '#e6edf3' }}>⚖️ Repository Comparison</h1>
        <span style={{
          background: '#1f2d3d', color: '#58a6ff', fontSize: '0.7rem',
          padding: '0.2rem 0.6rem', borderRadius: '12px', border: '1px solid #1f4a7a'
        }}>BETA</span>
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ marginBottom: '1rem' }}>
          <span style={{ color: '#484f58', fontSize: '0.75rem', marginRight: '0.75rem' }}>Try an example:</span>
          {EXAMPLE_PAIRS.map((pair, i) => (
            <button key={i} onClick={() => { setUrlA(pair.a); setUrlB(pair.b) }}
              style={{
                background: '#161b22', border: '1px solid #30363d',
                color: '#8b949e', padding: '0.25rem 0.75rem',
                borderRadius: '20px', cursor: 'pointer', fontSize: '0.75rem',
                marginRight: '0.5rem', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#58a6ff'; e.currentTarget.style.color = '#58a6ff' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' }}
            >
              {pair.a.split('/').pop()} vs {pair.b.split('/').pop()}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <RepoInput label="Repo A" color={COLOR_A} value={urlA} onChange={setUrlA}
            loading={loadingA} done={!!dataA}
            onAnalyze={() => analyze(urlA, setLoadingA, setDataA, setNameA, setErrorA)} />
          <div style={{ display: 'flex', alignItems: 'center', color: '#484f58', fontWeight: 700, fontSize: '1.2rem', padding: '0 0.5rem' }}>VS</div>
          <RepoInput label="Repo B" color={COLOR_B} value={urlB} onChange={setUrlB}
            loading={loadingB} done={!!dataB}
            onAnalyze={() => analyze(urlB, setLoadingB, setDataB, setNameB, setErrorB)} />
        </div>

        {errorA && <div style={{ color: '#f85149', marginBottom: '0.5rem', fontSize: '0.85rem' }}>⚠ Repo A: {errorA}</div>}
        {errorB && <div style={{ color: '#f85149', marginBottom: '0.5rem', fontSize: '0.85rem' }}>⚠ Repo B: {errorB}</div>}

        {(loadingA || loadingB) && (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#8b949e' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
            Analyzing {loadingA && loadingB ? 'both repos' : loadingA ? 'Repo A' : 'Repo B'}...
            <br /><span style={{ fontSize: '0.8rem' }}>This may take a few minutes</span>
          </div>
        )}

        {bothReady && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', padding: '0 1rem' }}>
              <span style={{ color: COLOR_A, fontWeight: 700, fontSize: '1.1rem' }}>📁 {nameA}</span>
              <span style={{ color: COLOR_B, fontWeight: 700, fontSize: '1.1rem' }}>📁 {nameB}</span>
            </div>

            <div style={{
              display: 'flex', justifyContent: 'space-around', alignItems: 'center',
              background: '#161b22', border: '1px solid #30363d',
              borderRadius: '12px', padding: '2rem', marginBottom: '1rem',
            }}>
              <div style={{ textAlign: 'center' }}>
                <HealthRing score={healthA.score} color={getScoreColor(healthA.score)} size={120} />
                <div style={{ color: COLOR_A, marginTop: '0.5rem', fontWeight: 600 }}>{nameA}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: '#484f58', fontSize: '2rem', fontWeight: 700 }}>VS</div>
                <div style={{ color: '#8b949e', fontSize: '0.75rem', marginTop: '0.5rem' }}>Repository Health</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <HealthRing score={healthB.score} color={getScoreColor(healthB.score)} size={120} />
                <div style={{ color: COLOR_B, marginTop: '0.5rem', fontWeight: 600 }}>{nameB}</div>
              </div>
            </div>

            <div style={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '12px', padding: '1.5rem', marginBottom: '1rem' }}>
              <h3 style={{ color: '#8b949e', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem' }}>Stats Comparison</h3>
              <StatCompareRow label="Total Commits"  a={dataA.total_commits}        b={dataB.total_commits}        colorA={COLOR_A} colorB={COLOR_B} />
              <StatCompareRow label="Contributors"   a={dataA.contributors?.length} b={dataB.contributors?.length} colorA={COLOR_A} colorB={COLOR_B} />
              <StatCompareRow label="Milestones"     a={dataA.milestones?.length}   b={dataB.milestones?.length}   colorA={COLOR_A} colorB={COLOR_B} />
              <StatCompareRow label="Hotspot Files"  a={dataA.hotspots?.length}     b={dataB.hotspots?.length}     colorA={COLOR_A} colorB={COLOR_B} higher="lower" />
              <StatCompareRow label="Dev Phases"     a={dataA.phases?.length}       b={dataB.phases?.length}       colorA={COLOR_A} colorB={COLOR_B} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '12px', padding: '1.5rem' }}>
                <h3 style={{ color: '#e6edf3', fontSize: '1rem', marginBottom: '1rem' }}>Overall Comparison</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#30363d" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: '#8b949e', fontSize: 11 }} />
                    <Radar name={nameA} dataKey="A" stroke={COLOR_A} fill={COLOR_A} fillOpacity={0.2} />
                    <Radar name={nameB} dataKey="B" stroke={COLOR_B} fill={COLOR_B} fillOpacity={0.2} />
                    <Legend formatter={(v) => <span style={{ color: '#8b949e', fontSize: '0.8rem' }}>{v}</span>} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '12px', padding: '1.5rem' }}>
                <h3 style={{ color: '#e6edf3', fontSize: '1rem', marginBottom: '1rem' }}>Commit Types</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={typeData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#21262d" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#8b949e', fontSize: 10 }} />
                    <YAxis dataKey="type" type="category" tick={{ fill: '#8b949e', fontSize: 11 }} width={60} />
                    <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '6px' }} labelStyle={{ color: '#e6edf3' }} />
                    <Bar dataKey="A" name={nameA} fill={COLOR_A} radius={[0, 3, 3, 0]} />
                    <Bar dataKey="B" name={nameB} fill={COLOR_B} radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ background: 'linear-gradient(135deg, #161b22 0%, #1a2233 100%)', border: '1px solid #30363d', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ color: '#8b949e', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem' }}>Summary</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                {[
                  { label: 'More Active', winner: dataA.total_commits >= dataB.total_commits ? nameA : nameB, color: dataA.total_commits >= dataB.total_commits ? COLOR_A : COLOR_B, reason: `${Math.max(dataA.total_commits, dataB.total_commits)} commits` },
                  { label: 'Healthier Codebase', winner: healthA.score >= healthB.score ? nameA : nameB, color: healthA.score >= healthB.score ? COLOR_A : COLOR_B, reason: `Score: ${Math.max(healthA.score, healthB.score)}/100` },
                  { label: 'Better Documented', winner: (dataA.type_distribution?.docs || 0) >= (dataB.type_distribution?.docs || 0) ? nameA : nameB, color: (dataA.type_distribution?.docs || 0) >= (dataB.type_distribution?.docs || 0) ? COLOR_A : COLOR_B, reason: 'More doc commits' },
                  { label: 'More Contributors', winner: (dataA.contributors?.length || 0) >= (dataB.contributors?.length || 0) ? nameA : nameB, color: (dataA.contributors?.length || 0) >= (dataB.contributors?.length || 0) ? COLOR_A : COLOR_B, reason: `${Math.max(dataA.contributors?.length || 0, dataB.contributors?.length || 0)} devs` },
                ].map((item, i) => (
                  <div key={i} style={{ background: '#0d1117', borderRadius: '8px', padding: '0.875rem', border: `1px solid ${item.color}33` }}>
                    <div style={{ color: '#484f58', fontSize: '0.7rem', marginBottom: '0.25rem' }}>{item.label}</div>
                    <div style={{ color: item.color, fontWeight: 700, fontSize: '0.95rem' }}>🏆 {item.winner}</div>
                    <div style={{ color: '#8b949e', fontSize: '0.75rem', marginTop: '0.2rem' }}>{item.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!bothReady && !loadingA && !loadingB && !dataA && !dataB && (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#484f58' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚖️</div>
            <div style={{ fontSize: '1rem', color: '#8b949e', marginBottom: '0.5rem' }}>Enter two GitHub repository URLs to compare them side by side</div>
            <div style={{ fontSize: '0.8rem' }}>Analyzes health score, activity, contributors, commit patterns and more</div>
          </div>
        )}
      </div>
    </div>
  )
}