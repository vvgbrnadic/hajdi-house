import type { DayPayload } from "./db";

/** Local/preview fallback when DATABASE_URL or ingest is not set yet. */
export function samplePayload(): DayPayload {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zagreb",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return {
    day,
    synced_at: new Date().toISOString(),
    sample: true,
    cash: 1000,
    equity: 998.4,
    day_pnl: -1.6,
    peak: 2.1,
    banked: false,
    cold: false,
    playbook: {
      kind: "short",
      wave: "short",
      alt: "pullback",
      source: "sample",
      tight: false,
    },
    regime: "bear",
    regime_score: -4,
    kind_score: { short: 18.2, momentum: 7.1, pullback: -12 },
    positions: [
      { ticker: "BTCUSDT", side: "short", kind: "short", pnl_u: 0.4 },
    ],
    trades: [
      {
        ts: `${day}T14:22:00+01:00`,
        ticker: "ETHUSDT",
        side: "SELL",
        pnl: -0.85,
        reason: "stop",
        lane: "produkcija",
        signal: "short",
      },
      {
        ts: `${day}T15:01:00+01:00`,
        ticker: "SOLUSDT",
        side: "SELL",
        pnl: 1.2,
        reason: "target",
        lane: "produkcija",
        signal: "short",
      },
    ],
    notes: [
      `${day}T12:00 sample — čeka prvi sync s burze`,
      `${day}T12:01 playbook short @ short wave`,
    ],
    stand_why: "sample",
    probe: { burned: false, kinds: [] },
  };
}
