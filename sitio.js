// El script del sitio, UNO para los dos idiomas (2026-12-19). Hasta ese día vivía dentro de index.html; se sacó a
// un archivo para que la portada en inglés (/en/) no lleve una copia de la compra, la prueba y el embudo.
// Lo cargan, después de plan.js y con defer, las 22 páginas de los dos idiomas (desde 2026-12-20: hasta ahí las páginas
// en español que no eran la portada no lo cargaban, y volver desde ellas no guardaba el idioma elegido).
//   - precio, plazo de prueba e IDs de cobro: plan.js (PLAN). Acá no se escribe ninguno.
//   - lo que cambia con el idioma: T, y RAIZ para las direcciones (/ o /en/).
//   - lo de arriba de portada() corre en toda página que cargue el archivo; portada(), sólo donde hay tarjeta de precio.
// Test: node tests/run-tests.js --grep SITIO

// El idioma de la página lo dice su <html lang>: "es-AR" en la raíz, "en" bajo /en/.
const IDIOMA = document.documentElement.lang.slice(0, 2) === 'en' ? 'en' : 'es';
const RAIZ = IDIOMA === 'en' ? '/en/' : '/';
// Sin plan.js (no bajó) no hay precio, ni pagos, ni se inventan: queda lo escrito en la página, con su aviso de que la compra no
// está disponible (sinSitio, en la portada). Lo demás de este archivo anda igual y no tira ningún error (2026-12-22).
const plan = typeof PLAN === 'undefined' ? null : PLAN;
const T = IDIOMA === 'en' ? {
  precio: plan && 'USD ' + plan.usd,
  numeros: 'en-US',
  pasoBajar: 'On your computer, open the link and download Payjump (Windows or Mac).',
  platTitulo: 'It installs on your computer',
  mandarLink: 'Send the link to my computer',
  campoEnlace: 'Link to open on your computer',
  envio: {
    compartido: 'Done. Open the link on your computer.', copiado: 'Link copied. Paste it in a chat or an email and open it on your computer.',
    cancelado: 'Nothing was sent. You can also copy the link:', error: "It couldn't be copied. Select the link and copy it:"
  },
  cerrar: 'Close',
  compartir: 'Payjump for your computer (Windows or Mac), 7 days free:',
  pagoFallo: 'The checkout did not open. Try again',
  usdPronto: 'Subscribe (coming soon)'
} : {
  precio: plan && 'ARS ' + String(plan.ars).replace(/\B(?=(\d{3})+$)/g, '.'),   // lo que muestra la tarjeta de precio (el "/ mes" queda en el HTML)
  numeros: 'es-AR',
  pasoBajar: 'En la compu, abrí el link y bajá Payjump (Windows o Mac).',
  platTitulo: 'Se instala en tu compu',
  mandarLink: 'Mandarme el enlace para la compu',
  campoEnlace: 'Enlace para abrir en la compu',
  envio: {
    compartido: 'Listo. Abrí el enlace en la compu.', copiado: 'Enlace copiado. Pegalo en un chat o un mail y abrilo en la compu.',
    cancelado: 'No se envió. También podés copiar el enlace:', error: 'No se pudo copiar. Seleccioná el enlace y copialo:'
  },
  cerrar: 'Cerrar',
  compartir: 'Payjump para la compu (Windows o Mac), 7 días gratis:',
  pagoFallo: 'No se pudo abrir el pago. Probá de nuevo',
  usdPronto: 'Pagar en dólares (próximamente)'
};

