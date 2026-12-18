import { NextRequest, NextResponse } from "next/server";
import { listItems } from "@/lib/claims";
import { normalizeName } from "@/lib/names";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  try {
    const name = normalizeName(request.nextUrl.searchParams.get("name"));
    const items = await listItems(name);
    return NextResponse.json({ items }, { headers: noStore });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "list failed");
    return NextResponse.json({ error: "server" }, { status: 500, headers: noStore });
  }
}
