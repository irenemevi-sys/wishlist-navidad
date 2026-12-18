import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, cookieOptions, createSessionToken, passwordMatches } from "@/lib/admin-auth";
import { readLimitedText } from "@/lib/small-body";
import { isAllowedWrite } from "@/lib/write-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isAllowedWrite(request)) {
    return NextResponse.json({ ok: false }, { status: 403, headers: noStore });
  }
  const raw = await readLimitedText(request, 1000);
  if (raw === null) {
    return NextResponse.json({ ok: false }, { status: 400, headers: noStore });
  }
  let password = "";
  try {
    const body = JSON.parse(raw) as { password?: unknown };
    if (typeof body.password === "string") password = body.password;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers: noStore });
  }
  if (!passwordMatches(password)) {
    return NextResponse.json({ ok: false }, { status: 401, headers: noStore });
  }
  try {
    const token = await createSessionToken();
    const response = NextResponse.json({ ok: true }, { headers: noStore });
    response.cookies.set(ADMIN_COOKIE, token, cookieOptions(12 * 60 * 60));
    return response;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin login failed");
    return NextResponse.json({ ok: false }, { status: 500, headers: noStore });
  }
}
