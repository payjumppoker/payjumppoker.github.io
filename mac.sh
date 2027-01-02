#!/bin/bash
# Payjump — instalador para Mac (2026-10-26).
#
# Uso, desde la Terminal:
#     curl -fsSL https://payjumppoker.com/mac.sh | bash
#
# POR QUE ASI Y NO UN .pkg. En Mac no hay un equivalente gratis de la Microsoft
# Store: firmar y notarizar exige el Apple Developer Program (USD 99/año). Sin
# firma, lo que se baja con el NAVEGADOR queda marcado con
# `com.apple.quarantine` y Gatekeeper lo frena ("Apple no pudo verificar..."),
# con una salida escondida en Ajustes > Privacidad y seguridad. `curl` no pone
# esa marca, y lo que este script crea en el disco tampoco la tiene: por eso no
# aparece ningun cartel.
#
# Lo que hace:
#   1. baja el paquete de Payjump (dist/ + los .sh, sin nada de Windows);
#   2. baja el Node OFICIAL para macOS de nodejs.org, la MISMA version que va
#      embebida en el instalador de Windows (viene en node-version.txt adentro
#      del paquete), verifica su SHA-256 y deja solo el binario en runtime/.
#      Ese binario esta firmado y notarizado por el proyecto Node.js, no por
#      nosotros. Esto cierra lo que frenaba un instalador de Mac en
#      docs/INSTALADOR.md: "un instalador que igual pide instalar Node a mano
#      no ahorra el paso que duele";
#   3. instala en ~/Library/Application Support/Payjump. Al ACTUALIZAR no toca
#      config.txt, marca.json, la licencia ni manos.db: el paquete no los trae,
#      y la copia se hace encima;
#   4. crea ~/Applications/Payjump.app (aparece en Spotlight y Launchpad), que
#      abre una ventana de Terminal con el servidor — el equivalente de la
#      consola de Payjump.bat en Windows: cerrarla apaga la app;
#   5. la abre.
#
# ACTUALIZACION AUTOMATICA (2026-11-15). Payjump.command, que corre cada vez que
# se abre la app, vuelve a bajar ESTE script del sitio y lo corre con
# PAYJUMP_ACTUALIZAR=1: si version.txt ya dice la ultima version publicada no
# hace nada; si no, instala encima (los datos se conservan, ver el punto 3).
# "Ultima" es el release `latest` de GitHub, que scripts/publicar_mac.js recien
# marca despues de que el workflow lo instalo y lo arranco en un macOS real.
#
# Todo va adentro de main(), que se llama en la ULTIMA linea: si la descarga
# del script se corta a la mitad, bash no ejecuta un instalador a medias.
# Compatible con el bash 3.2 que trae macOS: nada de arrays asociativos ni
# ${var,,}.
#
# Variables para probar (no hacen falta para instalar):
#   PAYJUMP_VERSION      instalar esa version en vez de la ultima (el workflow)
#   PAYJUMP_PAQUETE_URL  de donde bajar el paquete (acepta file://)
#   PAYJUMP_NODE_MIRROR  de donde bajar Node (default https://nodejs.org/dist)
#   PAYJUMP_DIR          carpeta de instalacion
#   PAYJUMP_APPS_DIR     donde crear Payjump.app (default ~/Applications)
#   PAYJUMP_NO_ABRIR=1   no abrir la app al terminar

set -euo pipefail

RELEASES="https://github.com/payjumppoker/payjumppoker.github.io/releases"

# La ultima version publicada: GitHub redirige releases/latest a .../tag/<version>.
# Vacio si no hay red (el `|| true` evita que set -e corte sin decir nada).
ultima_version() {
    { curl -fsSI --max-time 15 "$RELEASES/latest" || true; } | tr -d '\r' | sed -n 's#^[Ll]ocation: .*/tag/##p' | tail -1
}

# Los mensajes en el idioma de la Mac (auditoria multidioma 2026-12-20), con la
# misma regla que start.sh: el primero de sus idiomas que la app tiene abierto
# (es, en); si ninguno, espanol. PAYJUMP_IDIOMA lo fuerza (pruebas).
idioma_del_sistema() {
    local l
    for l in ${PAYJUMP_IDIOMA:-} $(defaults read -g AppleLanguages 2>/dev/null | tr -d ' ",()') ${LC_ALL:-} ${LANG:-}; do
        case "$l" in es*|ES*) echo es; return ;; en*|EN*) echo en; return ;; esac
    done
    echo es
}
IDIOMA="$(idioma_del_sistema)"
# t "<espanol>" "<english>": el texto en el idioma de la Mac.
t() { if [ "$IDIOMA" = "en" ]; then printf '%s' "$2"; else printf '%s' "$1"; fi; }

