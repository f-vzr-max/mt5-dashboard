-- ============================================================================
-- 005_accounts_overview_today_metrics.sql — today's closed P/L on accounts
-- ============================================================================
-- Round 2 dashboard change. Adds `closed_pl_today` to:
--   1. get_accounts_overview() — per-account, alongside latest_snapshot etc.
--      Powers the "Today P/L" column on /accounts.
--   2. get_account_detail_30d(p_account_id text) — top-level scalar.
--      Powers the 7th KPI tile on /details/[id].
--
-- Both values are computed live from trade_history (sum of net_profit where
-- closed_at >= start of UTC day). The 30-day series in detail_30d still uses
-- the daily_summary CTE (with today falling back to the live trade_history
-- sum) — that logic is unchanged.
--
-- Re-grants EXECUTE to anon + authenticated for both functions, matching the
-- recent fix that enabled unauthenticated dashboard access.
--
-- Apply with: psql "$DATABASE_URL" -f migrations/005_accounts_overview_today_metrics.sql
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
      ),
      'closed_pl_today', (
        SELECT coalesce(SUM(th.net_profit), 0)
        FROM trade_history th
        WHERE th.account_id = a.id
          AND th.closed_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
      )
    ) AS account_data
    FROM accounts a WHERE a.active = true
    ORDER BY a.machine, a.label
  ) t;
$$;

CREATE OR REPLACE FUNCTION public.get_account_detail_30d(p_account_id text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH days AS (
    SELECT d::date AS d
    FROM generate_series(
      (current_date - 29)::date,
      current_date::date,
      interval '1 day'
    ) AS gs(d)
  ),
  today_pnl AS (
    SELECT coalesce(SUM(th.net_profit), 0)::numeric AS net_pnl
    FROM trade_history th
    WHERE th.account_id = p_account_id
      AND th.closed_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
  ),
  pnl_series AS (
    SELECT
      days.d,
      coalesce(
        ds.net_pnl,
        CASE WHEN days.d = current_date THEN (SELECT net_pnl FROM today_pnl) ELSE 0 END
      )::numeric AS net_pnl
    FROM days
    LEFT JOIN daily_summary ds
      ON ds.account_id = p_account_id
     AND ds.date = days.d
  ),
  low_series AS (
    SELECT
      days.d,
      lo.value,
      lo.at
    FROM days
    LEFT JOIN LATERAL (
      SELECT s.floating_pl AS value, s.sampled_at AS at
      FROM account_snapshots s
      WHERE s.account_id = p_account_id
        AND s.sampled_at >= days.d::timestamptz
        AND s.sampled_at <  (days.d + 1)::timestamptz
        AND s.floating_pl IS NOT NULL
      ORDER BY s.floating_pl ASC, s.sampled_at ASC
      LIMIT 1
    ) lo ON TRUE
  )
  SELECT jsonb_build_object(
    'closed_pl_today', (
      SELECT coalesce(SUM(th.net_profit), 0)
      FROM trade_history th
      WHERE th.account_id = p_account_id
        AND th.closed_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
    ),
    'daily_pnl', coalesce((
      SELECT jsonb_agg(
        jsonb_build_object(
          'date', to_char(p.d, 'YYYY-MM-DD'),
          'net_pnl', p.net_pnl
        )
        ORDER BY p.d ASC
      )
      FROM pnl_series p
    ), '[]'::jsonb),
    'daily_low_floating', coalesce((
      SELECT jsonb_agg(
        jsonb_build_object(
          'date', to_char(l.d, 'YYYY-MM-DD'),
          'value', l.value,
          'at', l.at
        )
        ORDER BY l.d ASC
      )
      FROM low_series l
    ), '[]'::jsonb)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.get_accounts_overview()      FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_account_detail_30d(text) FROM PUBLIC;

GRANT  EXECUTE ON FUNCTION public.get_accounts_overview()      TO anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_account_detail_30d(text) TO anon, authenticated;
