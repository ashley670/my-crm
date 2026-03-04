import { supabase } from './supabase'

// ── Leads ─────────────────────────────────────────────────────

export async function fetchLeads() {
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createLead({ name, email, phone, stage, tags }) {
  const { data, error } = await supabase
    .from('leads')
    .insert({ name, email, phone, stage, tags })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateLead(id, updates) {
  const { data, error } = await supabase
    .from('leads')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteLead(id) {
  const { error } = await supabase.from('leads').delete().eq('id', id)
  if (error) throw error
}

// ── Notes ─────────────────────────────────────────────────────

export async function fetchNotes(leadId) {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function fetchAllNotes() {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function createNote(leadId, content) {
  const { data, error } = await supabase
    .from('notes')
    .insert({ lead_id: leadId, content })
    .select()
    .single()
  if (error) throw error
  return data
}

// ── Activity Log ──────────────────────────────────────────────

export async function fetchActivityLog(leadId) {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function logActivity(leadId, action, oldValue, newValue, source = 'manual') {
  const { data, error } = await supabase
    .from('activity_log')
    .insert({ lead_id: leadId, action, old_value: oldValue, new_value: newValue, source })
    .select()
    .single()
  if (error) throw error
  return data
}
