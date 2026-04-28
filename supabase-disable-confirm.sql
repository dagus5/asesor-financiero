-- Ejecuta esto en Supabase SQL Editor para que no pida confirmar el correo
-- Authentication → Providers → Email → desactiva "Confirm email"
-- O ejecuta esto:
UPDATE auth.config SET confirm_email_changes = false WHERE TRUE;
