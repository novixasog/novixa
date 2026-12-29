import type { APIRoute } from 'astro';
import { categories, products } from '@/data/products';
import { novedadesProductos } from '@/data/novedades';

export const prerender = true;

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Set the canonical site in astro.config.mjs before building the sitemap.');

  const paths = [
    '/',
    '/soporte-tecnico/',
    '/desarrollo-web/',
    '/novedades/',
    ...categories.map(({ slug }) => `/categorias/${encodeURIComponent(slug)}/`),
    ...products.map(({ slug }) => `/productos/${encodeURIComponent(slug)}/`),
    ...novedadesProductos.map(({ slug }) => `/novedades/${encodeURIComponent(slug)}/`),
  ];

  const urls = [...new Set(paths)].map((path) =>
    `  <url><loc>${escapeXml(new URL(path, site).href)}</loc></url>`,
  );

  return new Response(
    ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
