import { env as cloudflareEnv } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { products } from '@/data/products';

export const prerender = false;

type ClickDataset = {
  writeDataPoint(point: { indexes: string[]; blobs: string[]; doubles: number[] }): void;
};

const catalogSlugs = new Set(products.map(({ slug }) => slug));
const intents = new Set(['ask', 'buy', 'general']);
const noCache = { 'Cache-Control': 'no-store' };

const getDataset = (locals: App.Locals) =>
  (cloudflareEnv as unknown as { NOVIXA_CLICKS?: ClickDataset }).NOVIXA_CLICKS;

// Check the deployment binding without creating an event or exposing any counts.
export const HEAD: APIRoute = ({ locals }) =>
  new Response(null, { status: getDataset(locals) ? 204 : 503, headers: noCache });

export const POST: APIRoute = async ({ request, locals, url }) => {
  if (
    request.headers.get('Origin') !== url.origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  ) return new Response(null, { status: 403, headers: noCache });

  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1')
    return new Response(null, { status: 204, headers: noCache });

  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400, headers: noCache });
  try {
    const decoder = new TextDecoder();
    let body = '';
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 180) {
        void reader.cancel().catch(() => {});
        return new Response(null, { status: 413, headers: noCache });
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const { product, intent } = JSON.parse(body);
    if (
      typeof product !== 'string' || (product !== 'general' && !catalogSlugs.has(product)) ||
      typeof intent !== 'string' || !intents.has(intent)
    ) return new Response(null, { status: 400, headers: noCache });

    const dataset = getDataset(locals);
    if (!dataset) return new Response(null, { status: 503, headers: noCache });

    // No cookies, customer IDs, IP addresses, destinations, or message text.
    dataset.writeDataPoint({ indexes: [product], blobs: [product, intent], doubles: [1] });
    return new Response(null, { status: 204, headers: noCache });
  } catch (error) {
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 503, headers: noCache });
  }
};
