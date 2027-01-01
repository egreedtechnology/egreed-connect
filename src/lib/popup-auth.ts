/** Only the hosted consent route is a valid continuation after authentication. */
export function authorizationNext(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/oauth/authorize?')) return undefined;
  try {
    const url = new URL(value, 'https://identity.invalid');
    if (url.origin !== 'https://identity.invalid' || url.pathname !== '/oauth/authorize' || url.hash) return undefined;
    return value;
  } catch { return undefined; }
}

/** Called only with a redirect returned by the verified authorization handler. */
export function popupResult(redirectTo: string) {
  const url = new URL(redirectTo);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password) throw new Error('Unsafe return address.');
  return { origin: url.origin, message: { type: 'egreed:authorization', redirectTo: url.toString(), state: url.searchParams.get('state') } };
}
