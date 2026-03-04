import { STAGES } from '../constants'

export default function SearchBar({
  searchQuery, onSearchChange,
  filterStage, onStageFilterChange,
  filterTag, onTagFilterChange,
  allTags,
}) {
  const hasFilters = searchQuery || filterStage || filterTag

  return (
    <div className="bg-white border-b border-slate-200 px-6 py-3 flex gap-3 flex-wrap items-center flex-shrink-0">
      <input
        type="text"
        placeholder="Search name, email, tag, or note…"
        value={searchQuery}
        onChange={e => onSearchChange(e.target.value)}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
      />

      <select
        value={filterStage}
        onChange={e => onStageFilterChange(e.target.value)}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white text-slate-700"
      >
        <option value="">All Stages</option>
        {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>

      {allTags.length > 0 && (
        <select
          value={filterTag}
          onChange={e => onTagFilterChange(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white text-slate-700"
        >
          <option value="">All Tags</option>
          {allTags.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      )}

      {hasFilters && (
        <button
          onClick={() => { onSearchChange(''); onStageFilterChange(''); onTagFilterChange('') }}
          className="text-slate-500 hover:text-slate-700 text-sm px-2 py-1 rounded hover:bg-slate-100 transition-colors"
        >
          Clear ×
        </button>
      )}
    </div>
  )
}
