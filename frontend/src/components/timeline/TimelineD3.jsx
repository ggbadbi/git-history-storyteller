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

    const margin = { top: 20, right: 40, bottom: 20, left: 120 }
    const rowHeight = 72
    const height = events.length * rowHeight + margin.top + margin.bottom

    const svg = d3.select(container)
      .append('svg')
      .attr('width', width)
      .attr('height', height)

    const lineX = margin.left

    // Center line
    svg.append('line')
      .attr('x1', lineX).attr('x2', lineX)
      .attr('y1', margin.top).attr('y2', height - margin.bottom)
      .attr('stroke', '#30363d').attr('stroke-width', 2)

    // Events — evenly spaced, NOT date-scaled
    events.forEach((event, i) => {
      const cy = margin.top + i * rowHeight + rowHeight / 2

      const g = svg.append('g')

      // Dot
      g.append('circle')
        .attr('cx', lineX)
        .attr('cy', cy)
        .attr('r', 7)
        .attr('fill', event.color || '#58a6ff')
        .attr('stroke', '#0d1117')
        .attr('stroke-width', 2)

      // Date label (left of line)
      g.append('text')
        .attr('x', lineX - 14)
        .attr('y', cy + 4)
        .attr('text-anchor', 'end')
        .attr('fill', '#484f58')
        .attr('font-size', '11px')
        .attr('font-family', 'monospace')
        .text(formatDate(event.date).slice(0, 12))

      // Title (right of line)
      g.append('text')
        .attr('x', lineX + 18)
        .attr('y', cy - 6)
        .attr('fill', '#e6edf3')
        .attr('font-size', '13px')
        .attr('font-weight', '600')
        .text((event.title || '').slice(0, 55))

      // Description
      g.append('text')
        .attr('x', lineX + 18)
        .attr('y', cy + 12)
        .attr('fill', '#8b949e')
        .attr('font-size', '11px')
        .text((event.description || '').slice(0, 80))
    })

  }, [events])

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1000px', margin: '0 auto' }}>
      <h2 style={{ color: '#e6edf3', fontFamily: 'Lora,serif', marginBottom: '1.5rem' }}>
        Development Timeline
      </h2>
      <div className="card" style={{ overflowY: 'auto', maxHeight: '75vh', padding: '1rem' }}>
        <div ref={ref} style={{ width: '100%' }} />
      </div>
    </div>
  )
}