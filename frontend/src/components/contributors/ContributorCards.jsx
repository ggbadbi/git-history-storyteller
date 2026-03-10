import ContributorCard from './ContributorCard'
import BusFactorWarning from './BusFactorWarning'

export default function ContributorCards({ contributors }) {
  if (!contributors?.length) return null

  return (
    <div style={{padding:'1.5rem', maxWidth:'1200px', margin:'0 auto'}}>
      <h2 style={{color:'#e6edf3', fontFamily:'Lora,serif', marginBottom:'1rem'}}>
        Contributors
      </h2>
      <BusFactorWarning contributors={contributors} />
      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fill, minmax(320px, 1fr))',
        gap:'1rem'
      }}>
        {contributors.map((c, i) => (
          <ContributorCard key={i} contributor={c} />
        ))}
      </div>
    </div>
  )
}