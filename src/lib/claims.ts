import "server-only";
import { sql } from "@/lib/db";
import { namesMatch, normalizeName } from "@/lib/names";
import { products } from "@/lib/products";

export type ItemState = "available" | "mine" | "taken";

export type PublicItem = {
  id: string;
  name: string;
  price: string;
  url: string;
  state: ItemState;
};

type ClaimResult =
  | { ok: true; state: "mine" }
  | { ok: false; status: 400 | 404 | 409; error: "invalid_name" | "unknown_item" | "taken" };

export async function listItems(visitorName: string | null): Promise<PublicItem[]> {
  const rows = await sql<{ product_id: string; claimer_name: string }>(
    "select product_id, claimer_name from claims",
  );
  const byId = new Map(rows.map((row) => [row.product_id, row.claimer_name]));
  return products.map((product) => {
    const claimer = byId.get(product.id);
    let state: ItemState = "available";
    if (claimer) {
      state = visitorName && namesMatch(claimer, visitorName) ? "mine" : "taken";
    }
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      url: product.url,
      state,
    };
  });
}

export async function claimItem(productId: string, rawName: unknown): Promise<ClaimResult> {
  const product = products.find((item) => item.id === productId);
  if (!product) return { ok: false, status: 404, error: "unknown_item" };
  const name = normalizeName(rawName);
  if (!name) return { ok: false, status: 400, error: "invalid_name" };

  const inserted = await sql<{ product_id: string }>(
    `insert into claims (product_id, claimer_name)
     values ($1, $2)
     on conflict (product_id) do nothing
     returning product_id`,
    [product.id, name],
  );
  if (inserted.length > 0) return { ok: true, state: "mine" };

  const existing = await sql<{ claimer_name: string }>(
    "select claimer_name from claims where product_id = $1",
    [product.id],
  );
  const claimer = existing[0]?.claimer_name;
  if (claimer && namesMatch(claimer, name)) return { ok: true, state: "mine" };
  return { ok: false, status: 409, error: "taken" };
}

export type AdminItem = {
  id: string;
  name: string;
  price: string;
  claimerName: string | null;
  claimedAt: string | null;
};

function claimedAtIso(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
}

export async function listItemsForAdmin(): Promise<AdminItem[]> {
  const rows = await sql<{ product_id: string; claimer_name: string; claimed_at: unknown }>(
    "select product_id, claimer_name, claimed_at from claims",
  );
  const byId = new Map(rows.map((row) => [row.product_id, row]));
  return products.map((product) => {
    const claim = byId.get(product.id);
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      claimerName: claim?.claimer_name ?? null,
      claimedAt: claim ? claimedAtIso(claim.claimed_at) : null,
    };
  });
}

export async function releaseClaim(productId: string): Promise<boolean> {
  const product = products.find((item) => item.id === productId);
  if (!product) return false;
  await sql("delete from claims where product_id = $1", [product.id]);
  return true;
}
