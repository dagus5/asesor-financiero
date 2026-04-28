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
        fontFamily: "system-ui, sans-serif"
      }}
    />
  )
}

export default function AuthScreen() {
  const [mode, setMode] = useState("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [nombre, setNombre] = useState("")
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  const showMsg = (text, type = "ok") => {
    setMsg({ text, type })
    if (type !== "err") setTimeout(() => setMsg(null), 5000)
  }

  const handleLogin = async () => {
    if (!email || !password) { showMsg("Completa todos los campos", "err"); return }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        if (error.message.includes("Invalid login credentials"))
          showMsg("Correo o contraseña incorrectos", "err")
        else if (error.message.includes("Email not confirmed"))
          showMsg("Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.", "err")
        else
          showMsg("Error: " + error.message, "err")
      }
    } catch (e) {
      showMsg("Error de conexión: " + e.message, "err")
    }
    setLoading(false)
  }

  const handleRegister = async () => {
    if (!email || !password || !nombre) { showMsg("Completa todos los campos", "err"); return }
    if (password.length < 6) { showMsg("La contraseña debe tener al menos 6 caracteres", "err"); return }
    if (!email.includes("@")) { showMsg("Ingresa un correo válido", "err"); return }
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { nombre },
          emailRedirectTo: window.location.origin
        }
      })
      if (error) {
        showMsg("Error: " + error.message, "err")
      } else if (data?.user?.identities?.length === 0) {
        showMsg("Este correo ya está registrado. Intenta iniciar sesión.", "err")
      } else {
        showMsg("✅ Cuenta creada. Revisa tu correo para confirmar tu cuenta.", "ok")
        setMode("login")
      }
    } catch (e) {
      showMsg("Error de conexión: " + e.message, "err")
    }
    setLoading(false)
  }

  const handleReset = async () => {
    if (!email) { showMsg("Ingresa tu correo", "err"); return }
    setLoading(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin
      })
      if (error) showMsg("Error: " + error.message, "err")
      else showMsg("📧 Revisa tu correo — te enviamos el enlace para resetear tu contraseña", "ok")
    } catch (e) {
      showMsg("Error de conexión: " + e.message, "err")
    }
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
            width: 72, height: 72,
            background: "linear-gradient(135deg, #58a6ff, #1f6feb)",
            borderRadius: 20, display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 36, margin: "0 auto 16px"
          }}>💰</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: T.text }}>Asesor Financiero</div>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 4 }}>Tus finanzas, bajo control</div>
        </div>

        {/* Card */}
        <div style={{
          background: T.bg1, border: `1px solid ${T.border}`,
          borderRadius: 16, padding: "28px 24px"
        }}>

          {/* Tabs login/registro */}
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
              <div style={{ fontSize: 16, fontWeight: 600, color: T.text, marginBottom: 4 }}>🔑 Recuperar contraseña</div>
              <div style={{ fontSize: 13, color: T.textSub }}>Te enviamos un enlace a tu correo.</div>
            </div>
          )}

          {/* Mensaje de error o éxito */}
          {msg && (
            <div style={{
              background: msg.type === "err" ? T.redBg : T.greenBg,
              border: `1px solid ${msg.type === "err" ? T.red + "50" : T.green + "50"}`,
              color: msg.type === "err" ? T.red : T.green,
              borderRadius: 8, padding: "10px 13px", marginBottom: 16,
              fontSize: 13, lineHeight: 1.5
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
            autoFocus={mode !== "register"}
          />

          {mode !== "reset" && (
            <Inp
              placeholder="Contraseña (mínimo 6 caracteres)"
              type="password"
              value={password}
              onChange={e => setPassword(e)}
            />
          )}

          {/* Botón principal */}
          <button
            onClick={mode === "login" ? handleLogin : mode === "register" ? handleRegister : handleReset}
            disabled={loading}
            style={{
              width: "100%",
              background: loading ? T.bg2 : "linear-gradient(135deg, #1f6feb, #388bfd)",
              border: "none", color: "#fff", padding: "13px", borderRadius: 10,
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: 15, fontWeight: 600, marginBottom: 16,
              opacity: loading ? 0.7 : 1,
            }}>
            {loading ? "Cargando..." :
              mode === "login" ? "Iniciar sesión" :
              mode === "register" ? "Crear cuenta" :
              "Enviar enlace"}
          </button>

          {/* Link olvidé contraseña */}
          {mode === "login" && (
            <div style={{ textAlign: "center" }}>
              <span
                onClick={() => { setMode("reset"); setMsg(null) }}
                style={{ fontSize: 13, color: T.blue, cursor: "pointer" }}>
                ¿Olvidaste tu contraseña?
              </span>
            </div>
          )}

          {mode === "reset" && (
            <div style={{ textAlign: "center" }}>
              <span
                onClick={() => { setMode("login"); setMsg(null) }}
                style={{ fontSize: 13, color: T.blue, cursor: "pointer" }}>
                ← Volver al inicio de sesión
              </span>
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 20, fontSize: 11, color: T.textSub }}>
          Tus datos están seguros y encriptados 🔒
        </div>
      </div>
    </div>
  )
}
