export default function SkeletonLoader({ lines = 5, width = '100%' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width }}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} style={{
          height: '1rem',
          width: i % 3 === 2 ? '60%' : '100%',
          background: 'linear-gradient(90deg, #21262d 25%, #30363d 50%, #21262d 75%)',
          backgroundSize: '200% 100%',
          borderRadius: '4px',
          animation: 'shimmer 1.5s infinite',
        }} />
      ))}
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  )
}