decir() { printf '%s\n' "$*"; }
fallar() {
    printf '\n[X] %s\n' "$1" >&2
    if [ -n "${2:-}" ]; then printf '    %s\n' "$2" >&2; fi
    printf '\n    %s\n    %s\n\n' "$(t 'Si no lo podes resolver, escribinos a support@payjumppoker.com' 'If you cannot fix it, write to us at support@payjumppoker.com')" "$(t 'con este mensaje.' 'with this message.')" >&2
    exit 1
}

arquitectura_node() {
    local m
    m="$(uname -m)"
    # Una Terminal corriendo bajo Rosetta dice x86_64 en una Mac con chip
    # Apple. El Node de Intel andaria (emulado), pero mas lento y sin razon.
    if [ "$m" = "x86_64" ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || echo 0)" = "1" ]; then
        m="arm64"
    fi
    case "$m" in
        arm64) echo "darwin-arm64" ;;
        x86_64) echo "darwin-x64" ;;
        *) fallar "$(t "No reconozco el procesador de esta Mac ($m)." "I don't recognize this Mac's processor ($m).")" ;;
    esac
}

main() {
    if [ "$(uname -s)" != "Darwin" ]; then
        fallar "$(t "Este instalador es para Mac." "This installer is for Mac.")" \
            "$(t "En Windows, Payjump se baja de la Microsoft Store." "On Windows, get Payjump from the Microsoft Store.")"
    fi
    command -v curl >/dev/null 2>&1 || fallar "$(t "No encuentro curl, que viene con macOS." "I can't find curl, which comes with macOS.")"
    command -v shasum >/dev/null 2>&1 || fallar "$(t "No encuentro shasum, que viene con macOS." "I can't find shasum, which comes with macOS.")"

    local paquete_url node_mirror dest apps arch tmp version
    node_mirror="${PAYJUMP_NODE_MIRROR:-https://nodejs.org/dist}"
    dest="${PAYJUMP_DIR:-$HOME/Library/Application Support/Payjump}"
    apps="${PAYJUMP_APPS_DIR:-$HOME/Applications}"
    arch="$(arquitectura_node)"

    version="${PAYJUMP_VERSION:-}"
    if [ -z "$version" ] && [ -z "${PAYJUMP_PAQUETE_URL:-}" ]; then version="$(ultima_version)"; fi
    if [ "${PAYJUMP_ACTUALIZAR:-}" = "1" ]; then
        if [ -z "$version" ]; then decir "$(t "No pude consultar si hay una version nueva." "I couldn't check whether there is a new version.")"; return 1; fi
        if [ "$version" = "$(cat "$dest/version.txt" 2>/dev/null || true)" ]; then
            decir "$(t "Payjump esta al dia ($version)." "Payjump is up to date ($version).")"
            return 0
        fi
        decir "$(t "Hay una version nueva de Payjump ($version). Actualizando..." "There is a new version of Payjump ($version). Updating...")"
    fi
    if [ -n "${PAYJUMP_PAQUETE_URL:-}" ]; then
        paquete_url="$PAYJUMP_PAQUETE_URL"
    else
        [ -n "$version" ] || fallar "$(t "No pude consultar cual es la ultima version de Payjump." "I couldn't check which is the latest version of Payjump.")" "$(t "Revisa tu conexion a internet y volve a probar." "Check your internet connection and try again.")"
        paquete_url="$RELEASES/download/$version/payjump-mac.tar.gz"
    fi

    tmp="$(mktemp -d "${TMPDIR:-/tmp}/payjump.XXXXXX")"
    # shellcheck disable=SC2064
    trap "rm -rf \"$tmp\"" EXIT

    decir ""
    decir "============================================"
    decir "$(t "  Instalando Payjump" "  Installing Payjump")"
    decir "============================================"
    decir ""

    # --- 1. El paquete -------------------------------------------------------
    decir "$(t "1/4  Bajando Payjump..." "1/4  Downloading Payjump...")"
    curl -fL --progress-bar "$paquete_url" -o "$tmp/payjump.tar.gz" \
        || fallar "$(t "No pude bajar el paquete de Payjump." "I couldn't download the Payjump package.")" "$(t "Revisa tu conexion a internet y volve a correr el comando." "Check your internet connection and run the command again.")"
    mkdir "$tmp/nuevo"
    tar -xzf "$tmp/payjump.tar.gz" -C "$tmp/nuevo" \
        || fallar "$(t "El paquete bajado esta dañado." "The downloaded package is damaged.")" "$(t "Volve a correr el comando." "Run the command again.")"
    [ -f "$tmp/nuevo/dist/index.js" ] || fallar "$(t "El paquete bajado esta incompleto (falta dist/index.js)." "The downloaded package is incomplete (dist/index.js is missing).")"
    [ -f "$tmp/nuevo/node-version.txt" ] || fallar "$(t "El paquete bajado esta incompleto (falta node-version.txt)." "The downloaded package is incomplete (node-version.txt is missing).")"

    local node_version
    node_version="$(tr -d ' \r\n' < "$tmp/nuevo/node-version.txt")"
    case "$node_version" in
        v[0-9]*.[0-9]*.[0-9]*) ;;
        *) fallar "$(t "El paquete trae una version de Node que no entiendo: '$node_version'." "The package comes with a Node version I don't understand: '$node_version'.")" ;;
    esac

    # --- 2. Node -------------------------------------------------------------
    local node_actual=""
    if [ -x "$dest/runtime/node" ]; then
        node_actual="$("$dest/runtime/node" --version 2>/dev/null || true)"
    fi
    local node_nuevo=""
    if [ "$node_actual" = "$node_version" ]; then
        decir "$(t "2/4  Node $node_version ya esta instalado." "2/4  Node $node_version is already installed.")"
    else
        decir "$(t "2/4  Bajando el motor (Node $node_version, de nodejs.org)..." "2/4  Downloading the engine (Node $node_version, from nodejs.org)...")"
        local base="node-$node_version-$arch"
        curl -fsSL "$node_mirror/$node_version/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt" \
            || fallar "$(t "No pude bajar la lista de verificacion de Node." "I couldn't download Node's checksum list.")" "$(t "Revisa tu conexion a internet." "Check your internet connection.")"
        curl -fL --progress-bar "$node_mirror/$node_version/$base.tar.gz" -o "$tmp/$base.tar.gz" \
            || fallar "$(t "No pude bajar Node." "I couldn't download Node.")" "$(t "Revisa tu conexion a internet y volve a correr el comando." "Check your internet connection and run the command again.")"
        local esperado obtenido
        # `|| true`: con set -e + pipefail, un grep sin resultado mataria el
        # script EN SILENCIO; asi llega al chequeo de abajo, que dice por que.
        esperado="$(grep " $base.tar.gz\$" "$tmp/SHASUMS256.txt" | awk '{print $1}' || true)"
        obtenido="$(shasum -a 256 "$tmp/$base.tar.gz" | awk '{print $1}')"
        [ -n "$esperado" ] || fallar "$(t "nodejs.org no publica $base.tar.gz." "nodejs.org does not publish $base.tar.gz.")"
        [ "$esperado" = "$obtenido" ] \
            || fallar "$(t "El Node bajado no coincide con el que publica nodejs.org." "The downloaded Node doesn't match the one nodejs.org publishes.")" "$(t "Puede ser una descarga cortada: volve a correr el comando." "The download may have been cut off: run the command again.")"
        tar -xzf "$tmp/$base.tar.gz" -C "$tmp" "$base/bin/node" \
            || fallar "$(t "No pude descomprimir Node." "I couldn't unpack Node.")"
        node_nuevo="$tmp/$base/bin/node"
        chmod +x "$node_nuevo"
        "$node_nuevo" --version >/dev/null 2>&1 \
            || fallar "$(t "Node no arranca en esta Mac." "Node doesn't start on this Mac.")" "$(t "Puede que tu macOS sea muy viejo para esta version: actualiza macOS y volve a probar." "Your macOS may be too old for this version: update macOS and try again.")"
        "$node_nuevo" -e "require('node:sqlite')" >/dev/null 2>&1 \
            || fallar "$(t "Este Node no puede abrir la biblioteca de manos (node:sqlite)." "This Node can't open the hand library (node:sqlite).")"
    fi

    # --- 3. Instalar ---------------------------------------------------------
    decir "$(t "3/4  Instalando en: $dest" "3/4  Installing in: $dest")"
    mkdir -p "$dest"
    # dist/ se reemplaza ENTERO (un archivo que la version nueva ya no trae no
    # tiene que quedar dando vueltas). Lo demas se copia ENCIMA: config.txt,
    # marca.json, la licencia y manos.db no vienen en el paquete, asi que
    # sobreviven a la actualizacion.
    rm -rf "$dest/dist"
    cp -R "$tmp/nuevo/." "$dest/"
    if [ -n "$node_nuevo" ]; then
        mkdir -p "$dest/runtime"
        rm -f "$dest/runtime/node"
        cp "$node_nuevo" "$dest/runtime/node"
    fi
    # El paquete se arma en Windows, donde no existe el permiso de ejecucion.
    chmod +x "$dest"/*.sh "$dest/runtime/node"
    # Lo que compara la actualizacion automatica.
    if [ -n "$version" ]; then printf '%s\n' "$version" > "$dest/version.txt"; fi

    cat > "$dest/Payjump.command" <<'COMANDO'
#!/bin/bash
# Lo abre Payjump.app en una ventana de Terminal. Cerrar la ventana apaga la app.
# Antes de arrancar se actualiza sola: baja el instalador del sitio, que no hace
# nada si ya esta la ultima version. Sin red o si falla, arranca lo instalado.
# Todo va entre llaves porque el instalador REESCRIBE este archivo, y bash lee
# los scripts a medida que los ejecuta: asi lo lee entero antes de empezar.
{
set -o pipefail   # sin esto, un curl sin red "anda": el pipe devuelve lo de bash
cd "$(dirname "$0")" || exit 1
curl -fsSL --max-time 20 https://payjumppoker.com/mac.sh \
    | PAYJUMP_ACTUALIZAR=1 PAYJUMP_NO_ABRIR=1 PAYJUMP_DIR="$(pwd)" bash \
    || case "$(defaults read -g AppleLanguages 2>/dev/null | tr -d ' ",()' | grep -m1 -E '^(es|en)')" in
        en*) echo "I couldn't check for updates: starting the installed version." ;;
        *) echo "No pude buscar actualizaciones: arranco la version instalada." ;;
    esac
exec ./start.sh
}
COMANDO
    chmod +x "$dest/Payjump.command"

    # --- 4. Payjump.app ------------------------------------------------------
    decir "$(t "4/4  Creando Payjump en Aplicaciones..." "4/4  Adding Payjump to Applications...")"
    local app="$apps/Payjump.app"
    rm -rf "$app"
    mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
    cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>Payjump</string>
    <key>CFBundleDisplayName</key><string>Payjump</string>
    <key>CFBundleIdentifier</key><string>com.payjumppoker.payjump</string>
    <key>CFBundleExecutable</key><string>Payjump</string>
    <key>CFBundleIconFile</key><string>Payjump</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>1.0</string>
    <key>LSUIElement</key><true/>
</dict>
</plist>
PLIST
    # El ejecutable de la .app solo abre la Terminal con Payjump.command y
    # termina: el servidor vive en esa ventana, como en Windows.
    {
        printf '#!/bin/bash\n'
        printf 'open -a Terminal %q\n' "$dest/Payjump.command"
    } > "$app/Contents/MacOS/Payjump"
    chmod +x "$app/Contents/MacOS/Payjump"
    if [ -f "$dest/icono.png" ] && command -v sips >/dev/null 2>&1; then
        sips -s format icns "$dest/icono.png" --out "$app/Contents/Resources/Payjump.icns" >/dev/null 2>&1 || true
    fi
    touch "$app"

    if [ "${PAYJUMP_ACTUALIZAR:-}" = "1" ]; then
        decir "$(t "Listo: Payjump actualizado a la version $version." "Done: Payjump updated to version $version.")"
        return 0
    fi

    decir ""
    decir "============================================"
    decir "$(t "  Listo. Payjump quedo instalado." "  Done. Payjump is installed.")"
    decir "============================================"
    decir ""
    decir "$(t "Para abrirlo: buscalo como \"Payjump\" en Spotlight (Cmd+Espacio) o en" "To open it: search for \"Payjump\" in Spotlight (Cmd+Space) or in")"
    decir "$(t "Launchpad. Se abre una ventana de Terminal con el servidor y despues el" "Launchpad. A Terminal window opens with the server, and then your")"
    decir "$(t "navegador: deja esa ventana abierta mientras lo uses." "browser: keep that window open while you use it.")"
    decir ""
    decir "$(t "Si Payjump ya estaba abierto, cerra su ventana de Terminal y volvelo a" "If Payjump was already open, close its Terminal window and open it")"
    decir "$(t "abrir para usar la version nueva." "again to use the new version.")"
    decir ""
    decir "$(t "Se actualiza sola: cada vez que lo abris, si hay una version nueva la" "It updates itself: each time you open it, if there is a new version it")"
    decir "$(t "instala. Tu configuracion, tu licencia y tus manos se conservan." "installs it. Your settings, your license and your hands are kept.")"
    decir ""

    if [ "${PAYJUMP_NO_ABRIR:-}" != "1" ]; then
        open "$app" 2>/dev/null \
            || decir "$(t "No pude abrirlo solo. Abrilo desde Spotlight, o corre:" "I couldn't open it myself. Open it from Spotlight, or run:") open $(printf '%q' "$dest/Payjump.command")"
    fi
}

main "$@"
