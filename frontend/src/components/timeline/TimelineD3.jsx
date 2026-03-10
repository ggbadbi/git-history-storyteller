import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { formatDate } from '../../utils/dateUtils'

export default function TimelineD3({ events }) {
  const ref = useRef()

  useEffect(() => {
    if (!events?.length || !ref.current) return

    const container = ref.current
    const width = container.clientWidth || 800
    d3.select(container).selectAll('*').remove()

    const margin = { top: 20, right: 40, bottom: 20, left: 160 }
    const rowHeight = 48
    const height = events.length * rowHeight + margin.top + margin.bottom

    const svg = d3.select(container)
      .append('svg')
      .attr('width', width)
      .attr('height', height)

    const dates = events.map(e => new Date(e.date))
    const y = d3.scaleTime()
      .domain([d3.min(dates), d3.max(dates)])
      .range([margin.top, height - margin.bottom])

    // Center line
    svg.append('line')
      .attr('x1', margin.left).attr('x2', margin.left)
      .attr('y1', margin.top).attr('y2', height - margin.bottom)
      .attr('stroke', '#30363d').attr('stroke-width', 2)

    // Events
    const g = svg.selectAll('.event')
      .data(events)
      .enter()
      .append('g')
      .attr('class', 'event')
      .attr('transform', d => `translate(0, ${y(new Date(d.date))})`)

    // Dot
    g.append('circle')
      .attr('cx', margin.left)
      .attr('cy', 0)
      .attr('r', 6)
      .attr('fill', d => d.color || '#58a6ff')
      .attr('stroke', '#0d1117')
      .attr('stroke-width', 2)

    // Date label (left)
    g.append('text')
      .attr('x', margin.left - 12)
      .attr('y', 4)
      .attr('text-anchor', 'end')
      .attr('fill', '#484f58')
      .attr('font-size', '11px')
      .attr('font-family', 'monospace')
      .text(d => formatDate(d.date).slice(0, 8))

    // Title (right)
    g.append('text')
      .attr('x', margin.left + 16)
      .attr('y', -2)
      .attr('fill', '#e6edf3')
      .attr('font-size', '12px')
      .attr('font-weight', '600')
      .text(d => d.title?.slice(0, 50))

    // Description
    g.append('text')
      .attr('x', margin.left + 16)
      .attr('y', 13)
      .attr('fill', '#8b949e')
      .attr('font-size', '11px')
      .text(d => d.description?.slice(0, 70))

  }, [events])

  return (
    <div style={{padding:'1.5rem', maxWidth:'1000px', margin:'0 auto'}}>
      <h2 style={{color:'#e6edf3', fontFamily:'Lora,serif', marginBottom:'1.5rem'}}>
        Development Timeline
      </h2>
      <div className="card" style={{overflowY:'auto', maxHeight:'70vh', padding:'1rem'}}>
        <div ref={ref} style={{width:'100%'}} />
      </div>
    </div>
  )
}