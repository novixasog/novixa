// Productos bajo pedido por consulta. No forman parte de products.ts, stock ni checkout.
export const novedadesProductos = [
  {
    slug: 'gafas-xg89', name: 'Gafas inteligentes Bluetooth XG89', price: 89900,
    category: 'Audio y accesorios', image: '/novedades/gafas-xg89.webp',
    description: 'Escucha música y atiende llamadas con audio Bluetooth integrado en tus gafas.',
    features: ['Audio Bluetooth integrado', 'Control táctil', 'Compatible con Android y iPhone', 'Batería recargable'],
  },
  {
    slug: 'powerbank-eo103', name: 'Power bank Yookie EO103', price: 104900,
    category: 'Energía portátil', image: '/novedades/powerbank-eo103.webp',
    description: 'Energía portátil de 10.000 mAh para acompañarte durante el día.',
    features: ['Capacidad nominal de 10.000 mAh', 'Carga rápida de hasta 22,5 W según dispositivo compatible', 'Diseño portátil'],
  },
  {
    slug: 'camara-c1', name: 'Cámara WiFi inteligente Yookie C1', price: 169900,
    category: 'Hogar inteligente', image: '/novedades/camara-c1.webp',
    description: 'Supervisa tus espacios mediante una cámara WiFi inteligente.',
    features: ['Conectividad WiFi', 'Modo día y noche', 'Detección de movimiento', 'Audio bidireccional'],
  },
  {
    slug: 'pantalla-selfie', name: 'Pantalla selfie para celular', price: 299900,
    category: 'Creación de contenido', image: '/novedades/pantalla-selfie.webp',
    description: 'Monitor externo magnético para encuadrarte con la cámara trasera del teléfono al crear contenido.',
    features: ['Visualización del encuadre en tiempo real', 'Diseño magnético', 'Para vlogs, selfies y creación de contenido', 'Consultar compatibilidad con tu celular'],
  },
] as const;
export type NovedadProducto = typeof novedadesProductos[number];
