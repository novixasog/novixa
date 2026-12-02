# Clics a WhatsApp en NOVIXA

El sitio cuenta clics al abrir WhatsApp, no mensajes enviados ni ventas. Guarda únicamente el identificador del producto e intención (`ask`, `buy` o `general`), además de la hora estándar de Cloudflare. No guarda el mensaje, ni cookies, ni datos de contacto. Visitas y clics sin JavaScript no se cuentan, y algunos bloqueadores pueden impedir la medición. Si la medición falla, los botones de WhatsApp siguen funcionando.

Los eventos se escriben en el conjunto `novixa_whatsapp_clicks` de Cloudflare Workers Analytics Engine. La tienda funciona aunque la medición no esté habilitada. Para activarla, habilita Workers Analytics Engine en la cuenta de Cloudflare, luego agrega este bloque a `wrangler.toml` y publica de nuevo:

```toml
[[analytics_engine_datasets]]
binding = "NOVIXA_CLICKS"
dataset = "novixa_whatsapp_clicks"
```
 `HEAD /api/whatsapp-click` comprueba si está disponible sin añadir eventos.

## Consultar los últimos 7 días

Con el ID de cuenta y un token de solo lectura con permiso **Account Analytics: Read**, desde un terminal donde estas variables ya estén configuradas:

```bash
curl --fail-with-body --silent --show-error \
  "https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/analytics_engine/sql" \
  --header "Authorization: Bearer ${CF_ANALYTICS_READ_TOKEN}" --data-binary @- <<'SQL'
SELECT blob1 AS producto, blob2 AS intencion, SUM(_sample_interval * double1) AS clics
FROM novixa_whatsapp_clicks
WHERE timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY producto, intencion
ORDER BY clics DESC
FORMAT Pretty
SQL
```

Guarda el token en tu entorno, no en el repositorio ni en un chat. La [referencia de Cloudflare](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) explica cómo crearlo. Los resultados estiman clics, que pueden incluir repeticiones; para calcular ventas, contrasta con pedidos efectivamente cerrados.
