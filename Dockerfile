# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Texts published from the panel («مدیریت صفحات»), written on the server by deploy/auto-update.sh
RUN if [ -f content/published.json ]; then cp content/published.json src/data/published.json; fi
# The public address is baked into canonical links, sitemap and structured data at build time
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
# Build needs no secrets: the DB is only touched at request time.
RUN DATABASE_URL=postgres://build:build@localhost/build APP_SECRET=build-time-placeholder-not-used-at-runtime-0000 npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN groupadd -r app && useradd -r -g app -d /app app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
# Console tools (migrate, create-user, maintenance, audit-verify) run with Node's built-in TypeScript support
COPY --from=build --chown=app:app /app/src/server ./src/server
COPY --from=build --chown=app:app /app/tools ./tools
COPY --from=build --chown=app:app /app/db ./db
# The standalone trace keeps only part of nodemailer; the jobs container and mail checks need the whole package.
COPY --from=build --chown=app:app /app/node_modules/nodemailer ./node_modules/nodemailer
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
