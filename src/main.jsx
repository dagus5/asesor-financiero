import React, { useState, useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AuthScreen from './AuthScreen.jsx'
import { supabase } from './supabase.js'

function makeStorage(userId) {
  return {
    get: async (key) => {
      try {
        const { data } = await supabase
          .from('finanzas')
          .select('value')
          .eq('user_id', userId)
          .eq('key', key)
          .single()
        return data ? { key, value: data.value } : null
      } catch { return null }
    },
    set: async (key, value) => {
      try {
        await supabase
          .from('finanzas')
          .upsert({ user_id: userId, key, value, updated_at: new Date().toISOString() },
            { onConflict: 'user_id,key' })
        return { key, value }
      } catch { return null }
    },
    delete: async (key) => {
      try {
        await supabase.from('finanzas').delete().eq('user_id', userId).eq('key', key)
        return { key, deleted: true }
      } catch { return null }
    }
  }
}

function Root() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) window.storage = makeStorage(session.user.id)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) window.storage = makeStorage(session.user.id)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (loading) return (
    <div style={{background:"#0d1117",minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"system-ui,sans-serif",color:"#58a6ff",fontSize:16}}>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:48,marginBottom:16}}>💰</div>
        <div>Cargando...</div>
      </div>
    </div>
  )

  if (!session) return <AuthScreen />
  return <App user={session.user} onLogout={() => supabase.auth.signOut()} />
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><Root /></React.StrictMode>
)
