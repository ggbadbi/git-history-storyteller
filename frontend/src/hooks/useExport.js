import useAnalysisStore from '../store/analysisStore'
import { narrativeToMarkdown, downloadMarkdown } from '../utils/exportUtils'

export default function useExport() {
  const { narrative, analysisData, ingestData } = useAnalysisStore()

  const exportMarkdown = () => {
    const repoName = ingestData?.repo_name || 'repository'
    const content = narrativeToMarkdown(repoName, narrative, analysisData)
    downloadMarkdown(content, `${repoName}-git-story.md`)
  }

  return { exportMarkdown, hasNarrative: !!narrative }
}