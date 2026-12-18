import { NextRequest, NextResponse } from "next/server";
import { hasValidSession } from "@/lib/admin-auth";
import { releaseClaim } from "@/lib/claims";
import { isAllowedWrite } from "@/lib/write-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAllowedWrite(request)) {
    return NextResponse.json({ ok: false }, { status: 403, headers: noStore });
  }
  try {
    if (!(await hasValidSession(request))) {
      return NextResponse.json({ ok: false }, { status: 401, headers: noStore });
    }
    const { id } = await context.params;
    const released = await releaseClaim(id);
    if (!released) {
      return NextResponse.json({ ok: false }, { status: 404, headers: noStore });
    }
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin release failed");
    return NextResponse.json({ ok: false }, { status: 500, headers: noStore });
  }
}
