-- ============================================================
-- EJECUTA ESTE SQL EN: Supabase → SQL Editor → New Query
-- ============================================================

-- 1. Tabla para guardar los datos financieros de cada usuario
CREATE TABLE IF NOT EXISTS finanzas (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  key         TEXT NOT NULL,
  value       TEXT NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, key)
);

-- 2. Habilitar Row Level Security (cada usuario solo ve SUS datos)
ALTER TABLE finanzas ENABLE ROW LEVEL SECURITY;

-- 3. Política: solo puedes leer TUS datos
CREATE POLICY "Usuario lee sus datos"
  ON finanzas FOR SELECT
  USING (auth.uid() = user_id);

-- 4. Política: solo puedes insertar TUS datos
CREATE POLICY "Usuario inserta sus datos"
  ON finanzas FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 5. Política: solo puedes actualizar TUS datos
CREATE POLICY "Usuario actualiza sus datos"
  ON finanzas FOR UPDATE
  USING (auth.uid() = user_id);

-- 6. Política: solo puedes borrar TUS datos
CREATE POLICY "Usuario borra sus datos"
  ON finanzas FOR DELETE
  USING (auth.uid() = user_id);

-- ✅ Listo. Cada usuario solo puede acceder a su propia información.
