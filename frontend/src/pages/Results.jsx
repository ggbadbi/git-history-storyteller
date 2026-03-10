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

export default function Results() {
  const navigate = useNavigate()
  const { analysisData, ingestData } = useAnalysisStore()
  const [activeTab, setActiveTab] = useState('story')

  // Redirect if no data
  useEffect(() => {
    if (!analysisData && !ingestData) navigate('/')
  }, [])

  if (!analysisData) {
    return (
      <div style={{padding:'2rem'}}>
        <SkeletonLoader lines={10} />
      </div>
    )
  }

  const repoName = ingestData?.repo_name || analysisData?.repo_name || 'repository'

  return (
    <div style={{minHeight:'100vh', background:'#0d1117'}}>
      <Navbar repoName={repoName} />
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'story' && (
        <NarrativeView repoName={repoName} />
      )}
      {activeTab === 'timeline' && (
        <TimelineD3 events={analysisData.timeline_events} />
      )}
      {activeTab === 'analytics' && (
        <AnalyticsDashboard analysisData={analysisData} />
      )}
      {activeTab === 'contributors' && (
        <ContributorCards contributors={analysisData.contributors} />
      )}
    </div>
  )
}