// EMBUDO (2026-10-23): cuenta visita -> clic en Suscribirme -> gracias, por
// origen, en el Worker de avisos (marketing/avisos/visitas.js lo muestra).
// Sin cookies ni datos personales: el origen se recuerda 7 dias en este
// navegador solo para atribuir la suscripcion cuando vuelve de Mercado Pago.
const CONTADOR = 'https://payjump-avisos.scheinka.workers.dev/v';
// INTERNO (2026-12-14): abrir una vez payjumppoker.com/?desde=interno deja ESTE navegador afuera del
// conteo (el 68% de las visitas del mes eran "directo", y ahi adentro estaban las del dueño y sus pruebas).
try { if (new URLSearchParams(location.search).get('desde') === 'interno') localStorage.setItem('pj_interno', '1'); } catch (_) {}
// El idioma viaja al Worker en el campo `idioma` sólo desde el inglés: ausente significa español, y así lo que manda
// la portada en español es lo mismo de siempre.
function contar(p, o) { if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; // probar en local no cuenta visitas
  try { if (localStorage.getItem('pj_interno')) return; navigator.sendBeacon(CONTADOR, JSON.stringify(IDIOMA === 'en' ? { p, o, idioma: 'en' } : { p, o })); } catch (_) {} }
const origen = (function () {
  const desde = new URLSearchParams(location.search).get('desde');
  const ref = document.referrer || '';
  // TikTok y YouTube (2026-12-22): su enlace lo dice (/tiktok, /youtube, o ?desde=); si no, la referencia, cuando la manda. El idioma no
  // dice nada del origen: sin una de las dos señales queda como estaba.
  if (desde === 'tiktok' || desde === 'youtube') return desde;
  if (desde === 'instagram' || /instagram\./i.test(ref)) return 'instagram';
  // Prueba gratis (2026-10-31): el link de la app (franja, prueba vencida) y el
  // del mail de aviso. Es el embudo de conversion de la prueba.
  if (desde === 'prueba') return 'app';
  if (desde === 'prueba-mail') return 'mail';
  // Link que el celular se manda a la compu (2026-12-14): mide si el que llega del celu sigue en la PC.
  if (desde === 'celu') return 'celu';
  if (/^https?:\/\/([a-z0-9-]+\.)*tiktok\.com([/:?#]|$)/i.test(ref)) return 'tiktok';
  // Antes que Google: la app de YouTube en Android manda android-app://com.google.android.youtube/, que dice "google.".
  if (/^(https?:\/\/([a-z0-9-]+\.)*(youtube\.com|youtu\.be)|android-app:\/\/com\.google\.android\.youtube)([/:?#]|$)/i.test(ref)) return 'youtube';
  if (/google\./i.test(ref)) return 'google';
  if (ref && ref.indexOf(location.host) < 0) return 'otro';
  return 'directo';
})();
let origenGuardado = origen;
try {
  const prev = JSON.parse(localStorage.getItem('pj_origen') || 'null');
  const vigente = prev && Date.now() - prev.t < 7 * 864e5;
  // Una visita directa no pisa un origen reciente: el que vino de Instagram
  // y vuelve tipeando la direccion sigue contando como Instagram.
  // La vuelta del pago no es una llegada: se atribuye al origen guardado y no lo pisa, venga de donde venga
  // (el mismo criterio de gracias.html en español, que no pasa por acá).
  if (/\/gracias(\.html)?$/.test(location.pathname)) origenGuardado = vigente ? prev.o : 'directo';
  else if (origen !== 'directo' || !vigente) localStorage.setItem('pj_origen', JSON.stringify({ o: origen, t: Date.now() }));
  else origenGuardado = prev.o;
} catch (_) {}
// MAC (2026-11-15): la Store no le sirve; los botones de la prueba van a la página de Mac.
// El iPad tambien dice "Macintosh": se distingue por la pantalla tactil.
const esMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
// CELULAR (2026-12-14): Payjump corre en la compu y la Store en el telefono es un callejon sin
// salida. Todo "Probar" del celu comparte (o copia) el link con ?desde=celu para abrirlo en la PC.
const esCelu = !esMac && (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
// Lo que se ve para cada uno lo decide el CSS con esta clase (.solo-celu, .solo-compu). Si este archivo no corre, decide
// por el tipo de puntero: en un teléfono las dos opciones de la prueba se ven igual (2026-12-22).
document.documentElement.classList.add(esCelu ? 'celu' : 'compu');

// Manda un enlace a la compu desde el celular: lo comparte o, si no se puede, lo copia.
// Devuelve 'compartido', 'copiado', 'cancelado' (cerró el menú de compartir) o 'error' (no hay cómo copiar).
async function enviarEnlace(text, url) {
  if (navigator.share) {
    try { await navigator.share({ title: 'Payjump', text, url }); return 'compartido'; }
    catch (err) { if (err && err.name === 'AbortError') return 'cancelado'; }
  }
  try { await navigator.clipboard.writeText(url); return 'copiado'; } catch (_) { return 'error'; }
}
// El botón que manda el enlace (la portada y las dos gracias). Su href es el enlace mismo: mantenerlo apretado y copiar la
// dirección da el de la compu y no la Store. Debajo, qué pasó (role=status) y, si no se compartió, el enlace entero para
// copiarlo a mano. alSalir corre una sola vez: el enlace que SALIÓ (compartido o copiado), no el toque.
function armarEnvio(b, text, url, alSalir) {
  b.href = url; b.removeAttribute('target');
  b.hidden = false;
  const caja = document.getElementById('enlace');   // está escrito en las tres páginas, con el enlace adentro
  caja.classList.add('armado');
  const estado = caja.querySelector('p'), campo = caja.querySelector('textarea');
  campo.value = url; campo.setAttribute('aria-label', T.campoEnlace);
  campo.addEventListener('focus', () => campo.select());
  let enviando = false, salio = false;
  b.addEventListener('click', async (e) => {
    e.preventDefault();
    if (enviando) return;
    enviando = true;
    const r = await enviarEnlace(text, url);
    enviando = false;
    estado.textContent = T.envio[r];
    caja.classList.toggle('ver', r !== 'compartido');
    // En una pantalla baja la respuesta y el enlace quedaban abajo del borde: se sube lo justo.
    caja.scrollIntoView({ block: 'nearest' });
    if ((r === 'compartido' || r === 'copiado') && !salio) { salio = true; if (alSalir) alSalir(); }
  });
}

// IDIOMA (2026-12-19). El idioma del sitio es el de la dirección; todo esto corre sólo con el inglés abierto.
// La elección manual manda: tocar el selector o llegar con ?lang=en la guarda en localStorage ('payjump.idioma', la
// misma clave que el producto) y desde ahí el navegador va a la versión elegida. La preferencia del navegador NO
// redirige: Google lee las páginas con un navegador en inglés y vería la raíz en español redirigida a /en/. Al que
// busca en inglés lo lleva el hreflang del sitemap.
// Desde 2026-12-20 lo cargan las 22 páginas: el selector de una página que no lo cargaba (las legales) no guardaba la
// elección, y la portada volvía al idioma anterior.
let seVa = false;   // se fue a la versión en el otro idioma: esta página no cuenta la visita ni arma la compra
const GEMELA = IDIOMA === 'en' ? location.pathname.replace(/^\/en(\/|$)/, '/') : '/en' + location.pathname;
// gracias en español atiende a los dos medios; la de inglés es sólo la de Paddle: a quien pagó con Mercado Pago le
// mostraría cómo cancelar en Paddle. Esa página no tiene gemela ni salta a ella.
const sinGemela = IDIOMA === 'es' && /\/gracias(\.html)?$/.test(location.pathname) && new URLSearchParams(location.search).get('medio') !== 'paddle';
// La consulta que viaja a la otra versión. Las gracias dejan escrita la suya, sin los identificadores del pago.
const consulta = () => new URLSearchParams(document.documentElement.dataset && document.documentElement.dataset.consulta !== undefined ? document.documentElement.dataset.consulta : location.search);
function guardarIdioma(i) { try { localStorage.setItem('payjump.idioma', i); } catch (_) {} }
// Sin plan.js, abierto si la página ofrece el otro idioma: el selector lo escribe el armado sólo con el inglés abierto.
if (plan ? plan.inglesAbierto : document.querySelector('a[data-idioma]')) {
  // Volver con Atrás a la página del otro idioma no la hace saltar de nuevo: lo que se ve pasa a ser lo elegido. Sin
  // esto, Atrás rebotaba a la gemela (location.replace) y no había forma de volver.
  const deVuelta = (performance.getEntriesByType && (performance.getEntriesByType('navigation')[0] || {}).type) === 'back_forward';
  addEventListener('pageshow', (e) => { if (e.persisted) guardarIdioma(IDIOMA); });
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('lang') === 'es' || q.get('lang') === 'en') localStorage.setItem('payjump.idioma', q.get('lang'));
    if (deVuelta) localStorage.setItem('payjump.idioma', IDIOMA);
    const elegido = localStorage.getItem('payjump.idioma');
    if ((elegido === 'es' || elegido === 'en') && elegido !== IDIOMA && !sinGemela) {
      // ?desde= viaja: la otra versión cuenta la visita con su origen y, si viene de la app o de un mail, baja al pago.
      const viaja = consulta();
      viaja.delete('lang');
      seVa = true;
      location.replace(GEMELA + (viaja.toString() ? '?' + viaja : '') + location.hash);
      // Allá la referencia es esta misma página: sin la marca, la portada la tomaría por una vuelta interna y no la contaría.
      if (document.getElementById('precio-valor')) sessionStorage.setItem('pj_cambio', '1');
    }
  } catch (_) {}
  // Las páginas en inglés traen su link "Español" escrito; las páginas en español con pie reciben el suyo recién acá.
  const pie = IDIOMA === 'es' && document.querySelector('footer .wrap > div:last-child');
  if (pie) pie.insertAdjacentHTML('beforeend', ` · <a href="${GEMELA}" lang="en" data-idioma="en">English</a>`);
  const arriba = document.getElementById('idioma-gracias');
  if (arriba && !sinGemela) arriba.hidden = false;
}
// Sacar ?desde= de la barra: la llegada ya se atribuyó, y si alguien copia el link y lo comparte, la visita del otro no
// tiene que contar como Instagram. Sólo ese parámetro: _ptxn (Paddle), tipo y medio (gracias) siguen haciendo falta.
if (!seVa && new URLSearchParams(location.search).has('desde')) {
  try {
    const q = new URLSearchParams(location.search); q.delete('desde');
    history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  } catch (_) {}
}

// AL OTRO IDIOMA (auditoría del sitio, 2026-12-20). El destino conserva la consulta funcional y la sección del momento.
// Se arma al pintar (copiar el link, abrirlo en otra pestaña) y otra vez al tocarlo o enfocarlo: un ancla tomada
// después de cargar (#suscribirme) o la sección a la que se bajó con el dedo se perdían. Lleva el lang del destino:
// sin el click nadie guarda la elección y la gemela volvería al idioma recordado (auditoría 40e864d, 04).
// No viajan: desde (la llegada ya se contó acá; allá sería una visita más) ni el lang de esta página.
const NO_VIAJAN = ['desde', 'lang'];
function seccionActual() {
  // Lo que se está leyendo: entre la barra fija y el primer tercio de lo que queda de pantalla. El ancla de la dirección
  // sólo vale si su destino está ahí: después de "Probar gratis" y bajar a las preguntas, EN volvía a #prueba (2026-12-22).
  const barra = document.querySelector('nav');
  const desde = Math.max(0, (barra && barra.getBoundingClientRect().bottom) || 0), linea = desde + (innerHeight - desde) / 3;
  const seLee = (el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top <= linea && r.bottom > desde; };
  const delAncla = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  // Todavía cargando, el navegador no bajó al ancla: vale la de la dirección.
  if (delAncla && document.readyState === 'loading') return location.hash;
  // Las gemelas tienen los mismos id (testSITIOIdiomasLasGemelasTienenLasMismasSecciones).
  const enlazadas = new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
  let actual = null;
  for (const el of document.querySelectorAll('[id]')) {
    if (el.tagName !== 'MAIN' && (el.matches('section, details[open]') || enlazadas.has(el.id)) && seLee(el)) actual = el;
  }
  // Con las dos tarjetas de precio lado a lado, manda la del ancla; si adentro de ella se está leyendo algo más preciso, eso.
  if (delAncla && seLee(delAncla) && !(actual && actual !== delAncla && delAncla.contains(actual))) return location.hash;
  return actual ? '#' + actual.id : '';
}
function aLaGemela(a) {
  const q = consulta();
  for (const k of NO_VIAJAN) q.delete(k);
  q.set('lang', a.dataset.idioma);
  a.href = a.getAttribute('href').split(/[?#]/)[0] + '?' + q + seccionActual();
}
for (const a of document.querySelectorAll('a[data-idioma]')) {
  aLaGemela(a);
  for (const ev of ['pointerdown', 'focus']) a.addEventListener(ev, () => aLaGemela(a));
  a.addEventListener('click', () => { aLaGemela(a); guardarIdioma(a.dataset.idioma); });
}

function portada() {
  const MAIL    = 'support@payjumppoker.com';   // reenvia a Gmail (Porkbun Email Forwarding, 2026-10-21)
  const IG_URL  = 'https://www.instagram.com/payjumppoker/';

  document.getElementById('anio').textContent = new Date().getFullYear();
  if (plan) document.getElementById('precio-valor').firstChild.textContent = T.precio + ' ';
  if (plan) for (const p of document.querySelectorAll('.precio-mes')) p.textContent = T.precio;   // el resumen al principio de #precio

  // Mercado Pago se ofrece sólo en español: la portada en inglés no tiene este botón.
  const pagar = document.getElementById('btn-pagar');
  if (pagar && plan && plan.mpLink) {
    pagar.href = plan.mpLink; pagar.removeAttribute('aria-disabled'); pagar.target = '_blank'; pagar.rel = 'noopener';
  } else if (pagar) {
    pagar.textContent = 'Pago: link pendiente';
    pagar.addEventListener('click', (e) => e.preventDefault());
  }
  for (const id of ['mail-link', 'mail-footer']) {
    const a = document.getElementById(id);
    if (MAIL) { a.href = 'mailto:' + MAIL; if (id === 'mail-link') a.textContent = MAIL; }
    else a.removeAttribute('href');
  }
  const ig = document.getElementById('ig-link');
  if (IG_URL) { ig.href = IG_URL; ig.target = '_blank'; } else ig.style.display = 'none';

  // Volver a la portada desde otra pagina del sitio (demo, estudio, Mac) no es otra llegada:
  // hasta el 14/12 sumaba una visita "directo" por cada vuelta.
  let cambioDeIdioma = false;
  try { cambioDeIdioma = !!sessionStorage.getItem('pj_cambio'); sessionStorage.removeItem('pj_cambio'); } catch (_) {}
  const vueltaInterna = !cambioDeIdioma && origen === 'directo' && (document.referrer || '').indexOf(location.host) >= 0;
  // La visita usa el mismo origen que los clics (2026-12-19): con el del momento, el que volvía tipeando la dirección
  // sumaba la visita a "directo" y el clic a su origen ("celu: 0 visitas, 5 clics").
  if (!vueltaInterna) contar('/', origenGuardado);
  if (pagar) pagar.addEventListener('click', () => contar('/checkout', origenGuardado));
  // Clics por plataforma: '/prueba' es Windows (Store), '/prueba-mac' el instalador, '/compu' el envio desde el celu.
  if (esMac) for (const b of document.querySelectorAll('.btn-prueba')) { b.href = RAIZ + 'mac.html'; b.removeAttribute('target'); document.getElementById('tienda').hidden = true; }
  if (!esCelu) {
    // cid: Partner Center muestra cuántos de los que salen de acá ven la ficha e instalan (2026-12-19).
    // hl: la ficha en el idioma de la página; sin él, Microsoft la abre en el del navegador (2026-12-21).
    for (const a of document.querySelectorAll('a[href^="https://apps.microsoft.com"]')) a.href += '?cid=sitio&hl=' + (IDIOMA === 'en' ? 'en-us' : 'es-es');
    for (const b of document.querySelectorAll('.btn-prueba')) b.addEventListener('click', () => contar(esMac ? '/prueba-mac' : '/prueba', origenGuardado));
    // Un listener por acceso: hasta el 14/12 el de Windows tenia dos y contaba doble.
    for (const b of document.querySelectorAll('.plataformas .plat')) b.addEventListener('click', () => contar(b.classList.contains('plat-win') ? '/prueba' : '/prueba-mac', origenGuardado));
    // Los links de texto (paso 1, precio, preguntas) tambien llevan a bajarla: hasta el 14/12 no se contaban.
    for (const a of document.querySelectorAll('a[href^="https://apps.microsoft.com"]:not(.btn-prueba):not(.plat)')) a.addEventListener('click', () => contar('/prueba', origenGuardado));
    for (const a of document.querySelectorAll('a[href="' + RAIZ + 'mac.html"]:not(.btn-prueba):not(.plat)')) a.addEventListener('click', () => contar('/prueba-mac', origenGuardado));
  } else {
    // El link aterriza en la seccion de la prueba, no arriba de todo: en la compu no hay que decidir de nuevo.
    const LINK_PC = 'https://payjumppoker.com' + RAIZ + '?lang=' + IDIOMA + '&desde=celu#prueba';
    armarEnvio(document.getElementById('mandarLink'), T.compartir, LINK_PC, () => contar('/compu', origenGuardado));
    document.getElementById('paso-bajar').innerHTML = T.pasoBajar;
    document.getElementById('paso-celu').remove(); // en el celular está el botón "Empezar en este celular"
    // Los links de texto a la Store (paso 1, precio, preguntas) la abrían en el teléfono: llevan a la sección con las dos opciones.
    for (const a of document.querySelectorAll('a[href^="https://apps.microsoft.com"]:not(.btn-prueba):not(.plat)')) { a.href = '#prueba'; a.removeAttribute('target'); }
    // Los accesos Windows/Mac del hero también: hasta el 19/12 abrían el menú de compartir sin avisar.
    document.getElementById('plat-titulo').textContent = T.platTitulo;
    for (const a of document.querySelectorAll('.plataformas .plat')) { a.href = '#prueba'; a.removeAttribute('target'); }
    // "Empezar en este celular" y los que prometen lo mismo van derecho a la entrada, no a otro botón igual. Se cuenta ese
    // toque, uno por enlace; llegar a #prueba no cuenta. En la compu "Celular" lleva a #prueba, que explica cómo se suma.
    const entrada = document.getElementById('celuApp').href;
    for (const a of document.querySelectorAll('.celu-entrar')) { a.href = entrada; a.addEventListener('click', () => contar('/celu-app', origenGuardado)); }
  }
  // Un enlace compartido a "Empezar en este celular", abierto en la compu: ese botón no está, la prueba sí.
  if (!esCelu && location.hash === '#celuApp') location.replace('#prueba');
  // Los links de la app y de los mails de la prueba son para pagar: en el celular, #precio muestra antes "7 días gratis".
  if ((origen === 'app' || origen === 'mail') && location.hash === '#precio') location.replace('#suscribirme');

  // PAGO EN DOLARES (Paddle, 2026-10-25). Paddle.js se carga SOLO al tocar el
  // boton o cuando se llega con un link de pago de Paddle (?_ptxn=..., que es
  // el "default payment link" del panel apuntando a esta pagina): la politica
  // de privacidad dice que el sitio no carga terceros en una visita comun.
  // El token y el precio (mensual, impuestos incluidos) estan en plan.js.
  // El pago se abre en el idioma de la página y vuelve a la página de gracias de ese idioma. Van también como ajustes
  // por defecto de Initialize: el checkout que abre Paddle solo con un link ?_ptxn= los toma de ahí.
  const AJUSTES_PADDLE = { displayMode: 'overlay', locale: IDIOMA, successUrl: location.origin + RAIZ + 'gracias.html?tipo=suscripcion&medio=paddle' };
  // Un fallo (el script que no baja, Initialize que tira) no queda guardado: hasta el 2026-12-20 la promesa rechazada
  // se reusaba y el botón no volvía a abrir el pago sin recargar. Initialize va una sola vez por página (lo dice
  // Paddle): si el script ya está, se reintenta sólo lo que falló.
  let paddleListo = null;
  function cargarPaddle() {
    if (!paddleListo) {
      paddleListo = new Promise((ok, mal) => {
        const iniciar = () => {
          try {
            if (!window.Paddle) throw new Error('paddle.js sin Paddle');
            if (!Paddle.Initialized) Paddle.Initialize({ token: plan.paddleToken, checkout: { settings: AJUSTES_PADDLE } });
            ok();
          } catch (e) { mal(e); }
        };
        if (window.Paddle) return iniciar();
        const s = document.createElement('script');
        s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
        const tope = setTimeout(() => { s.remove(); mal(new Error('paddle.js no respondió')); }, 20000);
        s.onload = () => { clearTimeout(tope); iniciar(); };
        s.onerror = () => { clearTimeout(tope); s.remove(); mal(new Error('paddle.js')); };
        document.head.appendChild(s);
      });
      paddleListo.catch(() => { paddleListo = null; });
    }
    return paddleListo;
  }
  const pagarUsd = document.getElementById('btn-pagar-usd');
  if (plan && plan.paddleToken) {
    pagarUsd.removeAttribute('aria-disabled');
    const textoUsd = pagarUsd.textContent;
    let abriendo = false;   // doble clic, o un clic mientras baja el script: un solo checkout
    pagarUsd.addEventListener('click', async (e) => {
      e.preventDefault();
      if (abriendo) return;
      abriendo = true;
      pagarUsd.setAttribute('aria-busy', 'true');
      pagarUsd.textContent = textoUsd;
      try {
        await cargarPaddle();
        // El idioma viaja también en la transacción (custom_data.idioma): el Worker de avisos lo lee del aviso firmado y
        // manda la bienvenida en ese idioma. También en español (2026-12-20): sin él, quien había probado en inglés y
        // pagaba en castellano recibía la bienvenida en inglés.
        Paddle.Checkout.open(Object.assign({ items: [{ priceId: plan.paddlePrice, quantity: 1 }], settings: AJUSTES_PADDLE },
          { customData: { idioma: IDIOMA } }));
        // Cuenta el checkout que ABRIO (antes contaba el clic aunque Paddle no cargara) y aparte del de Mercado Pago.
        contar('/checkout-usd', origenGuardado);
        // El segundo clic de un doble clic llega antes de que el overlay tape el botón: abría otro checkout y contaba dos.
        setTimeout(() => { abriendo = false; }, 1500);
      } catch (_) {
        pagarUsd.textContent = T.pagoFallo;
        abriendo = false;
      } finally {
        pagarUsd.removeAttribute('aria-busy');
      }
    });
    if (new URLSearchParams(location.search).has('_ptxn')) cargarPaddle().catch(() => {});
  } else {
    pagarUsd.textContent = T.usdPronto;
    pagarUsd.addEventListener('click', (e) => e.preventDefault());
  }

  // El menú se cierra al elegir y al volver atrás (Escape, tocar afuera y el foco los resuelve popover).
  const menu = document.getElementById('menu');
  if (menu && menu.hidePopover) {
    const cerrarMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) cerrarMenu(); });
    for (const ev of ['popstate', 'hashchange', 'pageshow']) addEventListener(ev, cerrarMenu);
    // Safari no enfoca un botón al tocarlo, así que no tiene a dónde devolver el foco: al cerrarse, va al botón del menú.
    menu.addEventListener('toggle', (e) => { if (e.newState === 'closed' && document.activeElement === document.body) document.getElementById('btn-menu').focus({ preventScroll: true }); });
  }

  // V2 (2026-11-27): revelado al scrollear y contador de las cifras. La barra inferior del celular se sacó el 2026-12-22:
  // tapaba la demo, el enlace al plan y las preguntas; "Probar gratis" ya está fijo arriba.
  (function () {
    const hayIO = 'IntersectionObserver' in window;
    const items = document.querySelectorAll('.reveal');
    if (!document.documentElement.classList.contains('anim') || !hayIO) { items.forEach(el => el.classList.add('in')); document.querySelectorAll('.chart').forEach(c => c.classList.add('in-view')); }
    else {
      const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
      items.forEach(el => io.observe(el));
      const fmt = new Intl.NumberFormat(T.numeros);
      const cio = new IntersectionObserver((es) => {
        for (const e of es) if (e.isIntersecting) {
          cio.unobserve(e.target);
          const b = e.target, n = +b.dataset.n, pre = b.dataset.pre || '', t0 = performance.now();
          const paso = (t) => { const k = Math.min(1, (t - t0) / 1100); b.textContent = pre + fmt.format(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(paso); };
          requestAnimationFrame(paso);
        }
      }, { threshold: 0.6 });
      document.querySelectorAll('[data-n]').forEach(b => cio.observe(b));
      // el chart de push/fold se pinta celda por celda al aparecer
      const chio = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in-view'); chio.unobserve(e.target); } }, { threshold: 0.4 });
      document.querySelectorAll('.chart').forEach(c => chio.observe(c));
      // spotlight de las tarjetas: sigue al mouse (sólo con puntero fino)
      if (matchMedia('(pointer: fine)').matches) document.querySelectorAll('.card').forEach(c => c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px');
      }));
    }
  })();
}
if (!seVa && document.getElementById('precio-valor')) portada();

// Hasta acá llegó y plan.js estaba. Las gracias preguntan por esto antes de contar la vuelta o de armar el botón que manda el
// enlace: si falta un archivo, se quedan con el enlace para copiar a mano.
window.sitioListo = !!plan;

// AMPLIAR UNA CAPTURA (2026-12-22): en un teléfono, una captura de 1.280 px quedaba en 350. El enlace apunta a la imagen
// entera (sin script, o en otra pestaña, la abre); acá se muestra en un <dialog>, a un tamaño que se lee y se recorre con el
// dedo. Estilos: ampliar.css.
(function () {
  const enlaces = document.querySelectorAll('a.ampliar');
  if (!enlaces.length || !window.HTMLDialogElement) return;
  let zoom = null;
  function abrir(a) {
    if (!zoom) {
      zoom = document.createElement('dialog');
      zoom.className = 'zoom';
      zoom.setAttribute('aria-labelledby', 'zoom-titulo');
      zoom.innerHTML = '<div class="zoom-cabeza"><p id="zoom-titulo"></p><button type="button" aria-label="' + T.cerrar + '">&times;</button></div><div class="zoom-marco" tabindex="0" role="group" aria-labelledby="zoom-titulo"><img></div>';
      zoom.querySelector('button').addEventListener('click', () => zoom.close());
      zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
      document.body.appendChild(zoom);
    }
    const img = zoom.querySelector('img'), alt = a.querySelector('img').alt;
    img.src = a.href; img.alt = alt;
    zoom.querySelector('p').textContent = alt;
    zoom.showModal();
    zoom.querySelector('.zoom-marco').scrollTo(0, 0);
  }
  for (const a of enlaces) a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;   // en otra pestaña, como cualquier enlace
    e.preventDefault(); abrir(a);
  });
})();
