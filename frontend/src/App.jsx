// frontend/src/App.jsx — Stage 14 with Toast container
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import Results from './pages/Results'
import Compare from './pages/Compare'
import ToastContainer from './components/shared/Toast'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"        element={<Landing />} />
        <Route path="/results" element={<Results />} />
        <Route path="/compare" element={<Compare />} />
      </Routes>
      <ToastContainer />
    </BrowserRouter>
  )
}