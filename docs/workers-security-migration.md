# Migración NOVIXA a Workers: revisión de seguridad
Esta rama es exclusiva de pruebas. No conectar el dominio ni datos reales desde la rama.
- Astro 7.5.3 y @astrojs/cloudflare 15.0.0; compilación, pruebas de compra aisladas (D1 ficticia, respuesta de Bold simulada) y diseño móvil/escritorio comprobados.
- Antes de migrar: revisar reglas de Cloudflare, exportar respaldo privado y verificar recuperación, confirmar plan sin costos adicionales, preparar un Worker de prueba con secretos exclusivamente ficticios. Nunca copiar secretos a archivos, código o registro. Credenciales reales deben introducirse directamente en el dashboard.
- Para corte: mantener despliegue Pages anterior disponible, configurar D1 de producción, valores legales y secretos existentes mediante mecanismo seguro, comprobar panel y disponibilidad y hacer validación de Bold en ambiente de pruebas. No enviar pedidos ni pagos reales de prueba. Cambiar el dominio únicamente cuando exista un procedimiento de reversión y el titular confirme el corte.
- El sitio debe rechazar el acceso de administrador y el checkout real desde cualquier host que no sea novixa.lat. Staging no tiene datos, llaves ni conexiones de producción.
- Se mantienen bloqueo del endpoint de imágenes, cabeceras HTTP seguras y regla de Cloudflare para el panel.
