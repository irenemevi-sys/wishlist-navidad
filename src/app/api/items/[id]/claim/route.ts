import { NextRequest, NextResponse } from "next/server";
import { claimItem } from "@/lib/claims";
import { isAllowedWrite } from "@/lib/write-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAllowedWrite(request)) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403, headers: noStore });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4000) {
      return NextResponse.json(
        { ok: false, error: "invalid_name" },
        { status: 400, headers: noStore },
      );
    }
    body = JSON.parse(raw) as unknown;
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_name" },
      { status: 400, headers: noStore },
    );
  }

  const name =
    body && typeof body === "object" && "name" in body
      ? (body as { name?: unknown }).name
      : undefined;
  const { id } = await context.params;

  try {
    const result = await claimItem(id, name);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status, headers: noStore },
      );
    }
    return NextResponse.json({ ok: true, state: result.state }, { headers: noStore });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "claim failed");
    return NextResponse.json({ ok: false, error: "server" }, { status: 500, headers: noStore });
  }
}
