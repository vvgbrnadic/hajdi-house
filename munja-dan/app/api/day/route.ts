import { NextRequest, NextResponse } from "next/server";
import { getDay, listDays } from "../../../lib/db";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const day = req.nextUrl.searchParams.get("day") || undefined;
  const list = req.nextUrl.searchParams.get("list") === "1";
  try {
    if (list) {
      const days = await listDays(21);
      return NextResponse.json({ ok: true, days });
    }
    const row = await getDay(day || undefined);
    if (!row) {
      return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      day: row.day,
      synced_at: row.synced_at,
      sample: row.sample,
      payload: row.payload,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "read failed";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
