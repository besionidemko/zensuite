# syntax=docker/dockerfile:1
# Builds every ZenSuite image. Choose one with --target:
# development, migrate, api, worker or web.

FROM node:24-alpine AS source
RUN corepack enable && install -d -o node -g node /app /pnpm-store
USER node
WORKDIR /app
ENV npm_config_store_dir=/pnpm-store
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node patches ./patches
# The store stays in a build cache, so the image holds each package only once.
RUN --mount=type=cache,id=zensuite-pnpm,target=/pnpm-store,uid=1000,gid=1000 pnpm fetch
COPY --chown=node:node . .
RUN --mount=type=cache,id=zensuite-pnpm,target=/pnpm-store,uid=1000,gid=1000 \
  pnpm install --offline --frozen-lockfile

FROM source AS development
ENV NODE_ENV=development

FROM source AS build
# The manifest serves the size check only and is not for the public.
RUN pnpm build && rm -r apps/web/dist/.vite

# Production images hold Node.js, one bundled file and the fonts it uses, without package managers.
FROM node:24-alpine AS runtime
# Security fixes reach the package repository before they reach the base image.
RUN apk upgrade --no-cache && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
  /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
  /usr/local/bin/yarn /usr/local/bin/yarnpkg
ENV NODE_ENV=production
WORKDIR /app
USER 1000

FROM runtime AS migrate
ENV MIGRATIONS_FOLDER=/app/migrations
COPY --from=build /app/packages/db/package.json /app/packages/db/dist/ ./
COPY --from=build /app/packages/db/migrations ./migrations
CMD ["node", "migrate.js"]

FROM runtime AS api
ENV HOST=0.0.0.0 PORT=4310
COPY --from=build /app/apps/api/package.json /app/apps/api/dist/ ./
EXPOSE 4310
CMD ["node", "--enable-source-maps", "main.js"]

FROM runtime AS worker
COPY --from=build /app/apps/worker/package.json /app/apps/worker/dist/ ./
CMD ["node", "--enable-source-maps", "main.js"]

FROM alpine:3.24 AS web
RUN apk upgrade --no-cache && apk add --no-cache nginx gettext-envsubst
ENV API_ADDRESS=api:4310
# Set STORAGE_ORIGIN to the origin of STORAGE_PUBLIC_URL, so browsers may use it.
COPY infra/nginx/start.sh /usr/local/bin/start-web
COPY infra/nginx/*.template /etc/nginx/
COPY --from=build /app/apps/web/dist /srv/web
USER 1000
EXPOSE 8080
CMD ["sh", "/usr/local/bin/start-web"]
