// Valores aprobados para el canal en línea. Los precios de transferencia
// siguen en el catálogo. Nunca calcular o añadir un cargo al abrir Bold.
export const onlinePrices=Object.freeze({
 'audifonos-enc-hifi':90000,
 'pocketprint-mini-impresora':105000,
});
export function onlinePrice(sku){
 return Object.hasOwn(onlinePrices,sku)?onlinePrices[sku]:null;
}
