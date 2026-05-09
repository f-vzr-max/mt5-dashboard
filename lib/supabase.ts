import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export type Account = {
  id: string; account_number: number; label: string | null; currency: string | null;
  leverage: number | null; machine: string | null; broker: string | null;
  server: string | null; trade_mode: string | null; active: boolean;
  account_type: 'demo' | 'challenge' | 'funded' | 'live';
}
export type AccountSnapshot = {
  id: number; account_id: string; balance: number | null; equity: number | null;
  margin: number | null; free_margin: number | null; margin_level_pct: number | null;
  floating_pl: number | null; open_positions_count: number | null;
  total_lots: number | null; peak_equity_session: number | null;
  drawdown_from_peak_pct: number | null; sampled_at: string;
}
export type Position = {
  id: number; account_id: string; ticket: number; symbol: string | null;
  direction: 'buy' | 'sell' | null; lots: number | null; open_price: number | null;
  current_price: number | null; swap: number | null; commission: number | null;
  floating_profit: number | null; net_profit: number | null; pips: number | null;
  duration_seconds: number | null; magic: number | null; comment: string | null;
  open_time: string | null; logged_at: string;
}
export type TradeHistory = {
  id: number; account_id: string; ticket: number; symbol: string | null;
  direction: 'buy' | 'sell' | null; lots: number | null; open_price: number | null;
  last_price: number | null; open_time: string | null; closed_at: string | null;
  duration_seconds: number | null; swap: number | null; commission: number | null;
  last_floating_profit: number | null; net_profit: number | null; pips: number | null;
  magic: number | null; comment: string | null;
}
// Canonical status value written by healthPoller is `'connected'`.
// Historical writers may have produced `'ok'`; keep the field forgiving
// (string | null) for those rows, but always compare against `'connected'`.
export type ConnectionHealth = {
  id: number; account_id: string; status: string | null;
  latency_ms: number | null; error_message: string | null; checked_at: string;
}
export type Alert = {
  id: number; account_id: string; alert_type: string | null; severity: string | null;
  message: string | null; value: number | null; threshold: number | null;
  ticket: number | null; symbol: string | null; triggered_at: string; acknowledged: boolean;
}
export type MagicPerformance = {
  id: number; account_id: string; magic: number; position_count: number | null;
  total_lots: number | null; total_floating_profit: number | null;
  total_net_profit: number | null; avg_duration_seconds: number | null;
  symbols: string | null; sampled_at: string;
}
export type DailySummary = {
  id: number; account_id: string; date: string; trades_closed: number | null;
  trades_won: number | null; trades_lost: number | null; win_rate_pct: number | null;
  gross_profit: number | null; gross_loss: number | null; net_pnl: number | null;
  profit_factor: number | null; avg_win: number | null; avg_loss: number | null;
  max_win: number | null; max_loss: number | null; avg_hold_seconds: number | null;
  max_drawdown_pct: number | null;
}
export type PortfolioExposure = {
  id: number; account_id: string; symbol: string; lots_buy: number | null;
  lots_sell: number | null; net_lots: number | null; position_count: number | null;
  total_floating_profit: number | null; sampled_at: string;
}
export type AccountWithSnapshot = Account & {
  latest_snapshot?: AccountSnapshot | null;
  connection?: ConnectionHealth | null;
  open_position_count: number;
  closed_pl_today?: number | null;
  lowest_floating_today?: { value: number; at: string } | null;
}

export type AccountDetail30d = {
  closed_pl_today: number | null;
  daily_pnl: { date: string; net_pnl: number }[];
  daily_low_floating: { date: string; value: number | null; at: string | null }[];
}
