// frontend/src/pages/Results.jsx — Stage 14 polished with empty states + transitions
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
import EmptyState from '../components/shared/EmptyState'
import ShareButton from '../components/shared/ShareButton'
import ExportPDFButton from '../components/shared/ExportPDFButton'
import { decodeResultsFromUrl } from '../utils/shareUtils'

export default function Results() {
  const navigate = useNavigate()
  const { analysisData, ingestData, setAnalysisData, setRepoUrl } = useAnalysisStore()
  const [activeTab, setActiveTab] = useState('story')
  const [tabKey, setTabKey] = useState(0) // force re-animation on tab change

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

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setTabKey(k => k + 1)
  }

  if (!analysisData) {
    return <div style={{ padding: '2rem' }}><SkeletonLoader lines={10} /></div>
  }

  const repoName = ingestData?.repo_name || analysisData?.repo_name || 'repository'

  const renderTab = () => {
    const props = { key: tabKey, className: 'page-enter' }
    switch (activeTab) {
      case 'story':
        return <NarrativeView repoName={repoName} />
      case 'timeline':
        return analysisData.timeline_events?.length
          ? <TimelineD3 events={analysisData.timeline_events} />
          : <EmptyState icon="📅" title="No timeline data" description="Timeline events could not be generated for this repository." />
      case 'analytics':
        return <AnalyticsDashboard analysisData={analysisData} />
      case 'contributors':
        return <ContributorCards contributors={analysisData.contributors} />
      default:
        return null
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117' }}>
      <Navbar repoName={repoName} />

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

      <TabBar activeTab={activeTab} onTabChange={handleTabChange} />

      <div key={tabKey} className="page-enter">
        {renderTab()}
      </div>
    </div>
  )
}