-- ============================================================================
-- 002_overview_rpc.sql — single round-trip aggregator for the home page
-- ============================================================================
-- Replaces the 1 + 4N round trips in app/page.tsx with a single RPC call that
-- returns one JSON document containing every active account, its latest
-- snapshot, latest connection_health row, open position count, a 20-point
-- equity sparkline, today's closed P/L (live from trade_history), and the
-- moment of today's lowest floating P/L. Runs as SECURITY INVOKER so it
-- inherits the caller's RLS (anon → 0 rows; authenticated → full read per
-- 001_rls.sql).
--
-- Apply with: psql "$DATABASE_URL" -f migrations/002_overview_rpc.sql
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_overview()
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
      ),
      'sparkline', (
        SELECT coalesce(
          jsonb_agg(jsonb_build_object('equity', recent.equity) ORDER BY recent.sampled_at),
          '[]'::jsonb
        )
        FROM (
          SELECT equity, sampled_at FROM account_snapshots
          WHERE account_id = a.id ORDER BY sampled_at DESC LIMIT 20
        ) recent
      ),
      'closed_pl_today', (
        SELECT coalesce(SUM(th.net_profit), 0)
        FROM trade_history th
        WHERE th.account_id = a.id
          AND th.closed_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
      ),
      'lowest_floating_today', (
        SELECT to_jsonb(lo)
        FROM (
          SELECT s.floating_pl AS value, s.sampled_at AS at
          FROM account_snapshots s
          WHERE s.account_id = a.id
            AND s.sampled_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
            AND s.floating_pl IS NOT NULL
          ORDER BY s.floating_pl ASC NULLS LAST, s.sampled_at ASC
          LIMIT 1
        ) lo
      )
    ) AS account_data
    FROM accounts a WHERE a.active = true
    ORDER BY a.machine, a.label
  ) t;
$$;

REVOKE EXECUTE ON FUNCTION public.get_overview() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_overview() FROM anon;
GRANT  EXECUTE ON FUNCTION public.get_overview() TO authenticated;
