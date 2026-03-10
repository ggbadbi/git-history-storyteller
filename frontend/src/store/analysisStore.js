import { create } from 'zustand'

const useAnalysisStore = create((set) => ({
  repoUrl: '',
  setRepoUrl: (url) => set({ repoUrl: url }),
  currentStep: 0,
  isProcessing: false,
  error: null,
  ingestData: null,
  analysisData: null,
  narrative: '',
  narrativeStreaming: false,
  setCurrentStep: (step) => set({ currentStep: step }),
  setIsProcessing: (val) => set({ isProcessing: val }),
  setError: (err) => set({ error: err }),
  setIngestData: (data) => set({ ingestData: data }),
  setAnalysisData: (data) => set({ analysisData: data }),
  setNarrative: (text) => set({ narrative: text }),
  appendNarrative: (chunk) => set((state) => ({ narrative: state.narrative + chunk })),
  setNarrativeStreaming: (val) => set({ narrativeStreaming: val }),
  reset: () => set({
    currentStep: 0, isProcessing: false, error: null,
    ingestData: null, analysisData: null, narrative: '',
    narrativeStreaming: false,
  })
}))

export default useAnalysisStore