-- ============================================================
-- ANMELDEBÖGEN v6 · neuer Bogen „Skoliosenchirurgie" (Layout B)
--
-- anmeldebogen.html speichert den kompletten Formularstand (alle 86 Felder,
-- Schlüssel = Feld-IDs) als JSON in `daten`. Die bisherigen Spalten
-- (p_name, p_gebdat, diagnose, op_datum, …) werden weiterhin befüllt, damit
-- OP-Plan (index.html), Import und Altbestand unverändert funktionieren.
--   - daten  : JSONB, kompletter Formularstand des neuen Bogens
--   - layout : 'skoliose_v2' = neuer Bogen; NULL = Altbogen (alte Spalten)
--
-- Voraussetzung: anmeldeboegen_v5.sql wurde bereits ausgeführt.
-- Ausführen: Supabase Dashboard → SQL Editor → Run.
-- Idempotent (IF NOT EXISTS) — mehrfaches Ausführen ist gefahrlos.
-- ============================================================

ALTER TABLE anmeldeboegen ADD COLUMN IF NOT EXISTS daten  JSONB;
ALTER TABLE anmeldeboegen ADD COLUMN IF NOT EXISTS layout TEXT;
