import { defineMiddleware } from 'astro:middleware';

// NOVIXA serves pre-built catalog pictures; no remote image optimization is needed.
export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);
  if (url.pathname === '/_image' || url.pathname.startsWith('/_image/')) {
    return new Response(null, {
      status: 404,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  }
  const response = await next();
  const headers = new Headers(response.headers);
  if (!headers.has('X-Content-Type-Options')) headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('X-Frame-Options')) headers.set('X-Frame-Options', 'DENY');
  if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('Permissions-Policy')) headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Do not replace the administrator's more restrictive CSP or caching policy.
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});
