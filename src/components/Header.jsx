export default function Header({ totalLeads, filteredCount, onAddLead, onExportCSV }) {
  return (
    <header className="bg-indigo-700 text-white px-6 py-4 flex items-center justify-between shadow-lg flex-shrink-0">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My CRM</h1>
        <p className="text-indigo-200 text-sm mt-0.5">
          {filteredCount === totalLeads
            ? `${totalLeads} lead${totalLeads !== 1 ? 's' : ''}`
            : `${filteredCount} of ${totalLeads} leads`}
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onExportCSV}
          className="bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Export CSV
        </button>
        <button
          onClick={onAddLead}
          className="bg-white text-indigo-700 hover:bg-indigo-50 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
        >
          + Add Lead
        </button>
      </div>
    </header>
  )
}
