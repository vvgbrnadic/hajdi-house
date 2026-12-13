import { NextRequest, NextResponse } from "next/server";
import { upsertDay, type DayPayload } from "../../../lib/db";

export const runtime = "nodejs";

function authorized(req: NextRequest): boolean {
  const secret = process.env.MUNJA_DAN_INGEST_SECRET || "";
  if (!secret) {
    // Local/dev without secret: allow only when not in production host
    return !process.env.CURSOR_APP_ID && process.env.NODE_ENV !== "production";
  }
  const hdr = req.headers.get("authorization") || "";
  const token = hdr.toLowerCase().startsWith("bearer ")
    ? hdr.slice(7).trim()
    : (req.headers.get("x-munja-dan-secret") || "").trim();
  return Boolean(token) && token === secret;
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  let body: DayPayload;
  try {
    body = (await req.json()) as DayPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }
  const day = String(body?.day || "").slice(0, 32);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return NextResponse.json({ ok: false, error: "day required YYYY-MM-DD" }, { status: 400 });
  }
  if (!process.env.DATABASE_URL) {
    // Preview without DB: accept but do not persist
    return NextResponse.json({
      ok: true,
      stored: false,
      sample: true,
      day,
      note: "DATABASE_URL not set — accepted, not persisted",
    });
  }
  try {
    const payload: DayPayload = { ...body, day, sample: false, synced_at: new Date().toISOString() };
    await upsertDay(day, payload);
    return NextResponse.json({ ok: true, stored: true, day });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "store failed";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
