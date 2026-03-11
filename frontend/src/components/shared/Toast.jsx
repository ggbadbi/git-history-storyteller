// frontend/src/components/shared/Toast.jsx
// Global toast notification system
import { useState, useEffect, useCallback } from 'react'

let toastId = 0
let globalShowToast = null

export function showToast(message, type = 'success', duration = 3000) {
  if (globalShowToast) globalShowToast(message, type, duration)
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([])

  globalShowToast = useCallback((message, type, duration) => {
    const id = ++toastId
    setToasts(prev => [...prev, { id, message, type, leaving: false }])
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, leaving: true } : t))
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 250)
    }, duration)
  }, [])

  const colors = {
    success: { bg: '#1a3a1a', border: '#3fb950', icon: '✓' },
    error:   { bg: '#3a1a1a', border: '#f85149', icon: '✕' },
    info:    { bg: '#1a2a3a', border: '#58a6ff', icon: 'ℹ' },
  }

  return (
    <div style={{
      position: 'fixed', bottom: '1.5rem', right: '1.5rem',
      zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '0.5rem',
    }}>
      {toasts.map(toast => {
        const c = colors[toast.type] || colors.info
        return (
          <div
            key={toast.id}
            className={`toast${toast.leaving ? ' leaving' : ''}`}
            style={{
              background: c.bg,
              border: `1px solid ${c.border}`,
              borderRadius: '8px',
              padding: '0.65rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.85rem',
              color: '#e6edf3',
              boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              minWidth: '200px',
              maxWidth: '320px',
            }}
          >
            <span style={{ color: c.border, fontWeight: 700, fontSize: '0.9rem' }}>{c.icon}</span>
            {toast.message}
          </div>
        )
      })}
    </div>
  )
}