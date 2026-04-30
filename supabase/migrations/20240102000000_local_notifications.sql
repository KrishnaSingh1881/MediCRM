-- ============================================================================
-- MERGED INTO 20240101000000_phase2_schema.sql
-- ============================================================================
-- All fixes originally planned here (notifications.error, notifications.provider,
-- notifications.read_at, notifications.profile_id, bills.invoice_number,
-- bills.created_by, bill_status.cancelled, bill_items.total non-generated,
-- payments.payment_method rename) have been applied directly to the main
-- migration file above. This file is intentionally a no-op.
-- ============================================================================
SELECT 1; -- no-op placeholder so Supabase CLI does not reject an empty file
