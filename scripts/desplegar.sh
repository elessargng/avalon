#!/usr/bin/env bash
# Despliega Avalon en hedwig.es desde este equipo (mientras no haya CI): compila la web para /avalon/, sube la web
# y el código del servidor, reconstruye el contenedor y comprueba que responde.
#
#   ./scripts/desplegar.sh            (usa ~/.ssh/hedwig_claude y claude@77.216.206.101)
set -euo pipefail

destino="${HEDWIG_SSH:-claude@77.216.206.101}"
clave="${HEDWIG_CLAVE:-$HOME/.ssh/hedwig_claude}"
remoto=/srv/hedwig/juegos/avalon
ssh_() { ssh -i "$clave" -o BatchMode=yes "$destino" "$@"; }

cd "$(dirname "$0")/.."
BASE_PATH=avalon npm run build -w frontend

paquete="$(mktemp -d)"
tar -cf "$paquete/codigo.tar" --exclude=node_modules --exclude=dist \
  Dockerfile .dockerignore package.json package-lock.json backend frontend/package.json narracion/es-ES/frases.json narracion/es-419/frases.json
tar -C frontend/dist -cf "$paquete/web.tar" .

ssh_ "mkdir -p $remoto/codigo $remoto/web.nueva"
scp -q -i "$clave" "$paquete/codigo.tar" "$paquete/web.tar" deploy/docker-compose.yml deploy/nginx.conf "$destino:$remoto/"
rm -rf "$paquete"

ssh_ "set -e; cd $remoto
  rm -rf codigo && mkdir codigo && tar -xf codigo.tar -C codigo
  rm -rf web.nueva && mkdir web.nueva && tar -xf web.tar -C web.nueva
  rm -f codigo.tar web.tar
  docker compose up -d --build
  for i in \$(seq 1 30); do wget -qO- http://127.0.0.1:3101/api/health >/dev/null 2>&1 && break; sleep 1; done
  wget -qO- http://127.0.0.1:3101/api/health >/dev/null
  rm -rf web.antigua; [ -d web ] && mv web web.antigua; mv web.nueva web
  docker image prune -f >/dev/null"
echo "Avalon desplegado: https://hedwig.es/avalon/"
