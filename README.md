# 💰 Asesor Financiero Personal

App financiera personal con IA — multi-usuario, datos en la nube.

## 🗂️ Archivos principales

```
src/App.jsx          ← La app completa
src/AuthScreen.jsx   ← Login y registro  
src/main.jsx         ← Entrada + autenticación
src/supabase.js      ← Conexión base de datos
supabase-schema.sql  ← SQL para crear la BD (ejecutar en Supabase)
.env.example         ← Plantilla de variables
```

## 🚀 Pasos para publicar

### 1 — Crear proyecto en Supabase
1. Ve a supabase.com → New project → nombre: asesor-financiero → región US East
2. Espera ~2 minutos que se cree

### 2 — Crear la base de datos
1. Supabase → SQL Editor → New query
2. Copia el contenido de supabase-schema.sql → Run

### 3 — Obtener las claves
Supabase → Settings → API → copia:
- Project URL (https://xxx.supabase.co)
- anon/public key (empieza con eyJ...)

### 4 — Subir a GitHub
1. github.com → New → nombre: asesor-financiero → Create
2. "uploading an existing file" → arrastra todos los archivos → Commit

### 5 — Desplegar en Vercel
1. vercel.com → Sign up with GitHub → Add New Project → importa tu repo
2. Antes de Deploy, agrega Environment Variables:
   - VITE_SUPABASE_URL = tu Project URL
   - VITE_SUPABASE_ANON_KEY = tu anon key
   - VITE_ANTHROPIC_KEY = tu API key (opcional, para el chat IA)
3. Deploy → espera 2 min → listo!

### 6 — Configurar URL en Supabase
Después de que Vercel te dé la URL (ej: mi-app.vercel.app):
1. Supabase → Authentication → URL Configuration
2. Site URL: https://mi-app.vercel.app
3. Redirect URLs: https://mi-app.vercel.app

### 7 — Instalar en el celular
Android: Chrome → menú 3 puntos → Agregar a pantalla de inicio
iPhone: Safari → compartir → Agregar a pantalla de inicio

## 💻 Desarrollo local
```bash
npm install
cp .env.example .env.local   # edita con tus claves
npm run dev                   # abre http://localhost:5173
```

Hecho para Dagus — Panamá 🇵🇦
