#!/usr/bin/env bash
# Creates a new disposable PostgreSQL container. The suite only runs on a successful fresh startup.
set -euo pipefail
cd "$(dirname "$0")"
test -f Anthropod-Backend.jar || { echo 'Put the release JAR next to this script first.'; exit 1; }
npm ci
export PGUSER=fixture PGPASSWORD="$(openssl rand -hex 24)" JWT_SECRET="$(openssl rand -hex 48)"
export PORT=18080 SERVER_ADDRESS=127.0.0.1 PLACEMENT_FINAL_YEAR=2027 RULE_WORKERS=2
export SMTP_HOST=127.0.0.1 SMTP_PORT=25252 SMTP_USER=fixture SMTP_PASSWORD=fixture SMTP_STARTTLS=false MAIL_FROM=portal@iiitd.test
export RETENTION_CRON='*/3 * * * * *' MAIL_POLL_MS=1000
tmp="$(mktemp -d)"
export STORAGE_DIR="$tmp/files"
cid='' pid=''
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" || true; fi
  if [[ -n "$cid" ]]; then docker rm -f "$cid" >/dev/null; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
node --input-type=module -e 'import net from "node:net";for(const port of [18080,25252])await new Promise((ok,bad)=>{const s=net.createServer();s.on("error",bad);s.listen(port,"127.0.0.1",()=>s.close(ok))})'
cid="$(docker run -d --rm -p 127.0.0.1::5432 -e POSTGRES_USER="$PGUSER" -e POSTGRES_PASSWORD="$PGPASSWORD" -e POSTGRES_DB=anthropod_test postgres:16)"
PGPORT="$(docker port "$cid" 5432/tcp |head -1|cut -d: -f2)"
export PGPORT
export JDBC_URL="jdbc:postgresql://127.0.0.1:$PGPORT/anthropod_test"
for i in {1..60}; do docker exec "$cid" pg_isready -h 127.0.0.1 -U fixture -d anthropod_test >/dev/null && break; sleep 1; done
unset INITIAL_ADMIN_EMAIL INITIAL_ADMIN_PASSWORD SPRING_DATASOURCE_URL SPRING_APPLICATION_JSON SPRING_PROFILES_ACTIVE
java -jar Anthropod-Backend.jar --spring.datasource.url="$JDBC_URL" --server.port=18080 >"$tmp/test-server.log" 2>&1 &
pid=$!
for i in {1..90}; do
 if ! kill -0 "$pid" 2>/dev/null; then tail -40 "$tmp/test-server.log"; exit 1; fi
 if curl -sf http://127.0.0.1:18080/api/health >/dev/null; then
   DISPOSABLE_TEST_DB=yes npm test
   exit $?
 fi
 sleep 1
done
echo "Test server did not start"; exit 1
