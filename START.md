# Anthropod full stack · local test release

Use synthetic data only. This is a Spring Boot 3.5.9 application with Java 21, PostgreSQL 16 and existing JavaScript rules running in-process via GraalJS. The server has no Node or Express runtime. Java owns security, actual MVC mappings, database and file access, HTTP audit, scheduling and delivery. The rules directory contains the adapted handlers and services. Do not edit the generated domain.js.

## Quick start

With Docker Compose and Python 3, from the extracted directory run the following. The release ZIP includes the JAR.

```sh
python3 init-env.py
docker compose -f compose.yaml -f compose.prebuilt.yaml up --build
```

Choose an email and a unique administrator password at the prompt. The initializer refuses to overwrite .env. Bootstrap only creates a super_admin in an empty users table. After first successful startup remove INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD from .env and recreate the backend container. Keep the other secrets stable and private.

Open http://localhost:5173/login after the API is ready. Check http://localhost:8080/api/health. The frontend forwards /api to Spring Boot. Leave VITE_API_URL unset for this configuration. If you already run the backend on port 8080, you can instead start just the frontend from client/ with `npm ci` and `npm run dev`. For a separate deployment, set VITE_API_URL to the external API URL ending in /api before building and configure CLIENT_URL on the server. Existing JWTs are not accepted. First activation preserves the current session and invalidates other temporary sessions.

To build from source instead, run `docker compose up --build` after generating .env. Without Docker, install JDK 21, Maven 3.9, Node 24 and PostgreSQL 16. Run `npm ci && npm run build && mvn package`. Set process environment variables JDBC_URL, PGUSER, PGPASSWORD, JWT_SECRET and the bootstrap variables, then run `java -jar target/anthropod-0.1.0.jar`. For the supplied binary run `java -jar Anthropod-Backend.jar` with the same variables. Java does not load .env automatically. Use an empty dedicated database, not either previous schema. Flyway owns schema initialization. Back up PostgreSQL and the files volume together.

## Verification

Run `bash verify.sh` in the release directory with Java 21, Docker, Node 24, OpenSSL and curl. It uses fresh PostgreSQL storage, ports 18080 and 25252, synthetic fixtures, an accelerated retention schedule and an SMTP sink. Never point the fixture runner at a shared database. It truncates test tables. The packaged test log comes from running the suite directly against the JAR, local PostgreSQL and the local mail sink. The Docker wrapper was not executed here.

## Limits

- Configure authenticated SMTP with STARTTLS before enrolling students. Without mail, invitations cannot deliver the temporary passwords. API responses omit temporary credentials. Direct invitation and admin email delivery remains best effort. The queued student notices retry. A crash between delivery and acknowledgement can repeat a message.
- The optional retention scheduler is disabled by default. RETENTION_CRON uses UTC and RETENTION_MONTHS defaults to 12. Review policy before enabling. The purge also removes application answers and comments for stale profiles. It is not a complete historical data eraser.
- The access history endpoint is GET /api/placement/admin/access-events for super_admin. It paginates using before. The audit records server requests and release attempts, including identifier lists where available. They cannot establish human reading or reliable client receipt. A database owner can bypass ordinary update/delete protections. Use separate runtime and migration privileges plus independent audit backups before live use.
- Caffeine caches only final year and admin group metadata for up to one minute. No Redis, Google Drive, malware scanning, or capacity certification. Files use private disk storage. Multiple instances require shared storage. Default rule pool size is four. Measure representative traffic and database pressure before tuning.
- Use this package locally. The Compose database account owns the development database. Production needs a secrets manager, TLS, least-privilege identities, security review, dependency review, load tests and recovery drills. Existing test coverage does not establish universal parity.
