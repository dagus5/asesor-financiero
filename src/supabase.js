import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Debug: muestra en consola si las variables están llegando
if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variables de Supabase no encontradas:', { supabaseUrl, supabaseKey })
} else {
  console.log('✅ Supabase conectado:', supabaseUrl)
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})
