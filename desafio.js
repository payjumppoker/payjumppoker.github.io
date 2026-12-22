// EL DESAFÍO MTT DEL DÍA de la portada (2026-12-22). Uno para los dos idiomas (/ y /en/), con defer.
//   - Una mano por fecha civil LOCAL del visitante: cambia a las 00:00 locales y el ciclo de 15 se repite en el
//     orden del catálogo. La referencia es fija (startDate); no se reinicia al publicar.
//   - El mismo objeto de mano dibuja las cartas de la portada, su texto alternativo, el rótulo, la pregunta, las
//     opciones y la corrección.
//   - No depende de la app, del backend, de una cuenta ni de sitio.js / plan.js: sin azar, sin cookies y sin guardar
//     ni mandar la respuesta. Es opcional: si este archivo no baja o el navegador no tiene <dialog>, la portada queda
//     con sus cartas fijas y sin la invitación (la clase `dd` de <html> se retira); la prueba y la compra siguen.
//   - Las 15 respuestas son acciones puras de data/ranges.json. Acá va sólo la respuesta de cada mano, no los rangos.
//     Al tocar una mano o un chart, el test dice cuál dejó de coincidir.
// Va todo dentro de una función: sitio.js declara sus `const` sueltas y dos archivos con el mismo nombre se pisan.
// Test: node tests/run-tests.js --grep SITIODesafio
(function (raiz) {
  'use strict';

  const CATALOGO = {
    startDate: '2026-12-22',
    context: {
      es: 'Mesa de ocho, con ante, sin bounty y lejos de los premios. Todos tienen el mismo stack efectivo en ciegas grandes.',
      en: 'Eight-handed table with antes, no bounties and far from the money. Everyone has the same effective stack in big blinds.'
    },
    // En apertura corta (push), Raise es all in; contra un all in sólo se paga o se foldea; contra una apertura, Raise es resubir.
    modes: {
      open: { actions: ['Fold', 'Raise'], es: ['Foldear', 'Abrir'], en: ['Fold', 'Open raise'] },
      facingOpen: { actions: ['Fold', 'Call', 'Raise'], es: ['Foldear', 'Pagar', 'Resubir'], en: ['Fold', 'Call', '3-bet'] },
      push: { actions: ['Fold', 'Raise'], es: ['Foldear', 'Ir all-in'], en: ['Fold', 'Shove'] },
      facingPush: { actions: ['Fold', 'Call'], es: ['Foldear', 'Pagar'], en: ['Fold', 'Call'] }
    },
    spots: [
      { id: 'btn-98s', cards: ['9s', '8s'], hand: '98s', position: 'BTN', bb: 30, mode: 'open', chart: ['RFI', 'BTN'], answer: 'Raise',
        es: { spot: 'Estás en el botón con 30 BB. Todos foldearon hasta vos.',
          why: 'Solo quedan las dos ciegas. Si alguna paga, vas a jugar con posición y tus cartas conectadas del mismo palo pueden formar escalera o color.' },
        en: { spot: 'You have 30 BB on the button. Everyone folds to you.',
          why: 'Only the blinds are left. If either calls, you have position and your suited connectors can make straights and flushes.' } },
      { id: 'ep-kto', cards: ['Kh', 'Tc'], hand: 'KTo', position: 'EP', bb: 50, mode: 'open', chart: ['RFI', 'EP'], answer: 'Fold',
        es: { spot: 'Tenés 50 BB y sos el primero en hablar en una mesa de ocho.',
          why: 'Quedan siete jugadores por hablar. Si ligás un rey, manos como KJ o KQ pueden ganarte un pozo grande con la misma pareja y mejor acompañante.' },
        en: { spot: 'You have 50 BB and are first to act at an eight-handed table.',
          why: 'Seven players are still to act. If you hit a king, hands like KJ and KQ can win a big pot with the same pair and a better kicker.' } },
      { id: 'bb-btn-j9s', cards: ['Jd', '9d'], hand: 'J9s', position: 'BB', bb: 30, mode: 'facingOpen', chart: ['BB_Defends', 'vs_BTN'], answer: 'Call',
        es: { spot: 'Estás en la ciega grande con 30 BB. El botón abre a 2 BB y la ciega chica foldea.',
          why: 'Ya pusiste 1 BB y solo te falta otra para ver el flop. Cerrás la acción con una mano que puede conectar proyectos de escalera y color.' },
        en: { spot: 'You have 30 BB in the big blind. The button opens to 2 BB and the small blind folds.',
          why: 'You already posted 1 BB, so seeing the flop costs just 1 BB more. You close the action with a hand that can flop straight and flush draws.' } },
      { id: 'co-55', cards: ['5c', '5h'], hand: '55', position: 'CO', bb: 10, mode: 'push', chart: ['PushFold', 'CO'], answer: 'Raise',
        es: { spot: 'Todos foldean hasta vos en el cutoff, justo antes del botón. Te quedan 10 BB. Jugás all-in o fold.',
          why: 'Podés llevarte las ciegas y los antes sin ver el flop. Si te pagan con dos cartas más altas sin pareja, tus cincos todavía tienen buenas chances.' },
        en: { spot: 'It folds to you in the cutoff, one seat before the button. You have 10 BB and are playing shove or fold.',
          why: 'You can win the blinds and antes immediately. Even when called by two unpaired overcards, your fives still have a good chance.' } },
      { id: 'co-hj-aqo', cards: ['As', 'Qh'], hand: 'AQo', position: 'CO', bb: 30, mode: 'facingOpen', chart: ['3Bet', 'CO_vs_HJ'], answer: 'Raise',
        es: { spot: 'El hijack abre a 2 BB. Sos el siguiente en hablar, en el cutoff, con 30 BB.',
          why: 'AQ domina a varios ases y damas que abre el hijack. Al resubir por valor también les hacés más caro entrar al botón y a las ciegas.' },
        en: { spot: 'The hijack opens to 2 BB. You are next to act in the cutoff with 30 BB.',
          why: 'AQ dominates several weaker aces and queens in the hijack’s opening range. A value 3-bet also makes it more expensive for the button and blinds to come along.' } },
      { id: 'bb-ep-t9s', cards: ['Th', '9h'], hand: 'T9s', position: 'BB', bb: 10, mode: 'facingPush', chart: ['PushFold', 'BB_vs_EP'], answer: 'Fold',
        es: { spot: 'El primero en hablar va all-in por 10 BB. Todos foldean hasta vos en la ciega grande. Empezaste con 10 BB.',
          why: 'Un all-in desde primera posición suele representar un rango fuerte. Con diez y nueve del mismo palo, tus chances de ganar quedan por debajo de lo que necesitás para pagar.' },
        en: { spot: 'The first player to act shoves for 10 BB. It folds to you in the big blind. You started with 10 BB.',
          why: 'A shove from first position usually represents a strong range. Ten-nine suited falls short of the equity you need to call.' } },
      { id: 'hj-a5s', cards: ['Ac', '5c'], hand: 'A5s', position: 'HJ', bb: 40, mode: 'open', chart: ['RFI', 'HJ'], answer: 'Raise',
        es: { spot: 'Tenés 40 BB en el hijack, dos asientos antes del botón. Nadie entró al pozo.',
          why: 'Tu as reduce las combinaciones de ases fuertes que pueden tener los rivales. Además, podés formar el color más alto o una escalera del as al cinco.' },
        en: { spot: 'You have 40 BB in the hijack, two seats before the button. Everyone folds to you.',
          why: 'Holding an ace reduces the number of strong ace combinations your opponents can have. You can also make the nut flush or an ace-to-five straight.' } },
      { id: 'btn-ep-qjo', cards: ['Qd', 'Js'], hand: 'QJo', position: 'BTN', bb: 50, mode: 'facingOpen', chart: ['3Bet', 'BTN_vs_EP'], answer: 'Fold',
        es: { spot: 'El primero en hablar abre a 2 BB. Todos foldean hasta vos en el botón con 50 BB.',
          why: 'Aunque tenés posición, muchas manos de la apertura inicial te dominan. Si ligás una dama o una jota, podés quedar por detrás de AQ, KQ o AJ.' },
        en: { spot: 'The first player to act opens to 2 BB. It folds to you on the button with 50 BB.',
          why: 'Even with position, you are dominated by several early opens. Hitting a queen or a jack can still leave you behind AQ, KQ or AJ.' } },
      { id: 'bb-btn-a8o', cards: ['Ah', '8d'], hand: 'A8o', position: 'BB', bb: 10, mode: 'facingPush', chart: ['PushFold', 'BB_vs_BTN'], answer: 'Call',
        es: { spot: 'El botón va all-in por 10 BB y la ciega chica foldea. Estás en la ciega grande y empezaste con 10 BB.',
          why: 'El botón puede empujar muchas manos porque solo enfrenta a las ciegas. A8 va por delante de sus ases más chicos y de muchas manos sin as.' },
        en: { spot: 'The button shoves for 10 BB and the small blind folds. You started with 10 BB in the big blind.',
          why: 'The button can shove wide with only the blinds left. A8 is ahead of weaker aces and many hands without an ace.' } },
      { id: 'co-k9o', cards: ['Kc', '9s'], hand: 'K9o', position: 'CO', bb: 25, mode: 'open', chart: ['RFI', 'CO'], answer: 'Raise',
        es: { spot: 'Tenés 25 BB en el cutoff. Todos foldean y quedan el botón y las dos ciegas por hablar.',
          why: 'Con solo tres rivales detrás, podés abrir más manos que desde posiciones tempranas. Tu rey también reduce las combinaciones de AK y KK que te podrían resubir.' },
        en: { spot: 'You have 25 BB in the cutoff. Everyone folds and only the button and the blinds are left.',
          why: 'With just three players behind, you can open wider than in early position. Your king also reduces the combinations of AK and KK that could 3-bet you.' } },
      { id: 'btn-co-76s', cards: ['7s', '6s'], hand: '76s', position: 'BTN', bb: 30, mode: 'facingOpen', chart: ['3Bet', 'BTN_vs_CO'], answer: 'Call',
        es: { spot: 'El cutoff abre a 2 BB. Estás en el botón con 30 BB y las ciegas todavía no hablaron.',
          why: 'Si ves el flop, vas a actuar último. Esa ventaja te ayuda a jugar los proyectos de escalera y color de tus cartas conectadas sin agrandar el pozo de entrada.' },
        en: { spot: 'The cutoff opens to 2 BB. You are on the button with 30 BB and the blinds are still to act.',
          why: 'If you see a flop, you act last. That advantage helps you play straight and flush draws without inflating the pot preflop.' } },
      { id: 'ep-qto', cards: ['Qh', 'Td'], hand: 'QTo', position: 'EP', bb: 8, mode: 'push', chart: ['PushFold', 'EP'], answer: 'Fold',
        es: { spot: 'Sos el primero en hablar en una mesa de ocho. Tenés 8 BB y jugás all-in o fold.',
          why: 'Tu all-in tendría que pasar por siete jugadores. Cuando te paguen, es frecuente que enfrentes una pareja o una dama con mejor acompañante.' },
        en: { spot: 'You are first to act at an eight-handed table. You have 8 BB and are playing shove or fold.',
          why: 'Your shove has to get through seven players. When called, you will often face a pair or a queen with a better kicker.' } },
      { id: 'bb-co-kts', cards: ['Kd', 'Td'], hand: 'KTs', position: 'BB', bb: 25, mode: 'facingOpen', chart: ['BB_Defends', 'vs_CO'], answer: 'Call',
        es: { spot: 'El cutoff abre a 2 BB. El botón y la ciega chica foldean. Tenés 25 BB en la ciega grande.',
          why: 'Por 1 BB más cerrás la acción. Con dos cartas altas del mismo palo podés ligar buenas parejas y proyectos de color sin tener que resubir.' },
        en: { spot: 'The cutoff opens to 2 BB. The button and small blind fold. You have 25 BB in the big blind.',
          why: 'You close the action for 1 BB more. Two high suited cards can make strong pairs and flush draws without a 3-bet.' } },
      { id: 'ep-a9o', cards: ['Ad', '9c'], hand: 'A9o', position: 'EP', bb: 30, mode: 'open', chart: ['RFI', 'EP'], answer: 'Fold',
        es: { spot: 'Tenés 30 BB y sos el primero en hablar en una mesa de ocho.',
          why: 'Con tantos jugadores detrás, un as con nueve de distinto palo queda expuesto a ases mejores. Incluso cuando ligues el as, te puede costar saber si vas ganando.' },
        en: { spot: 'You have 30 BB and are first to act at an eight-handed table.',
          why: 'With so many players behind, ace-nine offsuit is vulnerable to better aces. Even when you pair your ace it can be hard to tell whether you are ahead.' } },
      { id: 'btn-ep-88', cards: ['8h', '8c'], hand: '88', position: 'BTN', bb: 50, mode: 'facingOpen', chart: ['3Bet', 'BTN_vs_EP'], answer: 'Call',
        es: { spot: 'El primero en hablar abre a 2 BB y todos foldean hasta vos en el botón. Tenés 50 BB.',
          why: 'Con posición y 50 BB podés jugar muchos flops con tu pareja. Pagar mantiene en el pozo manos peores que podrían foldear si resubís.' },
        en: { spot: 'The first player to act opens to 2 BB and it folds to you on the button. You have 50 BB.',
          why: 'With position and 50 BB, you can play many flops with your pair. Calling keeps weaker hands in the pot that might fold to a 3-bet.' } }
    ]
  };

  // Lo que la página dice alrededor de la mano. Los verbos van en la forma en que entran en la frase del resultado.
  const TEXTOS = {
    es: {
      rotulo: 'Desafío del día', pregunta: (mano) => '¿Qué hacés con ' + mano + '?', cerrar: 'Cerrar', jugada: 'Tu jugada',
      eleccion: 'Tu elección', recomienda: 'Payjump recomienda', manana: 'Mañana, otra mano', fichas: 'con fichas de torneo',
      bien: (rec) => '¡Bien! El rango recomienda ' + rec + '.',
      mal: (el, rec) => 'Elegiste ' + el + '. Acá el rango recomienda ' + rec + '.',
      elegir: (rotulo) => rotulo.toLowerCase(), recomendar: (rotulo) => rotulo.toLowerCase(),
      rangos: { A: 'as', K: 'rey', Q: 'dama', J: 'jota', T: 'diez', 9: 'nueve', 8: 'ocho', 7: 'siete', 6: 'seis', 5: 'cinco', 4: 'cuatro', 3: 'tres', 2: 'dos' },
      palos: { s: 'picas', h: 'corazones', d: 'diamantes', c: 'tréboles' }, de: ' de ', y: ' y '
    },
    en: {
      rotulo: 'Daily challenge', pregunta: (mano) => 'What do you do with ' + mano + '?', cerrar: 'Close', jugada: 'Your play',
      eleccion: 'Your choice', recomienda: 'Payjump recommends', manana: 'New hand tomorrow', fichas: 'with tournament chips',
      bien: (rec) => 'Nice! The range recommends ' + rec + '.',
      mal: (el, rec) => 'You chose to ' + el + '. Here the range recommends ' + rec + '.',
      elegir: (rotulo) => ({ 'Fold': 'fold', 'Call': 'call', 'Open raise': 'open', '3-bet': '3-bet', 'Shove': 'shove' })[rotulo],
      recomendar: (rotulo) => ({ 'Fold': 'folding', 'Call': 'calling', 'Open raise': 'opening', '3-bet': '3-betting', 'Shove': 'shoving' })[rotulo],
      rangos: { A: 'ace', K: 'king', Q: 'queen', J: 'jack', T: 'ten', 9: 'nine', 8: 'eight', 7: 'seven', 6: 'six', 5: 'five', 4: 'four', 3: 'three', 2: 'two' },
      palos: { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' }, de: ' of ', y: ' and '
    }
  };

  /** La mano de una fecha: los componentes LOCALES del calendario, así que no la mueve el horario de verano. */
  function indiceDelDia(ahora, catalogo) {
    const fecha = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const inicio = Date.parse(catalogo.startDate + 'T00:00:00Z');
    const dias = (fecha - inicio) / 86400000;
    const n = catalogo.spots.length;
    return ((dias % n) + n) % n;
  }

  /** El primer instante de la próxima fecha local (donde las 00:00 no existen por el cambio de hora, el que le sigue). */
  function proximaMedianoche(ahora) {
    return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  }

  // LAS CARTAS. Una carta mide 176 x 255. Los palos (#pj-s, #pj-h, #pj-d, #pj-c), el papel (#pj-cara) y las sombras
  // están en el <defs> de la ilustración de cada portada.
  const TINTA = { s: '#171221', c: '#171221', h: '#d21f3c', d: '#d21f3c' };
  // Dónde va cada símbolo del centro; los de la mitad de abajo van invertidos, como en una baraja.
  const C4 = [[53, 39], [123, 39], [53, 216], [123, 216]];
  const C6 = C4.concat([[53, 127.5], [123, 127.5]]);
  const C8 = C4.concat([[53, 98], [123, 98], [53, 157], [123, 157]]);
  const CENTRO = {
    2: [[88, 39], [88, 216]], 3: [[88, 39], [88, 127.5], [88, 216]], 4: C4, 5: C4.concat([[88, 127.5]]), 6: C6,
    7: C6.concat([[88, 83]]), 8: C8, 9: C8.concat([[88, 127.5]]), T: C8.concat([[88, 68.5], [88, 186.5]])
  };
  // Lo que distingue a cada figura, además de su letra: corona, diadema y escudo (ninguno se parece a un palo).
  const FIGURA = {
    K: '<path d="M70 60V44l9 8 9-13 9 13 9-8v16Z"/>',
    Q: '<path d="M70 60c0-11 8-17 18-17s18 6 18 17Z"/><circle cx="88" cy="37" r="3.5"/><circle cx="73" cy="45" r="3"/><circle cx="103" cy="45" r="3"/>',
    J: '<path d="M77 40h22v11c0 6-5 9-11 11-6-2-11-5-11-11Z"/>'
  };

  /** El dibujo de una carta ('9s', 'Th', 'Kd'): esquinas, y en el centro los símbolos del número, la figura o el as. */
  function carta(codigo) {
    const r = codigo[0], p = codigo[1];
    const tinta = TINTA[p];
    const palo = (x, y, escala, invertido) => '<use href="#pj-' + p + '" transform="translate(' + x + ' ' + y + ')' + (invertido ? 'rotate(180)' : '') + 'scale(' + escala + ')"/>';
    // El 10 lleva dos cifras: se angosta para que no se salga de la esquina.
    const esquina = '<text x="19" y="36"' + (r === 'T' ? ' textLength="27" lengthAdjust="spacingAndGlyphs"' : '') + '>' + (r === 'T' ? '10' : r) + '</text>' + palo(19, 52, '.21');
    let centro;
    if (CENTRO[r]) centro = CENTRO[r].map((c) => palo(c[0], c[1], '.405', c[1] > 127.5)).join('');
    else if (r === 'A') centro = palo(88, 127.5, '.95');
    else {
      const mitad = FIGURA[r] + '<text x="88" y="115" font-family="Georgia,\'Times New Roman\',serif" font-size="62">' + r + '</text>';
      centro = '<rect x="37" y="29" width="102" height="197" rx="5" fill="none" stroke="' + tinta + '" stroke-width="2"/>' +
        '<rect x="42" y="34" width="92" height="187" rx="3" fill-opacity=".07"/>' +
        '<path d="M48 127.5h80" stroke="' + tinta + '" stroke-width="1.5"/>' +
        mitad + '<g transform="rotate(180 88 127.5)">' + mitad + '</g>';
    }
    return '<g fill="' + tinta + '" font-family="Arial,sans-serif" font-weight="700" font-size="36" text-anchor="middle"><use href="#pj-cara"/>' +
      esquina + '<g transform="rotate(180 88 127.5)">' + esquina + '</g>' + centro + '</g>';
  }

  /** Las dos cartas como van en la ilustración de la portada (caja de 550 x 460). */
  function cartasPortada(cartas) {
    return '<g transform="translate(62 118)rotate(-15)scale(1.08)">' + carta(cartas[0]) + '</g>' +
      '<g filter="url(#pj-fina)" transform="translate(234 66)rotate(11)scale(1.08)">' + carta(cartas[1]) + '</g>';
  }

  /** Las dos cartas como van en el diálogo (caja de 350 x 286). */
  function cartasDialogo(cartas) {
    return '<g transform="translate(11 28)rotate(-8)scale(.96)">' + carta(cartas[0]) + '</g>' +
      '<g transform="translate(174 7)rotate(6)scale(.96)">' + carta(cartas[1]) + '</g>';
  }

  /** "9♠ 8♠", "K♥ 10♣": la mano como se escribe. El palo es el dibujo de las cartas (un carácter puede salir como emoji en
   *  un celular), en rojo para corazones y diamantes, y se lee con su nombre. Sólo texto del catálogo. */
  function manoHtml(cartas, idioma) {
    return cartas.map((c) => (c[0] === 'T' ? '10' : c[0]) + '<svg class="dd-palo' + (TINTA[c[1]] === TINTA.h ? ' dd-rojo' : '') +
      '" viewBox="-44 -48 88 96" role="img" aria-label="' + TEXTOS[idioma].palos[c[1]] + '"><use href="#pj-' + c[1] + '"/></svg>').join(' ');
  }

  /** El texto alternativo de la mano: "Nueve y ocho de picas", "Rey de corazones y diez de tréboles". */
  function manoDicha(cartas, idioma) {
    const t = TEXTOS[idioma], a = cartas[0], b = cartas[1];
    const frase = a[1] === b[1]
      ? t.rangos[a[0]] + t.y + t.rangos[b[0]] + t.de + t.palos[a[1]]
      : t.rangos[a[0]] + t.de + t.palos[a[1]] + t.y + t.rangos[b[0]] + t.de + t.palos[b[1]];
    return frase[0].toUpperCase() + frase.slice(1);
  }

  /** Las opciones de una mano en el idioma pedido: [{ accion, rotulo }], las de su modo y en su orden. */
  function opciones(spot, idioma, catalogo) {
    const modo = catalogo.modes[spot.mode];
    return modo.actions.map((accion, i) => ({ accion, rotulo: modo[idioma][i] }));
  }

  /** Lo que se le contesta a quien eligió `accion`: si acertó, la frase, su elección y la recomendación. */
  function veredicto(spot, accion, idioma, catalogo) {
    const t = TEXTOS[idioma];
    const rotulo = (a) => opciones(spot, idioma, catalogo).find((o) => o.accion === a).rotulo;
    const eleccion = rotulo(accion), recomendacion = rotulo(spot.answer);
    const bien = accion === spot.answer;
    return { bien, eleccion, recomendacion, titulo: bien ? t.bien(t.recomendar(recomendacion)) : t.mal(t.elegir(eleccion), t.recomendar(recomendacion)) };
  }

  function iniciar(d) {
    const html = d.documentElement;
    const reto = d.getElementById('dd-reto'), arte = d.getElementById('dd-arte'), cartas = d.getElementById('dd-cartas');
    const idioma = html.lang.slice(0, 2) === 'en' ? 'en' : 'es';
    const t = TEXTOS[idioma];
    // El botón del resultado dice lo mismo que el de la portada: el plazo de la prueba se escribe en un solo lugar.
    const prueba = d.querySelector('.hero .btn-lima');
    if (!reto || !arte || !cartas || !prueba || !raiz.HTMLDialogElement) throw new Error('sin desafío');

    const dialogo = d.createElement('dialog');
    dialogo.className = 'dd';
    dialogo.setAttribute('aria-labelledby', 'dd-titulo');
    dialogo.setAttribute('aria-describedby', 'dd-spot');
    dialogo.innerHTML = '<div class="dd-caja">' +
      '<div class="dd-cabeza"><span>' + t.rotulo + '</span><span id="dd-donde"></span><button type="button" class="dd-cerrar" aria-label="' + t.cerrar + '">&times;</button></div>' +
      '<svg class="dd-mano" viewBox="0 0 350 286" role="img"></svg>' +
      '<div class="dd-texto" aria-live="polite"><h2 id="dd-titulo" tabindex="-1"></h2>' +
      '<dl class="dd-resumen" hidden><div><dt>' + t.eleccion + '</dt><dd></dd></div><div><dt>' + t.recomienda + '</dt><dd></dd></div></dl>' +
      '<p id="dd-spot"></p><p class="dd-contexto"></p></div>' +
      '<div class="dd-opciones" role="group" aria-label="' + t.jugada + '"></div>' +
      '<div class="dd-cierre" hidden><a class="btn btn-lima" href="#prueba"></a><p>' + t.manana + '</p></div></div>';
    d.body.appendChild(dialogo);
    const el = (s) => dialogo.querySelector(s);
    const titulo = el('#dd-titulo'), spotP = el('#dd-spot'), contexto = el('.dd-contexto'), resumen = el('.dd-resumen');
    const botones = el('.dd-opciones'), cierre = el('.dd-cierre'), seguir = el('.dd-cierre a');
    seguir.innerHTML = prueba.innerHTML;

    let hoy = null;          // la mano que muestra la portada
    let enJuego = null;      // la mano que se está resolviendo en el diálogo
    let cambioElDia = false; // llegó la medianoche con el diálogo abierto: la portada se actualiza al cerrarlo

    function pintarPortada() {
      hoy = CATALOGO.spots[indiceDelDia(new Date(), CATALOGO)];
      cartas.innerHTML = cartasPortada(hoy.cards);
      arte.setAttribute('aria-label', manoDicha(hoy.cards, idioma) + ' ' + t.fichas);
      reto.querySelector('span').textContent = t.rotulo + ' \u00b7 ' + hoy.bb + ' BB';
      reto.querySelector('strong').innerHTML = t.pregunta(manoHtml(hoy.cards, idioma));
      html.classList.add('dd-listo');
    }
    function actualizar() {
      if (CATALOGO.spots[indiceDelDia(new Date(), CATALOGO)] === hoy) return;
      if (dialogo.open) cambioElDia = true; else pintarPortada();
    }
    function abrir() {
      if (dialogo.open) return;
      enJuego = hoy;
      el('#dd-donde').textContent = enJuego.position + ' / ' + enJuego.bb + ' BB';
      el('.dd-mano').innerHTML = cartasDialogo(enJuego.cards);
      el('.dd-mano').setAttribute('aria-label', manoDicha(enJuego.cards, idioma));
      titulo.innerHTML = t.pregunta(manoHtml(enJuego.cards, idioma));
      spotP.textContent = enJuego[idioma].spot;
      contexto.textContent = CATALOGO.context[idioma];
      contexto.hidden = false; resumen.hidden = true; cierre.hidden = true; botones.hidden = false;
      dialogo.classList.remove('dd-bien', 'dd-mal');
      botones.textContent = '';
      for (const o of opciones(enJuego, idioma, CATALOGO)) {
        const b = d.createElement('button');
        b.type = 'button'; b.textContent = o.rotulo;
        b.addEventListener('click', () => responder(o.accion));
        botones.appendChild(b);
      }
      dialogo.showModal();
      titulo.focus({ preventScroll: true });
      dialogo.scrollTop = 0;
    }
    function responder(accion) {
      const v = veredicto(enJuego, accion, idioma, CATALOGO);
      dialogo.classList.add(v.bien ? 'dd-bien' : 'dd-mal');
      titulo.textContent = v.titulo;
      const dd = resumen.querySelectorAll('dd');
      dd[0].textContent = v.eleccion; dd[1].textContent = v.recomendacion;
      spotP.textContent = enJuego[idioma].why;
      contexto.hidden = true; resumen.hidden = false; botones.hidden = true; cierre.hidden = false;
      // Primero el veredicto: con el foco en el botón de la prueba, una pantalla baja se iba al final y tapaba la X (2026-12-22).
      titulo.focus({ preventScroll: true });
      dialogo.scrollTop = 0;
    }

    reto.addEventListener('click', abrir);
    // Las cartas abren el mismo diálogo, pero sólo con el puntero: para el teclado el control es uno, la invitación.
    arte.addEventListener('click', abrir);
    el('.dd-cerrar').addEventListener('click', () => dialogo.close());
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });   // el fondo
    dialogo.addEventListener('close', () => { if (cambioElDia) { cambioElDia = false; pintarPortada(); } });
    // A la prueba de ESTA portada: el diálogo se cierra y la página baja a la tarjeta, con el foco ahí.
    seguir.addEventListener('click', (e) => {
      const destino = d.getElementById('prueba');
      dialogo.close();
      if (!destino) return;
      e.preventDefault();
      destino.setAttribute('tabindex', '-1');
      destino.focus({ preventScroll: true });
      destino.scrollIntoView();
    });

    pintarPortada();
    // La mano cambia a la medianoche local: al llegar, y al volver a una pestaña que quedó suspendida.
    (function programar() {
      const ahora = new Date();
      raiz.setTimeout(() => { actualizar(); programar(); }, Math.max(1000, proximaMedianoche(ahora) - ahora + 500));
    })();
    d.addEventListener('visibilitychange', () => { if (!d.hidden) actualizar(); });
    raiz.addEventListener('pageshow', actualizar);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CATALOGO, TEXTOS, indiceDelDia, proximaMedianoche, carta, cartasPortada, cartasDialogo, manoHtml, manoDicha, opciones, veredicto };
  } else if (raiz.document) {
    try { iniciar(raiz.document); } catch (_) { raiz.document.documentElement.classList.remove('dd'); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
