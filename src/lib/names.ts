const CONTROL_OR_MARKUP = /[\u0000-\u001F\u007F<>&{}`\\]/u;

export function normalizeName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 40) return null;
  if (!/\p{L}/u.test(name)) return null;
  if (CONTROL_OR_MARKUP.test(name)) return null;
  return name;
}

export function namesMatch(a: string, b: string): boolean {
  return (
    a.normalize("NFC").localeCompare(b.normalize("NFC"), "es", { sensitivity: "accent" }) === 0
  );
}
