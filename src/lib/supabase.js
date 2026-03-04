import { createClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL
const supabaseKey  = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '[CRM] Missing environment variables.\n' +
    'Copy .env.example → .env and fill in your Supabase URL and anon key.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey)
