/** Rules shared by server guards and regression tests. */
export function requiresSecondFactor(factors: { status: string }[], assurance: unknown): boolean {
  return factors.some((f) => f.status === "verified") && assurance !== "aal2";
}

export function exactRedirectAllowed(registered: string[], value: string): boolean {
  try {
    const url = new URL(value);
    const local = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return registered.includes(value) && (url.protocol === "https:" || local)
      && !url.username && !url.password && !url.hash;
  } catch { return false; }
}

export function activeTokenAllowed(
  token: { revoked_at: string | null; expires_at: string },
  client: { is_active: boolean } | null,
  now = Date.now(),
): boolean {
  return client?.is_active === true && !token.revoked_at && Date.parse(token.expires_at) > now;
}

/** Only operator-approved public DNS hosts, never caller-supplied networks. */
export function webhookDestinationAllowed(value: string, approvedHosts: string[]): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.hash || (url.port && url.port !== "443")) return false;
    // Exclude literal IPs, local/special names and wildcard configurations.
    if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.includes("[")
      || /(^|\.)(localhost|local|internal|test|invalid|example)$/.test(host)) return false;
    return approvedHosts.some((h) => h.trim().toLowerCase() === host);
  } catch { return false; }
}