// LA FUENTE del plan y de los pagos del sitio (2026-12-19). Lo leen las dos portadas (/ y /en/) por sitio.js, y
// scripts/publicar_sitio.js al armar lo que se publica. Lo que queda escrito a mano en el HTML porque lo lee Google
// sin correr nada (el JSON-LD, la tarjeta de precio, los términos) lo ata a estos valores
// testSITIOIdiomasElPrecioSaleDeUnaSolaFuente: al cambiar un precio acá, ese test dice qué páginas faltan.
// Test: node tests/run-tests.js --grep SITIOIdiomas
// Lo que hay que completar antes de publicar: ver marketing/LANZAMIENTO.md.
const PLAN = {
  // INTERRUPTOR DEL INGLÉS. Abierto desde 2026-12-20. false = cerrado: las páginas de /en/ existen pero salen con noindex, no figuran en el
  // sitemap y la portada en español no las enlaza. En true, publicar las abre (marketing/hosting/MUDANZA.md).
  inglesAbierto: true,
  diasPrueba: 7,   // sin tarjeta
  ars: 15000,      // por mes, Mercado Pago: sólo Argentina y sólo en la versión en español
  usd: 13,         // por mes, Paddle, impuestos incluidos
  // Plan de suscripcion mensual de Mercado Pago (marketing/mercadopago/crear_suscripcion.js, 2026-10-22, ARS 15.000/mes).
  // El Checkout Pro de pago unico (pref_id=1991644-ff430bc5-..., ARS 30.000) sigue vivo pero ya no se linkea.
  mpLink: 'https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=cd6766d2fa434a99a35138603d61da52',
  // Paddle (2026-10-25): el client-side token "live_..." del panel (no es secreto) y el precio mensual en dólares.
  // Token vacío = el botón dice "próximamente" y no hace nada.
  paddleToken: 'live_662d1f04dc132d9a0560bb8b3b0',
  paddlePrice: 'pri_01m5sqp7xsnethymt7wqwx7jdn',
  paddlePortal: 'https://customer-portal.paddle.com/cpl_01m5spvmmqabz5abhd4yga18ht'
};
if (typeof module !== 'undefined') module.exports = PLAN;
