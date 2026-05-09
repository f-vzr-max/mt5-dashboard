-- ============================================================================
-- 001_rls.sql — Row Level Security for mt5_web
-- ============================================================================
-- Single-tenant deployment: any authenticated user can read everything,
-- writes are performed by the MT5 logger via the service_role key (bypasses
-- RLS). The dashboard's only mutation is alert acknowledgement, which is
-- routed through a SECURITY DEFINER RPC so callers cannot rewrite arbitrary
-- columns.
--
-- Apply with: psql "$DATABASE_URL" -f migrations/001_rls.sql
-- Verify with:
--   SELECT relname, relrowsecurity
--     FROM pg_class
--    WHERE relkind='r' AND relnamespace='public'::regnamespace
--    ORDER BY relname;
-- Every row above should show relrowsecurity = t.
-- ============================================================================

-- 1. Enable RLS on every table the dashboard touches
ALTER TABLE accounts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_snapshots    ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_history        ENABLE ROW LEVEL SECURITY;
ALTER TABLE connection_health    ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts               ENABLE ROW LEVEL SECURITY;
ALTER TABLE magic_performance    ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_summary        ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_exposure   ENABLE ROW LEVEL SECURITY;

-- 2. Read access for authenticated users only.
--    No policy for the anon role => anon cannot SELECT anything.
DROP POLICY IF EXISTS "auth read accounts"  ON accounts;
DROP POLICY IF EXISTS "auth read snapshots" ON account_snapshots;
DROP POLICY IF EXISTS "auth read positions" ON positions;
DROP POLICY IF EXISTS "auth read trades"    ON trade_history;
DROP POLICY IF EXISTS "auth read health"    ON connection_health;
DROP POLICY IF EXISTS "auth read alerts"    ON alerts;
DROP POLICY IF EXISTS "auth read magic"     ON magic_performance;
DROP POLICY IF EXISTS "auth read daily"     ON daily_summary;
DROP POLICY IF EXISTS "auth read exposure"  ON portfolio_exposure;

CREATE POLICY "auth read accounts"  ON accounts             FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read snapshots" ON account_snapshots    FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read positions" ON positions            FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read trades"    ON trade_history        FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read health"    ON connection_health    FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read alerts"    ON alerts               FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read magic"     ON magic_performance    FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read daily"     ON daily_summary        FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth read exposure"  ON portfolio_exposure   FOR SELECT TO authenticated USING (true);

-- 3. No INSERT/UPDATE/DELETE policies are defined for anon or authenticated.
--    All writes happen via the logger using the service_role key (bypasses RLS).
--    The single client-side mutation goes through the SECURITY DEFINER RPC below,
--    which narrowly updates only the `acknowledged` column on `alerts`.

-- 4. SECURITY DEFINER RPC for acknowledging alerts.
--    Single-tenant: any authenticated user may ack any alert.
CREATE OR REPLACE FUNCTION public.acknowledge_alert(alert_id bigint)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE alerts SET acknowledged = true WHERE id = alert_id;
$$;

-- Lock down execute privileges: only authenticated callers can invoke the RPC.
REVOKE EXECUTE ON FUNCTION public.acknowledge_alert(bigint) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.acknowledge_alert(bigint) FROM anon;
GRANT  EXECUTE ON FUNCTION public.acknowledge_alert(bigint) TO authenticated;

-- 5. Realtime publication: Realtime CDC honours RLS as of Supabase 2024+,
--    so steps 1-2 are sufficient for authenticated subscribers. Verify with:
--      SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
ALTER PUBLICATION supabase_realtime SET (publish = 'insert,update,delete');
