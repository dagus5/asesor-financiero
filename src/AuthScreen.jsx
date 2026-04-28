import React, { useState } from 'react'
import { supabase } from './supabase'

const T = {
  bg0: "#0d1117", bg1: "#161b22", bg2: "#21262d",
  border: "#30363d", text: "#e6edf3", textSub: "#8b949e",
  green: "#3fb950", red: "#f85149", blue: "#58a6ff",
  greenBg: "rgba(63,185,80,.12)", redBg: "rgba(248,81,73,.12)",
  blueBg: "rgba(88,166,255,.12)",
}

function Inp({ placeholder, type = "text", value, onChange, autoFocus = false }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      autoFocus={autoFocus}
      style={{
        width: "100%", background: T.bg0, border: `1px solid ${T.border}`,
        borderRadius: 10, padding: "12px 14px", color: T.text, fontSize: 15,
        outline: "none", boxSizing: "border-box", marginBottom: 12,
      }}
    />
  )
}

export default function AuthScreen() {
  const [mode, setMode] = useState("login") // login | register | reset
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [nombre, setNombre] = useState("")
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null) // {text, type}

  const showMsg = (text, type = "ok") => {
    setMsg({ text, type })
    if (type === "ok") setTimeout(() => setMsg(null), 4000)
  }

  const handleLogin = async () => {
    if (!email || !password) { showMsg("Completa todos los campos", "err"); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) showMsg(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos" : error.message, "err")
    setLoading(false)
  }

  const handleRegister = async () => {
    if (!email || !password || !nombre) { showMsg("Completa todos los campos", "err"); return }
    if (password.length < 6) { showMsg("La contraseña debe tener al menos 6 caracteres", "err"); return }
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { nombre } }
    })
    if (error) showMsg(error.message, "err")
    else showMsg("✅ Cuenta creada. Revisa tu correo para confirmar.", "ok")
    setLoading(false)
  }

  const handleReset = async () => {
    if (!email) { showMsg("Ingresa tu correo", "err"); return }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    })
    if (error) showMsg(error.message, "err")
    else showMsg("📧 Revisa tu correo para resetear tu contraseña", "ok")
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setLoading(true)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
    setLoading(false)
  }

  return (
    <div style={{
      background: T.bg0, minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center", padding: 20,
      fontFamily: "system-ui, -apple-system, sans-serif"
    }}>
      <div style={{ width: "100%", maxWidth: 400 }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{
            width: 72, height: 72, background: "linear-gradient(135deg, #58a6ff, #1f6feb)",
            borderRadius: 20, display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 36, margin: "0 auto 16px"
          }}>💰</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: T.text }}>Asesor Financiero</div>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 4 }}>Tu finanzas, bajo control</div>
        </div>

        {/* Card */}
        <div style={{
          background: T.bg1, border: `1px solid ${T.border}`,
          borderRadius: 16, padding: "28px 24px"
        }}>
          {/* Tabs */}
          {mode !== "reset" && (
            <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
              {[{ id: "login", l: "Iniciar sesión" }, { id: "register", l: "Crear cuenta" }].map(t => (
                <button key={t.id} onClick={() => { setMode(t.id); setMsg(null) }}
                  style={{
                    flex: 1, padding: "9px", borderRadius: 8,
                    border: `1.5px solid ${mode === t.id ? T.blue : T.border}`,
                    background: mode === t.id ? T.blueBg : "transparent",
                    color: mode === t.id ? T.blue : T.textSub,
                    cursor: "pointer", fontWeight: mode === t.id ? 600 : 400, fontSize: 13
                  }}>
                  {t.l}
                </button>
              ))}
            </div>
          )}

          {mode === "reset" && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: T.text, marginBottom: 4 }}>🔑 Resetear contraseña</div>
              <div style={{ fontSize: 13, color: T.textSub }}>Te enviaremos un enlace a tu correo.</div>
            </div>
          )}

          {/* Mensaje */}
          {msg && (
            <div style={{
              background: msg.type === "err" ? T.redBg : T.greenBg,
              border: `1px solid ${msg.type === "err" ? T.red + "50" : T.green + "50"}`,
              color: msg.type === "err" ? T.red : T.green,
              borderRadius: 8, padding: "10px 13px", marginBottom: 16, fontSize: 13
            }}>{msg.text}</div>
          )}

          {/* Formulario */}
          {mode === "register" && (
            <Inp placeholder="Tu nombre completo" value={nombre} onChange={setNombre} autoFocus/>
          )}

          <Inp
            placeholder="Correo electrónico"
            type="email"
            value={email}
            onChange={setEmail}
            autoFocus={mode === "login" || mode === "reset"}
          />

          {mode !== "reset" && (
            <Inp
              placeholder="Contraseña (mínimo 6 caracteres)"
              type="password"
              value={password}
              onChange={setPassword}
            />
          )}

          {/* Botón principal */}
          <button
            onClick={mode === "login" ? handleLogin : mode === "register" ? handleRegister : handleReset}
            disabled={loading}
            style={{
              width: "100%", background: loading ? T.bg2 : "linear-gradient(135deg, #1f6feb, #388bfd)",
              border: "none", color: "#fff", padding: "13px", borderRadius: 10,
              cursor: loading ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 600,
              marginBottom: 12, opacity: loading ? 0.7 : 1,
            }}>
            {loading ? "Cargando..." : mode === "login" ? "Iniciar sesión" : mode === "register" ? "Crear cuenta" : "Enviar enlace"}
          </button>

          {/* Google */}
          {mode !== "reset" && (
            <button onClick={handleGoogleLogin} disabled={loading}
              style={{
                width: "100%", background: T.bg2, border: `1px solid ${T.border}`,
                color: T.text, padding: "12px", borderRadius: 10,
                cursor: "pointer", fontSize: 14, fontWeight: 500,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                marginBottom: 16,
              }}>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continuar con Google
            </button>
          )}

          {/* Links secundarios */}
          <div style={{ textAlign: "center", fontSize: 13, color: T.textSub }}>
            {mode === "login" && (
              <span style={{ cursor: "pointer", color: T.blue }}
                onClick={() => { setMode("reset"); setMsg(null) }}>
                ¿Olvidaste tu contraseña?
              </span>
            )}
            {mode === "reset" && (
              <span style={{ cursor: "pointer", color: T.blue }}
                onClick={() => { setMode("login"); setMsg(null) }}>
                ← Volver al inicio de sesión
              </span>
            )}
          </div>
        </div>

        <div style={{ textAlign: "center", marginTop: 20, fontSize: 11, color: T.textSub }}>
          Tus datos están seguros y encriptados 🔒
        </div>
      </div>
    </div>
  )
}
