// Allow browser writes from this app. Do not compare Origin to Host:
// once published, the request host is the platform's, not the public origin.
export function isAllowedWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  return origin !== null && origin !== "" && origin !== "null";
}
