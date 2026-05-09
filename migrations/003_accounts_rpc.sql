-- ============================================================================
-- 003_accounts_rpc.sql — single round-trip aggregator for /accounts page
-- ============================================================================
-- Replaces the 1 + 2N round trips in app/accounts/page.tsx. Same shape as
-- get_overview() minus the sparkline (the accounts table view doesn't need
-- the per-account equity history).
--
-- Apply with: psql "$DATABASE_URL" -f migrations/003_accounts_rpc.sql
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_accounts_overview()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'accounts', coalesce(jsonb_agg(t.account_data), '[]'::jsonb)
  )
  FROM (
    SELECT jsonb_build_object(
      'account', to_jsonb(a),
      'latest_snapshot', (
        SELECT to_jsonb(s) FROM account_snapshots s
        WHERE s.account_id = a.id ORDER BY s.sampled_at DESC LIMIT 1
      ),
      'connection', (
        SELECT to_jsonb(h) FROM connection_health h
        WHERE h.account_id = a.id ORDER BY h.checked_at DESC LIMIT 1
      ),
      'open_position_count', (
        SELECT COUNT(*) FROM positions p WHERE p.account_id = a.id
      )
    ) AS account_data
    FROM accounts a WHERE a.active = true
    ORDER BY a.machine, a.label
  ) t;
$$;

REVOKE EXECUTE ON FUNCTION public.get_accounts_overview() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_accounts_overview() FROM anon;
GRANT  EXECUTE ON FUNCTION public.get_accounts_overview() TO authenticated;
