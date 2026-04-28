# 💰 Asesor Financiero Personal

Tu asesor financiero personal con IA — funciona como app en el celular.

---

## 🚀 Cómo subir a Vercel (paso a paso)

### Paso 1 — Subir el código a GitHub

1. Ve a [github.com](https://github.com) e inicia sesión
2. Haz clic en el botón verde **"New"** (o el símbolo **+** arriba a la derecha → "New repository")
3. Ponle nombre: `asesor-financiero`
4. Déjalo en **Public** (o Private si prefieres)
5. **NO** marques ninguna opción de inicializar (sin README, sin .gitignore)
6. Haz clic en **"Create repository"**
7. GitHub te mostrará una página con instrucciones. Copia la URL del repositorio (algo como `https://github.com/TU_USUARIO/asesor-financiero.git`)

Ahora sube los archivos. Tienes dos opciones:

**Opción A — Arrastrando archivos (más fácil):**
1. En la página del repositorio recién creado, haz clic en **"uploading an existing file"**
2. Arrastra TODOS los archivos y carpetas de esta carpeta
3. Haz clic en **"Commit changes"**

**Opción B — Con Git (si tienes Git instalado):**
```bash
cd asesor-financiero
git init
git add .
git commit -m "primer commit"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/asesor-financiero.git
git push -u origin main
```

---

### Paso 2 — Desplegar en Vercel

1. Ve a [vercel.com](https://vercel.com)
2. Haz clic en **"Sign Up"** → elige **"Continue with GitHub"**
3. Autoriza a Vercel acceder a tu GitHub
4. Haz clic en **"Add New Project"**
5. Busca tu repositorio `asesor-financiero` y haz clic en **"Import"**
6. Vercel detectará automáticamente que es un proyecto Vite
7. Haz clic en **"Deploy"**
8. Espera 1-2 minutos mientras se despliega
9. ¡Listo! Vercel te dará una URL como `asesor-financiero-dagus.vercel.app`

---

### Paso 3 — Instalarla como app en el celular

**En Android (Chrome):**
1. Abre la URL en Chrome
2. Toca el menú (3 puntos arriba a la derecha)
3. Toca **"Agregar a pantalla de inicio"**
4. Toca **"Agregar"**
5. La app aparece en tu pantalla de inicio como cualquier otra app

**En iPhone (Safari):**
1. Abre la URL en Safari
2. Toca el botón de compartir (cuadrado con flecha hacia arriba)
3. Toca **"Agregar a pantalla de inicio"**
4. Toca **"Agregar"**

---

## 🔑 API Key de Anthropic (para el Asesor IA)

El chat con IA necesita una API key de Anthropic para funcionar fuera de Claude.ai.

1. Ve a [console.anthropic.com](https://console.anthropic.com)
2. Crea una cuenta (gratuita)
3. Ve a **"API Keys"** → **"Create Key"**
4. Copia la key (empieza con `sk-ant-...`)

Luego en Vercel:
1. Ve a tu proyecto en Vercel
2. Settings → **Environment Variables**
3. Agrega: `VITE_ANTHROPIC_KEY` = `tu-api-key-aquí`
4. Haz clic en **"Redeploy"**

> ⚠️ Anthropic da $5 de crédito gratis al registrarse. Para uso personal es más que suficiente.

---

## 📱 Funciones disponibles

- Dashboard financiero completo
- Registro de ingresos y gastos (con tarjetas T1/T2/T3)
- Gastos fijos con registro de pagos
- Ahorros con monto acumulado
- Bolsillo (dinero extra)
- Deudas (banco, informal, plazo fijo)
- Tarjetas de crédito con estrategia de cashback
- Inventario del hogar con alertas de reabastecimiento
- BISS — registro de préstamos propios con abonos y WhatsApp
- Reportes descargables por sección
- Asesor IA integrado

---

## 🛠️ Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

---

Hecho con ❤️ para Dagus — Panamá 🇵🇦
