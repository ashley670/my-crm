import { useState, useEffect } from 'react'
import { STAGES, STAGE_COLORS } from '../constants'
import { fetchNotes, createNote, fetchActivityLog, logActivity } from '../lib/api'

export default function LeadModal({ lead, onClose, onStageChange, onUpdateLead, onDeleteLead }) {
  const [tab, setTab] = useState('details')

  // ── edit state ──────────────────────────────────────────────
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(formFromLead(lead))

  // Reset form whenever lead data changes (e.g. after a save)
  useEffect(() => {
    setForm(formFromLead(lead))
    setEditing(false)
  }, [lead.id, lead.updated_at])

  // ── notes ───────────────────────────────────────────────────
  const [notes, setNotes] = useState([])
  const [loadingNotes, setLoadingNotes] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [addingNote, setAddingNote] = useState(false)

  // ── activity log ────────────────────────────────────────────
  const [log, setLog] = useState([])
  const [loadingLog, setLoadingLog] = useState(false)

  // ── misc ────────────────────────────────────────────────────
  const [saving, setSaving] = useState(false)
  const [savingStage, setSavingStage] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadNotes()
    loadLog()
  }, [lead.id])

  async function loadNotes() {
    setLoadingNotes(true)
    try { setNotes(await fetchNotes(lead.id)) } finally { setLoadingNotes(false) }
  }

  async function loadLog() {
    setLoadingLog(true)
    try { setLog(await fetchActivityLog(lead.id)) } finally { setLoadingLog(false) }
  }

  // ── handlers ────────────────────────────────────────────────

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.value }))
  }

  async function handleSaveDetails() {
    if (!form.name.trim()) return
    setSaving(true)
    setError(null)
    try {
      await onUpdateLead(lead.id, {
        name:  form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        tags:  form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      })
      await loadLog()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleStageChange(newStage) {
    if (newStage === lead.stage) return
    setSavingStage(true)
    try {
      await onStageChange(lead.id, newStage)
      await loadLog()
    } finally {
      setSavingStage(false)
    }
  }

  async function handleAddNote() {
    if (!newNote.trim()) return
    setAddingNote(true)
    try {
      const note = await createNote(lead.id, newNote.trim())
      await logActivity(lead.id, 'note_added', null, newNote.trim().slice(0, 80), 'manual')
      setNotes(prev => [...prev, note])
      setNewNote('')
      await loadLog()
    } finally {
      setAddingNote(false)
    }
  }

  async function handleDelete() {
    await onDeleteLead(lead.id)
  }

  // ── ui ──────────────────────────────────────────────────────
  const colors = STAGE_COLORS[lead.stage]

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 overflow-y-auto"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl my-8">

        {/* Coloured header */}
        <div className={`${colors.header} text-white rounded-t-xl p-6`}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl font-bold truncate">{lead.name}</h2>
              {lead.email && <p className="text-white/80 text-sm mt-1 truncate">{lead.email}</p>}
              {lead.phone && <p className="text-white/70 text-sm">{lead.phone}</p>}
            </div>
            <button
              onClick={onClose}
              className="text-white/70 hover:text-white text-3xl leading-none flex-shrink-0 -mt-1"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {/* Stage picker */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-white/70 text-xs font-medium">Stage:</span>
            <select
              value={lead.stage}
              onChange={e => handleStageChange(e.target.value)}
              disabled={savingStage}
              className="bg-white/20 text-white text-sm rounded-lg px-3 py-1.5 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer disabled:opacity-60"
            >
              {STAGES.map(s => (
                <option key={s} value={s} className="text-slate-800 bg-white">{s}</option>
              ))}
            </select>
            {savingStage && <span className="text-white/60 text-xs">Saving…</span>}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200">
          <nav className="flex">
            {[
              { key: 'details',  label: 'Details' },
              { key: 'notes',    label: `Notes${notes.length ? ` (${notes.length})` : ''}` },
              { key: 'activity', label: 'Activity Log' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                  tab === key
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab body */}
        <div className="p-6">

          {/* ── DETAILS TAB ── */}
          {tab === 'details' && (
            <div className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">
                  {error}
                </div>
              )}

              {editing ? (
                /* Edit form */
                <div className="space-y-4">
                  <LabeledInput label="Name *"  value={form.name}  onChange={set('name')}  type="text" />
                  <LabeledInput label="Email"   value={form.email} onChange={set('email')} type="email" />
                  <LabeledInput label="Phone"   value={form.phone} onChange={set('phone')} type="tel" />
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Tags <span className="text-slate-400 font-normal">(comma-separated)</span>
                    </label>
                    <input
                      type="text"
                      value={form.tags}
                      onChange={set('tags')}
                      placeholder="warm, instagram, dm-sent"
                      className={inputCls}
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => { setEditing(false); setForm(formFromLead(lead)); setError(null) }}
                      className="flex-1 border border-slate-300 text-slate-600 py-2 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveDetails}
                      disabled={saving || !form.name.trim()}
                      className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Read view */
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <InfoField label="Name"  value={lead.name} />
                    <InfoField label="Email" value={lead.email} />
                    <InfoField label="Phone" value={lead.phone} />
                    <InfoField label="Stage" value={lead.stage} />
                  </div>

                  {lead.tags?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-2">Tags</p>
                      <div className="flex flex-wrap gap-2">
                        {lead.tags.map(tag => (
                          <span key={tag} className="bg-indigo-100 text-indigo-700 text-sm px-3 py-1 rounded-full">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-3 border-t border-slate-100">
                    <InfoField label="Date Added"    value={fmtDate(lead.created_at)} />
                    <InfoField label="Last Updated"  value={fmtDate(lead.updated_at)} />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setEditing(true)}
                      className="flex-1 border border-indigo-300 text-indigo-600 py-2 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors"
                    >
                      Edit Lead
                    </button>

                    {confirmDelete ? (
                      <>
                        <button
                          onClick={() => setConfirmDelete(false)}
                          className="border border-slate-300 text-slate-600 px-4 py-2 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleDelete}
                          className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors"
                        >
                          Confirm Delete
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmDelete(true)}
                        className="border border-red-200 text-red-500 px-4 py-2 rounded-lg text-sm hover:bg-red-50 transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── NOTES TAB ── */}
          {tab === 'notes' && (
            <div className="space-y-4">
              {/* Add note */}
              <div>
                <textarea
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAddNote()
                  }}
                  placeholder="Add a note, observation, or follow-up reminder… (⌘Enter to save)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  rows={3}
                />
                <button
                  onClick={handleAddNote}
                  disabled={!newNote.trim() || addingNote}
                  className="mt-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {addingNote ? 'Adding…' : 'Add Note'}
                </button>
              </div>

              {/* Notes list (newest first) */}
              {loadingNotes ? (
                <p className="text-slate-400 text-sm">Loading…</p>
              ) : notes.length === 0 ? (
                <p className="text-slate-400 text-sm italic">No notes yet.</p>
              ) : (
                <div className="space-y-3">
                  {[...notes].reverse().map(note => (
                    <div key={note.id} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                      <p className="text-slate-700 text-sm whitespace-pre-wrap">{note.content}</p>
                      <p className="text-slate-400 text-xs mt-2">{fmtDate(note.created_at)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── ACTIVITY LOG TAB ── */}
          {tab === 'activity' && (
            <div>
              {loadingLog ? (
                <p className="text-slate-400 text-sm">Loading…</p>
              ) : log.length === 0 ? (
                <p className="text-slate-400 text-sm italic">No activity yet.</p>
              ) : (
                <div className="space-y-3">
                  {log.map(entry => (
                    <div key={entry.id} className="flex gap-3">
                      <div className="flex-shrink-0 mt-1.5">
                        <div className={`w-2 h-2 rounded-full ${dotColor(entry.action)}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-slate-700 text-sm">{describeActivity(entry)}</p>
                        <p className="text-slate-400 text-xs mt-0.5">
                          {fmtDate(entry.created_at)}
                          {entry.source !== 'manual' && (
                            <span className="ml-2 bg-slate-100 text-slate-500 text-xs px-1.5 py-0.5 rounded">
                              {entry.source}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Helpers ──────────────────────────────────────────────────

function formFromLead(lead) {
  return {
    name:  lead.name  ?? '',
    email: lead.email ?? '',
    phone: lead.phone ?? '',
    tags:  (lead.tags ?? []).join(', '),
  }
}

function fmtDate(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleString(undefined, {
    dateStyle: 'medium', timeStyle: 'short',
  })
}

function describeActivity(entry) {
  switch (entry.action) {
    case 'lead_created': return `Lead added to "${entry.new_value}"`
    case 'stage_change': return `Stage: "${entry.old_value}" → "${entry.new_value}"`
    case 'field_edit':   return `Contact info updated`
    case 'note_added':   return `Note added${entry.new_value ? `: "${entry.new_value}${entry.new_value.length >= 80 ? '…' : ''}"` : ''}`
    default:             return entry.action
  }
}

function dotColor(action) {
  switch (action) {
    case 'stage_change': return 'bg-indigo-500'
    case 'note_added':   return 'bg-green-500'
    case 'field_edit':   return 'bg-amber-500'
    default:             return 'bg-slate-400'
  }
}

function InfoField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500 mb-0.5">{label}</p>
      <p className="text-sm text-slate-800">{value || <span className="text-slate-400 italic">—</span>}</p>
    </div>
  )
}

function LabeledInput({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
      <input type={type} value={value} onChange={onChange} className={inputCls} />
    </div>
  )
}

const inputCls =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400'
