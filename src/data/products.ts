import type { Product, Category } from '@/lib/types';

export const products: Product[] = [
  {
    slug: 'dron-novixa',
    name: 'Dron NOVIXA con Cámara HD',
    category: 'drones',
    categoryLabel: 'Drones',
    price: 980000,
    compareAtPrice: 1500000,
    shortDescription: 'Graba tus aventuras desde el aire y llévalo a donde vayas.',
    description: 'Redescubre tus paseos, paisajes y proyectos de video desde el aire. El Dron NOVIXA tiene cámara HD y un diseño plegable que facilita guardarlo y transportarlo.',
    features: ['Cámara HD para videos aéreos', 'Diseño plegable y fácil de transportar', 'Control remoto con pantalla'],
    icon: 'drone',
    image: '/products/dron-novixa.webp',
    photoFocusY: 39,
    promoImage: '/products/dron-novixa.webp',
    warrantyMonths: 6,
    warrantyLabel: 'Por defectos de fabricación',
    inStock: true,
    featured: true,
    isNew: true,
  },
  {
    slug: 'audifonos-enc-hifi',
    name: 'Audífonos Inalámbricos ENC/Hi-Fi',
    category: 'audifonos',
    categoryLabel: 'Audífonos',
    price: 85000,
    shortDescription: 'Música nítida y llamadas más claras, sin cables.',
    description: 'Lleva tu música y tus llamadas a todas partes con estos audífonos ligeros. El sonido Hi-Fi le da claridad a tus playlists y la tecnología ENC ayuda a reducir el ruido de fondo en llamadas. El estuche de carga cabe en el bolsillo.',
    features: ['Tecnología ENC para reducir el ruido en llamadas', 'Sonido Hi-Fi', 'Controles táctiles', 'Estuche de carga incluido'],
    icon: 'earbuds',
    image: '/products/audifonos-enc-hifi.webp',
    photoFocusY: 51,
    promoImage: '/products/audifonos-enc-hifi.webp',
    warrantyMonths: 6,
    inStock: true,
    featured: true,
    isNew: true,
  },
  {
    slug: 'beats-solo-4',
    name: 'Beats Solo 4 Inalámbricos',
    category: 'audifonos',
    categoryLabel: 'Audífonos',
    price: 150000,
    shortDescription: 'Tus playlists sin cables, con un diseño plegable para llevar.',
    description: 'Disfruta tus playlists, podcasts y videos con estos audífonos de diadema. Se conectan por Bluetooth y se pliegan para guardarlos cuando vas de camino. Consulta por WhatsApp la disponibilidad en crema, azul y negro.',
    features: ['Conexión Bluetooth', 'Diseño plegable y portátil', 'Colores: crema, azul y negro, sujetos a disponibilidad'],
    icon: 'headphones',
    image: '/products/beats-solo-4.webp',
    photoFocusY: 42,
    promoImage: '/products/beats-solo-4.webp',
    warrantyMonths: 6,
    inStock: true,
    featured: true,
    isNew: true,
  },
  {
    slug: 'lanzador-hidrogel',
    name: 'Lanzador Recreativo de Hidrogel',
    category: 'recreacion',
    categoryLabel: 'Recreación',
    price: 140000,
    shortDescription: 'Un accesorio para juegos recreativos en espacios privados.',
    description: 'Lanzador recreativo que incluye bolitas de hidrogel. Úsalo únicamente en espacios privados adecuados, con protección ocular y siguiendo las indicaciones del fabricante. No lo uses en la vía pública ni lo apuntes a personas o animales.',
    features: ['Incluye bolitas de hidrogel', 'Para uso recreativo en espacios privados', 'Usar protección ocular y seguir las instrucciones del fabricante'],
    icon: 'gamepad',
    image: '/products/lanzador-hidrogel.webp',
    photoFocusY: 40,
    promoImage: '/products/lanzador-hidrogel.webp',
    warrantyMonths: 6,
    inStock: true,
    featured: true,
    isNew: true,
  },
  {
    slug: 'pocketprint-mini-impresora',
    name: 'PocketPrint — Mini Impresora Térmica',
    category: 'impresoras',
    categoryLabel: 'Impresoras',
    price: 99000,
    shortDescription: 'Imprime fotos, notas y etiquetas desde tu celular, sin tinta.',
    description:
      'PocketPrint es tu mini impresora térmica portátil: imprime tus mejores momentos donde quieras, sin necesidad de tinta ni cartuchos. Se conecta por Bluetooth a tu Android o iPhone en segundos y te deja imprimir fotos, notas de estudio, listas, etiquetas y stickers al instante. Ligera y recargable, es la compañera perfecta para estudiantes que quieren organizar sus apuntes o para guardar recuerdos en papel sin depender de una impresora tradicional.',
    features: [
      'Conexión Bluetooth rápida y estable',
      'Tecnología térmica sin tinta: más económica y ecológica',
      'Compatible con Android e iPhone',
      'Ligera y portátil, cabe en cualquier bolso',
      'Batería recargable de larga duración',
      'Ideal para estudiantes: notas, listas y etiquetas de estudio',
      'Perfecta para imprimir fotos, stickers y recuerdos al instante',
    ],
    specs: [
      { label: 'Conectividad', value: 'Bluetooth' },
      { label: 'Tecnología de impresión', value: 'Térmica, sin tinta' },
      { label: 'Compatibilidad', value: 'Android e iOS' },
      { label: 'Batería', value: 'Recargable vía USB' },
      { label: 'Papel', value: 'Rollo térmico incluido' },
    ],
    includes: ['1 impresora PocketPrint', '1 rollo de papel térmico', '1 cable USB', '1 manual de usuario'],
    icon: 'printer',
    image: '/products/pocketprint-mini-impresora.png',
    thumbnail: '/products/pocketprint-thumb.webp',
    promoImage: '/products/pocketprint-mini-impresora.png',
    warrantyLabel: 'Garantía por defectos de fabricación',
    inStock: true,
    featured: true,
    isNew: true,
  },
];

export const categories: Category[] = [
  { slug: 'audifonos', label: 'Audífonos', icon: 'earbuds' },
  { slug: 'drones', label: 'Drones', icon: 'drone' },
  { slug: 'recreacion', label: 'Recreación', icon: 'gamepad' },
  { slug: 'impresoras', label: 'Impresoras', icon: 'printer' },
];

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured);
}

export function getProductsByCategory(slug: string): Product[] {
  return products.filter((p) => p.category === slug);
}

export function getRelatedProducts(current: Product, limit = 3): Product[] {
  const otherProducts = products.filter((p) => p.slug !== current.slug);
  return [
    ...otherProducts.filter((p) => p.category === current.category),
    ...otherProducts.filter((p) => p.category !== current.category),
  ].slice(0, limit);
}
