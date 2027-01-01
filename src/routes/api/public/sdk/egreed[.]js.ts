import { createFileRoute } from '@tanstack/react-router';
import { EGREED_POPUP_SDK } from '@/lib/egreed-sdk';

export const Route = createFileRoute('/api/public/sdk/egreed.js')({
  server: { handlers: { GET: () => new Response(EGREED_POPUP_SDK, { headers: {
    'Content-Type': 'application/javascript; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  } }) } },
});
