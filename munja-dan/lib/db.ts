import { Pool } from "pg";
import { samplePayload } from "./sample";

let pool: Pool | null = null;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 4 });
  }
  return pool;
}

export type DayPayload = {
  day: string;
  synced_at?: string;
  sample?: boolean;
  cash?: number;
  equity?: number;
  day_pnl?: number;
  peak?: number;
  banked?: boolean;
  cold?: boolean;
  playbook?: Record<string, unknown>;
  regime?: string;
  regime_score?: number;
  kind_score?: Record<string, number>;
  positions?: Array<Record<string, unknown>>;
  trades?: Array<Record<string, unknown>>;
  notes?: string[];
  stand_why?: string;
  probe?: Record<string, unknown>;
};

export async function ensureSchema(): Promise<void> {
  const p = getPool();
  if (!p) return;
  await p.query(`
    CREATE TABLE IF NOT EXISTS day_snapshots (
      day_key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function upsertDay(day: string, payload: DayPayload): Promise<void> {
  const p = getPool();
  if (!p) {
    throw new Error("DATABASE_URL missing");
  }
  await ensureSchema();
  await p.query(
    `INSERT INTO day_snapshots (day_key, payload, synced_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (day_key) DO UPDATE
       SET payload = EXCLUDED.payload, synced_at = NOW()`,
    [day, JSON.stringify(payload)],
  );
}

export async function getDay(day?: string): Promise<{
  day: string;
  payload: DayPayload;
  synced_at: string | null;
  sample: boolean;
} | null> {
  const p = getPool();
  if (!p) {
    const sample = samplePayload();
    return {
      day: sample.day,
      payload: sample,
      synced_at: sample.synced_at || null,
      sample: true,
    };
  }
  await ensureSchema();
  if (day) {
    const r = await p.query(
      `SELECT day_key, payload, synced_at FROM day_snapshots WHERE day_key = $1`,
      [day],
    );
    if (!r.rows[0]) return null;
    return {
      day: r.rows[0].day_key,
      payload: r.rows[0].payload,
      synced_at: r.rows[0].synced_at?.toISOString?.() || String(r.rows[0].synced_at),
      sample: false,
    };
  }
  const r = await p.query(
    `SELECT day_key, payload, synced_at FROM day_snapshots ORDER BY day_key DESC LIMIT 1`,
  );
  if (!r.rows[0]) {
    const sample = samplePayload();
    return {
      day: sample.day,
      payload: sample,
      synced_at: sample.synced_at || null,
      sample: true,
    };
  }
  return {
    day: r.rows[0].day_key,
    payload: r.rows[0].payload,
    synced_at: r.rows[0].synced_at?.toISOString?.() || String(r.rows[0].synced_at),
    sample: false,
  };
}

export async function listDays(limit = 14): Promise<string[]> {
  const p = getPool();
  if (!p) return [samplePayload().day];
  await ensureSchema();
  const r = await p.query(
    `SELECT day_key FROM day_snapshots ORDER BY day_key DESC LIMIT $1`,
    [limit],
  );
  return r.rows.map((row) => String(row.day_key));
}
