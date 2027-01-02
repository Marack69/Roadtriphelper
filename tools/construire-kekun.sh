#!/usr/bin/env bash
# Assemble le site Kekun : accueil à la racine, jeu actuel sous alpha/.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-/tmp/kekun-site}"

rm -rf "$OUT"
mkdir -p "$OUT/alpha"

# Racine : page d'accueil, robots.txt, _headers.
cp -a "$ROOT/kekun/." "$OUT/"

copier() {
  local nom="$1"
  if [ -e "$ROOT/$nom" ]; then
    cp -a "$ROOT/$nom" "$OUT/alpha/"
  fi
}

# Fichiers du jeu servis aujourd'hui, sans outils ni Workers.
for nom in \
  index.html \
  confidentialite.html \
  suppression-donnees.html \
  connexion \
  sw.js \
  .nojekyll \
  css \
  js \
  assets \
  data \
  manifest.json \
  manifest.webmanifest \
  site.webmanifest \
  favicon.ico \
  apple-touch-icon.png \
  icon-192.png \
  icon-512.png
do
  copier "$nom"
done

# Icônes ou manifeste éventuellement ajoutés plus tard à la racine.
shopt -s nullglob
for extra in "$ROOT"/*.{png,ico,webmanifest} "$ROOT"/manifest*.json; do
  base="$(basename "$extra")"
  case "$base" in
    tests.html|README.md) continue ;;
  esac
  copier "$base"
done
shopt -u nullglob

echo "Site Kekun assemblé dans $OUT"
