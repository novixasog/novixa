document.addEventListener('click', (event) => {
  if (document.body.dataset.waTrack === 'off') return; // El soporte no cuenta como interés de compra.
  if (!event.isTrusted || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link || new URL(link.href).hostname !== 'wa.me') return;
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl || navigator.doNotTrack === '1') return;

  const cardLink = link.closest('article')?.querySelector<HTMLAnchorElement>('a[href^="/productos/"]');
  const cardProduct = cardLink?.getAttribute('href')?.match(/^\/productos\/([a-z0-9-]+)\/?$/)?.[1];
  const product = link.dataset.waProduct ?? cardProduct ?? document.body.dataset.waProduct ?? 'general';
  const inferredIntent = /comprar/i.test(link.getAttribute('aria-label') ?? link.textContent ?? '') ? 'buy' : product === 'general' ? 'general' : 'ask';
  const intent = link.dataset.waIntent ?? inferredIntent;
  const body = JSON.stringify({ product, intent });

  // Keep the original wa.me URL and navigation; an unavailable tracker cannot interrupt the customer.
  void fetch('/api/whatsapp-click', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  }).catch(() => {});
});
