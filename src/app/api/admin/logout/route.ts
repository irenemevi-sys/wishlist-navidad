import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, cookieOptions, endSession } from "@/lib/admin-auth";
import { isAllowedWrite } from "@/lib/write-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isAllowedWrite(request)) {
    return NextResponse.json({ ok: false }, { status: 403, headers: noStore });
  }
  try {
    await endSession();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin logout failed");
    return NextResponse.json({ ok: false }, { status: 500, headers: noStore });
  }
  const response = NextResponse.json({ ok: true }, { headers: noStore });
  response.cookies.set(ADMIN_COOKIE, "", cookieOptions(0));
  return response;
}
