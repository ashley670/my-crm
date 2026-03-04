import { useState } from 'react'
import LeadCard from './LeadCard'
import { STAGE_COLORS } from '../constants'

export default function StageColumn({ stage, leads, onCardClick, onDrop }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const colors = STAGE_COLORS[stage]

  function handleDragOver(e) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setIsDragOver(true)
  }

  function handleDrop(e) {
    e.preventDefault()
    setIsDragOver(false)
    onDrop(e, stage)
  }

  return (
    <div
      className={`w-72 flex-shrink-0 flex flex-col h-full rounded-xl transition-all duration-150 ${
        isDragOver ? 'ring-2 ring-indigo-400 ring-offset-1' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Column header */}
      <div className={`${colors.header} text-white rounded-t-xl px-4 py-3 flex-shrink-0`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-sm leading-tight">{stage}</h2>
          <span className="bg-white/25 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0">
            {leads.length}
          </span>
        </div>
      </div>

      {/* Card list — scrolls independently */}
      <div
        className={`flex-1 min-h-0 overflow-y-auto rounded-b-xl p-2 space-y-2 transition-colors ${
          isDragOver ? 'bg-indigo-50' : colors.light
        }`}
      >
        {leads.length === 0 ? (
          <div className="text-center text-slate-400 text-xs py-10 select-none">
            Drop leads here
          </div>
        ) : (
          leads.map(lead => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onClick={() => onCardClick(lead)}
            />
          ))
        )}
      </div>
    </div>
  )
}
