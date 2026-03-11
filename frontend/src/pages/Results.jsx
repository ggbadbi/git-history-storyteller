import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
import Navbar from '../components/shared/Navbar'
import TabBar from '../components/shared/TabBar'
import NarrativeView from '../components/narrative/NarrativeView'
import TimelineD3 from '../components/timeline/TimelineD3'
import AnalyticsDashboard from '../components/analytics/AnalyticsDashboard'
import ContributorCards from '../components/contributors/ContributorCards'
import SkeletonLoader from '../components/shared/SkeletonLoader'
import ShareButton from '../components/shared/ShareButton'
import ExportPDFButton from '../components/shared/ExportPDFButton'
import { decodeResultsFromUrl } from '../utils/shareUtils'

export default function Results() {
  const navigate = useNavigate()
  const { analysisData, ingestData, setAnalysisData, setRepoUrl } = useAnalysisStore()
  const [activeTab, setActiveTab] = useState('story')

  // Load from shared URL if present
  useEffect(() => {
    if (!analysisData) {
      const shared = decodeResultsFromUrl()
      if (shared) {
        setRepoUrl(shared.r || '')
        setAnalysisData(shared.a)
      } else {
        navigate('/')
      }
    }
  }, [])

  if (!analysisData) {
    return <div style={{ padding: '2rem' }}><SkeletonLoader lines={10} /></div>
  }

  const repoName = ingestData?.repo_name || analysisData?.repo_name || 'repository'

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117' }}>
      <Navbar repoName={repoName} />

      {/* Action buttons bar */}
      <div style={{
        background: '#161b22',
        borderBottom: '1px solid #30363d',
        padding: '0.5rem 1.5rem',
        display: 'flex',
        gap: '0.5rem',
        justifyContent: 'flex-end',
        alignItems: 'center',
      }}>
        <ShareButton />
        <ExportPDFButton />
      </div>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'story' && <NarrativeView repoName={repoName} />}
      {activeTab === 'timeline' && <TimelineD3 events={analysisData.timeline_events} />}
      {activeTab === 'analytics' && <AnalyticsDashboard analysisData={analysisData} />}
      {activeTab === 'contributors' && <ContributorCards contributors={analysisData.contributors} />}
    </div>
  )
}