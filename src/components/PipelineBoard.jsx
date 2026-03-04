import StageColumn from './StageColumn'
import { STAGES } from '../constants'

export default function PipelineBoard({ leadsByStage, onCardClick, onStageChange }) {
  function handleDrop(e, targetStage) {
    const leadId = e.dataTransfer.getData('leadId')
    if (leadId) onStageChange(leadId, targetStage)
  }

  return (
    <div className="flex-1 min-h-0 overflow-x-auto">
      <div className="flex gap-4 h-full p-4 min-w-max">
        {STAGES.map(stage => (
          <StageColumn
            key={stage}
            stage={stage}
            leads={leadsByStage[stage] ?? []}
            onCardClick={onCardClick}
            onDrop={handleDrop}
          />
        ))}
      </div>
    </div>
  )
}
