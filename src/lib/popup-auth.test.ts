import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
import { authorizationNext, popupResult } from './popup-auth';
import { EGREED_POPUP_SDK } from './egreed-sdk';

test('sign-in continuation is restricted to the hosted authorization path', () => {
  const next = '/oauth/authorize?redirect_uri=https://app.example/callback&display=popup';
  assert.equal(authorizationNext(next), next);
  for (const value of ['https://evil.example', '//evil.example', '/account', '/oauth/authorize?x=1#fragment']) assert.equal(authorizationNext(value), undefined);
});
test('popup messages target exactly the verified callback origin', () => {
  const result = popupResult('https://app.example/callback?code=one-use&state=abc');
  assert.equal(result.origin, 'https://app.example');
  assert.equal(result.message.state, 'abc');
  assert.equal(result.message.type, 'egreed:authorization');
  assert.throws(() => popupResult('http://app.example/callback?code=x'));
  assert.throws(() => popupResult('https://user:pass@app.example/callback'));
  assert.equal(popupResult('http://localhost:3000/callback').origin, 'http://localhost:3000');
});
function harness(blocked = false) {
  const navigations: string[] = [];
  const popup = { closed: false, close() { this.closed = true; } };
  let receive: (event: unknown) => void = () => {};
  const window: any = { open: () => blocked ? null : popup, addEventListener: (_: string, fn: any) => { receive = fn; }, removeEventListener: () => {} };
  runInNewContext(EGREED_POPUP_SDK, { window, URL, Promise, Error, Object, document: { currentScript: { src: 'https://id.example/api/public/sdk/egreed.js' } }, location: { origin: 'https://app.example', assign: (url: string) => navigations.push(url) }, screen: { width: 1280, height: 1800 }, setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 2, clearTimeout: () => {} });
  const authorization = new URL('https://id.example/oauth/authorize');
  for (const [key, value] of Object.entries({ client_id: 'test-client', redirect_uri: 'https://app.example/callback', response_type: 'code', state: 'random-state', code_challenge_method: 'S256', code_challenge: 'a'.repeat(43) })) authorization.searchParams.set(key, value);
  return { window, popup, navigations, authorization, receive: (event: unknown) => receive(event) };
}
test('SDK rejects missing state, wrong issuer and a foreign callback before opening', async () => {
  for (const change of ['state', 'issuer', 'callback']) {
    const h = harness();
    if (change === 'state') h.authorization.searchParams.delete('state');
    if (change === 'issuer') h.authorization.hostname = 'evil.example';
    if (change === 'callback') h.authorization.searchParams.set('redirect_uri', 'https://evil.example/callback');
    await assert.rejects(h.window.EgreedID.signIn({ authorizationUrl: h.authorization.href }));
    assert.equal(h.navigations.length, 0);
  }
});
test('SDK ignores spoofed origin, window, state and changed callback before valid completion', async () => {
  const h = harness();
  const pending = h.window.EgreedID.signIn({ authorizationUrl: h.authorization.href });
  const data = { type: 'egreed:authorization', state: 'random-state', redirectTo: 'https://app.example/callback?code=one-use&state=random-state' };
  for (const event of [
    { origin: 'https://evil.example', source: h.popup, data },
    { origin: 'https://id.example', source: {}, data },
    { origin: 'https://id.example', source: h.popup, data: { ...data, state: 'wrong' } },
    { origin: 'https://id.example', source: h.popup, data: { ...data, redirectTo: 'https://app.example/other?code=x&state=random-state' } },
  ]) { h.receive(event); assert.equal(h.navigations.length, 0); }
  h.receive({ origin: 'https://id.example', source: h.popup, data });
  await pending;
  assert.deepEqual(h.navigations, [data.redirectTo]);
  assert.equal(h.popup.closed, true);
});
test('SDK falls back to a full redirect when the popup is blocked', async () => {
  const h = harness(true);
  await h.window.EgreedID.signIn({ authorizationUrl: h.authorization.href });
  assert.equal(h.navigations.length, 1);
  assert.equal(new URL(h.navigations[0]!).searchParams.has('display'), false);
});
