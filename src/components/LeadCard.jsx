export default function LeadCard({ lead, onClick }) {
  function handleDragStart(e) {
    e.dataTransfer.setData('leadId', lead.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div
      className="bg-white rounded-lg shadow-sm border border-slate-100 p-3 cursor-pointer hover:shadow-md transition-shadow select-none"
      draggable
      onDragStart={handleDragStart}
      onClick={onClick}
    >
      <p className="font-semibold text-slate-800 text-sm truncate">{lead.name}</p>

      {lead.email && (
        <p className="text-slate-500 text-xs truncate mt-0.5">{lead.email}</p>
      )}

      {lead.phone && (
        <p className="text-slate-400 text-xs truncate">{lead.phone}</p>
      )}

      {lead.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {lead.tags.slice(0, 3).map(tag => (
            <span
              key={tag}
              className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full"
            >
              {tag}
            </span>
          ))}
          {lead.tags.length > 3 && (
            <span className="text-slate-400 text-xs self-center">
              +{lead.tags.length - 3}
            </span>
          )}
        </div>
      )}

      <p className="text-slate-400 text-xs mt-2">
        Added {new Date(lead.created_at).toLocaleDateString()}
      </p>
    </div>
  )
}
