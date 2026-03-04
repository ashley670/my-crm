import { useState, useEffect } from 'react'
import Header from './components/Header'
import SearchBar from './components/SearchBar'
import PipelineBoard from './components/PipelineBoard'
import LeadModal from './components/LeadModal'
import AddLeadModal from './components/AddLeadModal'
import { fetchLeads, fetchAllNotes, createLead, updateLead, deleteLead, logActivity } from './lib/api'
import { STAGES } from './constants'

export default function App() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [selectedLead, setSelectedLead] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterStage, setFilterStage] = useState('')
  const [filterTag, setFilterTag] = useState('')

  // ── Initial load ─────────────────────────────────────────────
  useEffect(() => { loadLeads() }, [])

  async function loadLeads() {
    try {
      setLoading(true)
      setError(null)
      setLeads(await fetchLeads())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // ── Derived state ────────────────────────────────────────────
  const filteredLeads = leads.filter(lead => {
    if (filterStage && lead.stage !== filterStage) return false
    if (filterTag && !lead.tags?.includes(filterTag)) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      const hit =
        lead.name?.toLowerCase().includes(q) ||
        lead.email?.toLowerCase().includes(q) ||
        lead.phone?.toLowerCase().includes(q) ||
        lead.tags?.some(t => t.toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })

  const leadsByStage = STAGES.reduce((acc, stage) => {
    acc[stage] = filteredLeads.filter(l => l.stage === stage)
    return acc
  }, {})

  const allTags = [...new Set(leads.flatMap(l => l.tags ?? []))].sort()

  // ── Handlers ─────────────────────────────────────────────────

  async function handleAddLead(formData) {
    const lead = await createLead(formData)
    await logActivity(lead.id, 'lead_created', null, lead.stage, 'manual')
    setLeads(prev => [lead, ...prev])
  }

  async function handleStageChange(leadId, newStage, source = 'manual') {
    const lead = leads.find(l => l.id === leadId)
    if (!lead || lead.stage === newStage) return
    const updated = await updateLead(leadId, { stage: newStage })
    await logActivity(leadId, 'stage_change', lead.stage, newStage, source)
    syncLead(updated)
  }

  async function handleUpdateLead(leadId, updates) {
    const before = leads.find(l => l.id === leadId)
    const updated = await updateLead(leadId, updates)

    // Log which fields changed
    const changed = Object.keys(updates).filter(
      k => JSON.stringify(before[k]) !== JSON.stringify(updates[k])
    )
    if (changed.length > 0) {
      const oldStr = changed.map(k => `${k}: ${JSON.stringify(before[k])}`).join(', ')
      const newStr = changed.map(k => `${k}: ${JSON.stringify(updates[k])}`).join(', ')
      await logActivity(leadId, 'field_edit', oldStr, newStr, 'manual')
    }

    syncLead(updated)
    return updated
  }

  async function handleDeleteLead(leadId) {
    await deleteLead(leadId)
    setLeads(prev => prev.filter(l => l.id !== leadId))
    setSelectedLead(null)
  }

  // Keep leads array and open modal in sync
  function syncLead(updated) {
    setLeads(prev => prev.map(l => l.id === updated.id ? updated : l))
    setSelectedLead(prev => prev?.id === updated.id ? updated : prev)
  }

  // ── CSV Export ───────────────────────────────────────────────
  async function handleExportCSV() {
    // Fetch all notes so we can include them in the export
    let notesByLead = {}
    try {
      const allNotes = await fetchAllNotes()
      allNotes.forEach(n => {
        if (!notesByLead[n.lead_id]) notesByLead[n.lead_id] = []
        notesByLead[n.lead_id].push(n.content)
      })
    } catch {
      // Export without notes if fetch fails
    }

    const rows = [
      ['Name', 'Email', 'Phone', 'Stage', 'Tags', 'Notes', 'Date Added', 'Last Updated'],
      ...filteredLeads.map(l => [
        l.name,
        l.email ?? '',
        l.phone ?? '',
        l.stage,
        (l.tags ?? []).join(', '),
        (notesByLead[l.id] ?? []).join(' | '),
        fmtDateShort(l.created_at),
        fmtDateShort(l.updated_at),
      ]),
    ]

    const csv = rows
      .map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `crm-export-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Render ───────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-100">
        <div className="text-slate-500 text-base">Loading CRM…</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="bg-white border border-red-200 rounded-xl shadow p-8 max-w-md w-full">
          <h2 className="text-red-600 font-semibold text-lg mb-2">Connection Error</h2>
          <p className="text-slate-600 text-sm mb-4">{error}</p>
          <p className="text-slate-400 text-sm">
            Make sure you've created a <code className="bg-slate-100 px-1 rounded">.env</code> file
            with your Supabase URL and anon key, and that the schema SQL has been run.
          </p>
          <button
            onClick={loadLeads}
            className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100">
      <Header
        totalLeads={leads.length}
        filteredCount={filteredLeads.length}
        onAddLead={() => setShowAddModal(true)}
        onExportCSV={handleExportCSV}
      />

      <SearchBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterStage={filterStage}
        onStageFilterChange={setFilterStage}
        filterTag={filterTag}
        onTagFilterChange={setFilterTag}
        allTags={allTags}
      />

      <PipelineBoard
        leadsByStage={leadsByStage}
        onCardClick={setSelectedLead}
        onStageChange={handleStageChange}
      />

      {selectedLead && (
        <LeadModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onStageChange={handleStageChange}
          onUpdateLead={handleUpdateLead}
          onDeleteLead={handleDeleteLead}
        />
      )}

      {showAddModal && (
        <AddLeadModal
          onClose={() => setShowAddModal(false)}
          onSave={handleAddLead}
        />
      )}
    </div>
  )
}

function fmtDateShort(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleDateString()
}
