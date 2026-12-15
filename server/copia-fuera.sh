#!/usr/bin/env bash
# Copia de la galería fuera del VPS. Hace un .tgz de los datos y lo manda
# por rsync (ssh) a otro equipo o servicio. Pensado para cron, p. ej. a diario:
#   30 4 * * * COPIA_DESTINO=usuario@otro-equipo:copias/ /opt/cookyecat-galeria/copia-fuera.sh
#
# COPIA_DESTINO  destino de rsync (obligatorio): usuario@equipo:carpeta/
# GALERIA_DATOS  carpeta de datos (por defecto /var/lib/cookyecat-galeria)
# COPIA_DIAS     días que se guardan en el destino (por defecto 30)
set -euo pipefail

DATOS="${GALERIA_DATOS:-/var/lib/cookyecat-galeria}"
DIAS="${COPIA_DIAS:-30}"
: "${COPIA_DESTINO:?Falta COPIA_DESTINO (usuario@equipo:carpeta/)}"

ARCHIVO="/tmp/cookyecat-galeria-$(date +%F).tgz"
tar czf "$ARCHIVO" -C "$(dirname "$DATOS")" "$(basename "$DATOS")"
rsync -a "$ARCHIVO" "$COPIA_DESTINO"
rm -f "$ARCHIVO"

# Borra en el destino las copias de más de COPIA_DIAS días (si es por ssh).
if [[ "$COPIA_DESTINO" == *:* ]]; then
  EQUIPO="${COPIA_DESTINO%%:*}"
  CARPETA="${COPIA_DESTINO#*:}"
  ssh "$EQUIPO" "find '${CARPETA:-.}' -name 'cookyecat-galeria-*.tgz' -mtime +$DIAS -delete" || true
fi
echo "Copia enviada a $COPIA_DESTINO"
