import { getDay, listDays, type DayPayload } from "../lib/db";

export const dynamic = "force-dynamic";

function money(n: unknown, cls = true) {
  if (n == null || Number.isNaN(Number(n))) {
    return <span className="muted">—</span>;
  }
  const v = Number(n);
  const c = !cls ? "" : v > 0 ? "up" : v < 0 ? "down" : "flat";
  return <span className={c}>{v.toFixed(2)} $</span>;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="row">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function fmtSync(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("hr-HR", {
      timeZone: "Europe/Zagreb",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const sp = await searchParams;
  const wanted = sp.day?.trim() || undefined;
  const row = await getDay(wanted);
  const days = await listDays(14);
  const p: DayPayload = row?.payload || { day: wanted || "—" };
  const day = row?.day || p.day || "—";
  const pnl = Number(p.day_pnl ?? 0);
  const pnlCls = pnl > 0 ? "up" : pnl < 0 ? "down" : "flat";
  const pb = (p.playbook || {}) as Record<string, unknown>;
  const positions = Array.isArray(p.positions) ? p.positions : [];
  const trades = Array.isArray(p.trades) ? p.trades : [];
  const notes = Array.isArray(p.notes) ? p.notes : [];
  const kindScore = (p.kind_score || {}) as Record<string, number>;
  const probe = (p.probe || {}) as Record<string, unknown>;

  return (
    <main>
      <p className="brand">Munja</p>
      <p className="sub">Dan · {day} · Zagreb</p>

      {row?.sample ? (
        <p className="banner">
          Sample podaci — burza još nije syncala. Kad Mac radi, zadnji snapshot ostaje ovdje i kad je offline.
        </p>
      ) : (
        <p className="banner">Zadnji sync: {fmtSync(row?.synced_at || p.synced_at)} (Europe/Zagreb)</p>
      )}

      {days.length > 0 && (
        <div className="days">
          {days.map((d) => (
            <a key={d} href={d === day ? "/" : `/?day=${d}`} className={d === day ? "on" : undefined}>
              {d.slice(5)}
            </a>
          ))}
        </div>
      )}

      <h2>PnL</h2>
      <div className={`hero ${pnlCls}`}>
        {`${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)} $`}
      </div>
      <Row label="Equity" value={money(p.equity, false)} />
      <Row label="Cash" value={money(p.cash, false)} />
      <Row label="Peak dana" value={money(p.peak)} />
      <Row
        label="Stanje"
        value={
          p.banked ? "bank" : p.cold ? "led" : p.stand_why && p.stand_why !== "sample" ? String(p.stand_why) : "otvoreno"
        }
      />

      <h2>Playbook</h2>
      <Row label="Kind" value={String(pb.kind || "—")} />
      <Row label="Wave" value={String(pb.wave || "—")} />
      <Row label="Alt" value={String(pb.alt || "—")} />
      <Row label="Izvor" value={String(pb.source || "—")} />
      <Row label="Tight" value={pb.tight ? "da" : "ne"} />
      <Row label="Regime" value={`${p.regime || "—"} (${p.regime_score ?? "—"})`} />
      <Row
        label="Probe"
        value={
          probe.burned
            ? `burn ${Array.isArray(probe.kinds) ? (probe.kinds as string[]).join(",") || "all" : "all"}`
            : "ok"
        }
      />

      {Object.keys(kindScore).length > 0 && (
        <>
          <h2>Kind score</h2>
          {Object.entries(kindScore)
            .sort((a, b) => Number(b[1]) - Number(a[1]))
            .slice(0, 8)
            .map(([k, v]) => (
              <Row key={k} label={k} value={money(v)} />
            ))}
        </>
      )}

      <h2>Pozicije</h2>
      {positions.length === 0 ? (
        <p className="muted">Nema otvorene.</p>
      ) : (
        positions.map((pos, i) => (
          <div className="trade" key={i}>
            <b>
              {String(pos.ticker || "?")} · {String(pos.side || pos.kind || "")}
            </b>
            <span>{money(pos.pnl_u ?? pos.pnl)}</span>
          </div>
        ))
      )}

      <h2>Tradeovi</h2>
      {trades.length === 0 ? (
        <p className="muted">Još nema zatvorenih danas.</p>
      ) : (
        [...trades].reverse().slice(0, 40).map((t, i) => (
          <div className="trade" key={i}>
            <b>
              {String(t.ticker || "?")} · {String(t.side || "")} · {String(t.signal || t.kind || "")}
            </b>
            <span className="muted">
              {String(t.reason || "")} · {String(t.lane || "")} · {String(t.ts || "").slice(11, 16)}
            </span>
            <div>{money(t.pnl)}</div>
          </div>
        ))
      )}

      <h2>Bilješke</h2>
      {notes.length === 0 ? (
        <p className="muted">—</p>
      ) : (
        notes.slice(-20).map((n, i) => (
          <div className="row" key={i}>
            <span className="muted">{String(n)}</span>
          </div>
        ))
      )}
    </main>
  );
}
