import { NextRequest, NextResponse } from "next/server";
import { hasValidSession } from "@/lib/admin-auth";
import { listItemsForAdmin } from "@/lib/claims";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  try {
    if (!(await hasValidSession(request))) {
      return NextResponse.json({ ok: false }, { status: 401, headers: noStore });
    }
    const items = await listItemsForAdmin();
    const claimed = items.filter((item) => item.claimerName).length;
    return NextResponse.json(
      { total: items.length, claimed, free: items.length - claimed, items },
      { headers: noStore },
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin list failed");
    return NextResponse.json({ ok: false }, { status: 500, headers: noStore });
  }
}
