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
const T = IDIOMA === 'en' ? {
  precio: 'USD ' + PLAN.usd,
  numeros: 'en-US',
  pasoBajar: 'On your computer, open the link and download Payjump (Windows or Mac).',
  platTitulo: 'It installs on your computer',
  mandarLink: 'Send the link to my computer',
  compartir: 'Payjump for your computer (Windows or Mac), 7 days free:',
  copiado: 'Link copied',
  abrirEnCompu: 'Open payjumppoker.com/en on your computer',
  pagoFallo: 'The checkout did not open. Try again',
  usdPronto: 'Subscribe (coming soon)'
} : {
  precio: 'ARS ' + String(PLAN.ars).replace(/\B(?=(\d{3})+$)/g, '.'),   // lo que muestra la tarjeta de precio (el "/ mes" queda en el HTML)
  numeros: 'es-AR',
  pasoBajar: 'En la compu, abrí el link y bajá Payjump (Windows o Mac).',
  platTitulo: 'Se instala en tu compu',
  mandarLink: 'Mandarme el link a la compu',
  compartir: 'Payjump para la compu (Windows o Mac), 7 días gratis:',
  copiado: 'Link copiado',
  abrirEnCompu: 'Abrí payjumppoker.com en tu compu',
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
  if (desde === 'instagram' || /instagram\./i.test(ref)) return 'instagram';
  // Prueba gratis (2026-10-31): el link de la app (franja, prueba vencida) y el
  // del mail de aviso. Es el embudo de conversion de la prueba.
  if (desde === 'prueba') return 'app';
  if (desde === 'prueba-mail') return 'mail';
  // Link que el celular se manda a la compu (2026-12-14): mide si el que llega del celu sigue en la PC.
  if (desde === 'celu') return 'celu';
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
// Manda un link a la compu desde el celular: lo comparte o, si no se puede, lo copia. Devuelve true si el link SALIO
// (compartido o copiado); el que cancela, no.
async function mandarLink(b, text, url) {
  if (navigator.share) {
    try { await navigator.share({ title: 'Payjump', text, url }); return true; }
    catch (err) { if (err && err.name === 'AbortError') return false; }
  }
  try { await navigator.clipboard.writeText(url); b.textContent = T.copiado; return true; }
  catch (_) { b.textContent = T.abrirEnCompu; return false; }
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
function guardarIdioma(i) { try { localStorage.setItem('payjump.idioma', i); } catch (_) {} }
if (PLAN.inglesAbierto) {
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
      q.delete('lang');
      seVa = true;
      location.replace(GEMELA + (q.toString() ? '?' + q : '') + location.hash);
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
  if (location.hash.length > 1) return location.hash;
  // Sin ancla: la última sección que la página enlaza (o un <section>, o una sala abierta) con el borde de arriba en
  // el primer tercio de la pantalla. Las gemelas tienen los mismos id (testSITIOIdiomasLasGemelasTienenLasMismasSecciones).
  const enlazadas = new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
  let actual = '';
  for (const el of document.querySelectorAll('[id]')) {
    if (el.tagName === 'MAIN' || !(el.matches('section, details[open]') || enlazadas.has(el.id))) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top <= innerHeight / 3 && r.bottom > 0) actual = '#' + el.id;
  }
  return actual;
}
function aLaGemela(a) {
  const q = new URLSearchParams(location.search);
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
  document.getElementById('precio-valor').firstChild.textContent = T.precio + ' ';

  // Mercado Pago se ofrece sólo en español: la portada en inglés no tiene este botón.
  const pagar = document.getElementById('btn-pagar');
  if (pagar && PLAN.mpLink) {
    pagar.href = PLAN.mpLink; pagar.removeAttribute('aria-disabled'); pagar.target = '_blank'; pagar.rel = 'noopener';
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
  if (esMac) for (const b of document.querySelectorAll('.btn-prueba')) { b.href = RAIZ + 'mac.html'; b.removeAttribute('target'); }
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
    // Los links de texto a la Store (paso 1, precio, preguntas) seguian abriendola en el telefono: el paso 1
    // dice que se instala en la compu, y el resto lleva a la seccion donde esta el boton que manda el link.
    document.getElementById('paso-bajar').innerHTML = T.pasoBajar;
    // Los dos botones van antes que los pasos: quedaban una pantalla abajo del salto a #prueba (2026-12-19).
    document.querySelector('#prueba h2').after(document.getElementById('prueba-opciones'));
    document.getElementById('paso-celu').remove(); // en el celular está el botón "Empezar en este celular"
    for (const a of document.querySelectorAll('a[href^="https://apps.microsoft.com"]:not(.btn-prueba):not(.plat)')) { a.href = '#prueba'; a.removeAttribute('target'); }
    // Los accesos Windows/Mac del hero llevan a la tarjeta con los dos botones: la Store y el instalador no sirven
    // en el telefono, y hasta el 19/12 abrian el menu de compartir sin avisar.
    document.getElementById('plat-titulo').textContent = T.platTitulo;
    for (const a of document.querySelectorAll('.plataformas .plat')) { a.href = '#prueba'; a.removeAttribute('target'); }
    // Los "Probar gratis" que llevan a #prueba quedan como estan (decision del usuario, 14/12): el que llega
    // ve primero los 7 dias sin tarjeta, y ahi el boton dice "Mandarme el link a la compu".
    for (const b of document.querySelectorAll('.btn-prueba')) {
      b.textContent = T.mandarLink;
      b.removeAttribute('target');
      b.addEventListener('click', async (e) => {
        e.preventDefault();
        // '/compu' cuenta el link que SALIO (compartido o copiado), no el toque: el que cancela no cuenta.
        if (await mandarLink(b, T.compartir, LINK_PC)) contar('/compu', origenGuardado);
      });
    }
    for (const p of document.querySelectorAll('.solo-celu')) p.hidden = false;
    // Empezar en el celular (mobile, etapa 4, 2026-12-18): se cuenta el toque para decidir si pasa a ser el botón principal.
    document.getElementById('celuApp').addEventListener('click', () => contar('/celu-app', origenGuardado));
  }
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
            if (!Paddle.Initialized) Paddle.Initialize({ token: PLAN.paddleToken, checkout: { settings: AJUSTES_PADDLE } });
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
  if (PLAN.paddleToken) {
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
        Paddle.Checkout.open(Object.assign({ items: [{ priceId: PLAN.paddlePrice, quantity: 1 }], settings: AJUSTES_PADDLE },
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

  // V2 (2026-11-27): revelado al scrollear, contador de las cifras y CTA fijo del celular.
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
    // La barra aparece pasado el hero y se esconde donde ya hay un CTA dorado a la vista.
    const barra = document.getElementById('barra-cta');
    if (barra && hayIO) {
      // La tarjeta de pago también (2026-12-20): la barra tapaba "Pagar en dólares" y el link de reembolsos.
      const tapan = [document.querySelector('.hero'), document.getElementById('prueba'), document.getElementById('suscribirme'), document.querySelector('.cierre')];
      const visibles = new Set();
      const bo = new IntersectionObserver((es) => {
        for (const e of es) e.isIntersecting ? visibles.add(e.target) : visibles.delete(e.target);
        barra.classList.toggle('ver', visibles.size === 0);
      });
      tapan.forEach(el => el && bo.observe(el));
      // Lo enfocado con Tab no queda abajo de la barra: se sube lo justo para que se vea entero. El scroll-padding del
      // CSS cubre las anclas; esto, el foco, que no todos los navegadores acomodan con él.
      document.addEventListener('focusin', (e) => {
        if (!barra.classList.contains('ver') || barra.contains(e.target)) return;
        const r = e.target.getBoundingClientRect(), tope = barra.getBoundingClientRect().top - 8;
        if (r.height && r.bottom > tope) scrollBy(0, r.bottom - tope);
      });
    }
  })();
}
if (!seVa && document.getElementById('precio-valor')) portada();
