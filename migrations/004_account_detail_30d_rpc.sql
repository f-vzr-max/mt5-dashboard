-- ============================================================================
-- 004_account_detail_30d_rpc.sql — 30-day per-account series for detail page
-- ============================================================================
-- Single round-trip RPC that powers the two 30-day bar charts on the account
-- detail page (replacing the equity line chart + range selector):
--   - daily_pnl: 30 entries, oldest→newest. For days < today, uses
--     daily_summary.net_pnl. For today, sums trade_history.net_profit live so
--     the bar updates as trades close. Missing days fall back to 0.
--   - daily_low_floating: 30 entries, oldest→newest. For each calendar day
--     finds the smallest non-null floating_pl in account_snapshots and the
--     timestamp at which it was reached. Days with no snapshots get
--     {value: null, at: null}.
--
-- Both arrays are aligned to the same 30-day calendar window:
--   generate_series(current_date - 29, current_date, '1 day').
--
-- SECURITY INVOKER so it inherits the caller's RLS — anon gets nothing,
-- authenticated gets full read on this dev project.
--
-- Apply with: psql "$DATABASE_URL" -f migrations/004_account_detail_30d_rpc.sql
-- ============================================================================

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

REVOKE EXECUTE ON FUNCTION public.get_account_detail_30d(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_account_detail_30d(text) FROM anon;
GRANT  EXECUTE ON FUNCTION public.get_account_detail_30d(text) TO authenticated;
