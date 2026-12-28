#!/bin/sh
set -eu

usage() {
  echo "Usage: $0 [path/to/signed.xpi | --sign VERSION]"
  echo "By default, open dist/strongbox-firefox-signed.xpi in Firefox."
  echo "--sign builds this checkout and submits it to Mozilla for unlisted signing."
}

fail() {
  echo "$*" >&2
  exit 1
}

case ${1:-} in
  -h|--help) usage; exit 0 ;;
  --sign) [ "$#" = 2 ] || { usage >&2; exit 1; } ;;
  -*) usage >&2; exit 1 ;;
  *) [ "$#" -le 1 ] || { usage >&2; exit 1; } ;;
esac

[ "$(uname -s)" = Darwin ] && [ "$(id -u)" != 0 ] || fail "Run on macOS as the Firefox user, without sudo."
root=$(CDPATH= cd "$(dirname "$0")" && pwd)
signed="$root/dist/strongbox-firefox-signed.xpi"
work=
if [ "${1:-}" = --sign ]; then
  version=$2
  printf '%s\n' "$version" | grep -Eq '^[0-9]+(\.[0-9]+){0,3}$' || fail "Expected a Firefox version such as 1.2.4."
  [ -n "${WEB_EXT_API_KEY:-}" ] && [ -n "${WEB_EXT_API_SECRET:-}" ] || fail "Set WEB_EXT_API_KEY and WEB_EXT_API_SECRET for Mozilla signing."
  command -v web-ext >/dev/null || fail "Install Mozilla's web-ext CLI to sign a build."
  cd "$root"
  [ -x node_modules/.bin/webpack ] || fail "Run npm ci --legacy-peer-deps first."
  mkdir -p dist
  work=$(mktemp -d "$root/dist/firefox-sign.XXXXXXXX")
  trap 'rm -rf "$work"' EXIT
  npm run build:firefox -- --output-path "$work/build"
  plutil -replace version -string "$version" "$work/build/manifest.json"
  plutil -convert json "$work/build/manifest.json"
  web-ext sign --channel unlisted --source-dir "$work/build" --artifacts-dir "$work/signed"
  set -- "$work/signed/"*.xpi
  [ "$#" = 1 ] && [ -f "$1" ] || fail "Expected one signed XPI from web-ext."
  xpi=$1
else
  xpi=${1:-$signed}
  case $xpi in
    /*) ;;
    *) xpi="$PWD/$xpi" ;;
  esac
fi

[ -f "$xpi" ] || fail "Missing $xpi. Supply a signed XPI or use --sign VERSION."
case $xpi in
  *.[xX][pP][iI]) ;;
  *) fail "Expected a signed .xpi file." ;;
esac
expected=$(plutil -extract allowed_extensions.0 raw -o - "$root/native-messaging/com.vishesh.strongbox_autofill.json")
addon=$(unzip -p "$xpi" manifest.json | plutil -extract browser_specific_settings.gecko.id raw -o - -) || fail "Cannot read the Firefox add-on ID."
[ "$addon" = "$expected" ] || fail "This XPI is not the Strongbox fork registered by this installer."
# Firefox verifies the signature. Catch unsigned local and CI builds before opening them.
unzip -Z1 "$xpi" | grep -Eiq '^META-INF/(mozilla\.rsa|cose\.sig)$' || fail "Unsigned XPI. Supply a Mozilla-signed XPI or use --sign VERSION."

if [ -n "$work" ]; then
  mv "$xpi" "$signed"
  xpi=$signed
fi

"$root/native-messaging/install.sh"
open -a Firefox "$xpi"
echo "Confirm the installation or update in Firefox if prompted."
