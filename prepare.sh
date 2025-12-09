#!/usr/bin/env bash
set -e

cd link-saver

WAIT_SECONDS=1
MAX_WAIT=60

# Exemplo:
APPS_START_ENV=${APPS_START_ENV:-"PORT=3000 npm run dev;3000"}

IFS='|' read -r -a APPS <<< "$APPS_START_ENV"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

log "Finalizando processos npm em execução"
pkill -f "npm run" || true

if [ -d "node_modules" ]; then
  log "node_modules encontrado — pulando npm ci"
else
  log "node_modules não encontrado — executando npm ci"
  npm ci
fi

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
  log "Criando arquivo .env"
  echo 'DATABASE_URL="file:./dev.db"' > .env
fi

# Ensure Prisma client is generated and database is synced
log "Sincronizando banco de dados Prisma"
npx prisma generate
npx prisma db push --accept-data-loss

wait_for_port() {
  local PORT="$1"
  local ELAPSED=0

  log "Aguardando HTTP na porta $PORT"

  until curl -fs "http://127.0.0.1:$PORT" >/dev/null 2>&1; do
    sleep "$WAIT_SECONDS"
    ELAPSED=$((ELAPSED + WAIT_SECONDS))

    if [ "$ELAPSED" -ge "$MAX_WAIT" ]; then
      log "Timeout aguardando porta $PORT"
      exit 1
    fi
  done

  log "HTTP disponível na porta $PORT"
}

start_app() {
  local CMD="$1"
  local PORT="$2"

  log "Iniciando: $CMD"
  nohup bash -c "$CMD" >/dev/null 2>&1 &

  wait_for_port "$PORT"
}

for APP in "${APPS[@]}"; do
  CMD="${APP%%;*}"
  PORT="${APP##*;}"
  start_app "$CMD" "$PORT"
done

log "Todas as aplicações estão no ar"