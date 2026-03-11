import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
import client, { ingestClient } from '../api/client'

export default function useRepoAnalysis() {
  const navigate = useNavigate()
  const {
    setCurrentStep, setIsProcessing, setError,
    setIngestData, setAnalysisData, setRepoUrl, reset
  } = useAnalysisStore()

  const analyze = async (repoUrl) => {
    reset()
    setRepoUrl(repoUrl)
    setIsProcessing(true)
    setError(null)

    try {
      // Step 1: Ingest — no timeout, can take several minutes
      setCurrentStep(1)
      const ingestRes = await ingestClient.post('/ingest', { repo_url: repoUrl })
      setIngestData(ingestRes.data)

      // Step 2: Analyze — fast, 5 min timeout is fine
      setCurrentStep(2)
      const analyzeRes = await client.post('/analyze', {
        repo_name: ingestRes.data.repo_name,
        commits: ingestRes.data.commits,
        contributors: ingestRes.data.contributors,
        tags: ingestRes.data.tags,
        default_branch: ingestRes.data.default_branch,
        total_commits: ingestRes.data.total_commits,
      })
      setAnalysisData(analyzeRes.data)

      setCurrentStep(3)
      setIsProcessing(false)
      navigate('/results')

    } catch (err) {
      setError(err.message || 'Analysis failed')
      setIsProcessing(false)
      setCurrentStep(0)
    }
  }

  return { analyze }
}