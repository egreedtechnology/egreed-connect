/** Public, credential-free script. The application server supplies the PKCE authorization URL. */
export const EGREED_POPUP_SDK = String.raw`(() => {
  const issuer = new URL(document.currentScript.src).origin;
  let active = false;
  window.EgreedID = Object.freeze({
    signIn({ authorizationUrl }) {
      if (active) return Promise.reject(new Error('A sign-in window is already open.'));
      const url = new URL(authorizationUrl);
      const callback = new URL(url.searchParams.get('redirect_uri'));
      const state = url.searchParams.get('state');
      if (url.origin !== issuer || url.pathname !== '/oauth/authorize' || callback.origin !== location.origin || !state || !url.searchParams.get('client_id') || url.searchParams.get('response_type') !== 'code' || url.searchParams.get('code_challenge_method') !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get('code_challenge') || '')) {
        return Promise.reject(new Error('Use a server-generated authorization URL with state, PKCE S256 and a same-origin registered callback.'));
      }
      url.searchParams.set('display', 'popup');
      const popup = window.open(url.href, '_blank', 'popup,width=460,height=720,left=' + Math.max(0, (screen.width - 460) / 2) + ',top=' + Math.max(0, (screen.height - 720) / 2));
      if (!popup) { url.searchParams.delete('display'); location.assign(url.href); return Promise.resolve({ redirected: true }); }
      active = true;
      return new Promise((resolve, reject) => {
        const cleanup = () => { active = false; clearInterval(closed); clearTimeout(deadline); window.removeEventListener('message', receive); };
        const receive = (event) => {
          if (event.origin !== issuer || event.source !== popup || !event.data || event.data.type !== 'egreed:authorization' || event.data.state !== state) return;
          let result;
          try { result = new URL(event.data.redirectTo); } catch { return; }
          const actual = new URL(result.href); actual.searchParams.delete('code'); actual.searchParams.delete('state'); actual.searchParams.delete('error'); actual.searchParams.delete('error_description');
          if (actual.href !== callback.href || result.searchParams.get('state') !== state || (!result.searchParams.get('code') && !result.searchParams.get('error'))) return;
          cleanup(); popup.close(); resolve({ redirected: true }); location.assign(result.href);
        };
        window.addEventListener('message', receive);
        const closed = setInterval(() => { if (popup.closed) { cleanup(); reject(new Error('Sign-in window closed. Please try again.')); } }, 500);
        const deadline = setTimeout(() => { cleanup(); popup.close(); reject(new Error('Sign-in timed out. Please try again.')); }, 600000);
      });
    }
  });
})();`;
