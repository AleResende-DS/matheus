
FROM node:20-alpine AS base
ARG PNPM_VERSION=9.14.2
RUN apk add --no-cache libc6-compat openssl bash curl
WORKDIR /app

RUN npm install -g pnpm@${PNPM_VERSION}

FROM base AS installer
ARG NODE_ENV=production
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY libs/shared/package.json ./libs/shared/

ENV NODE_ENV=development
RUN pnpm install --frozen-lockfile && pnpm store prune

FROM base AS builder
ARG NODE_ENV=production
WORKDIR /app

COPY --from=installer /app/node_modules ./node_modules
COPY --from=installer /app/apps/api/node_modules ./apps/api/node_modules

COPY . .

RUN pnpm exec prisma generate --schema=libs/prisma/schema.prisma

WORKDIR /app/apps/api
ENV NODE_OPTIONS="--max-old-space-size=1024"
ENV NODE_ENV=$NODE_ENV
RUN pnpm build && \
    unset NODE_OPTIONS

FROM base AS runner
ARG NODE_ENV=production
WORKDIR /app

ENV NODE_ENV=$NODE_ENV

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

COPY --from=installer /app/node_modules ./node_modules
COPY --from=installer /app/apps/api/node_modules ./apps/api/node_modules

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/libs ./libs

COPY apps/api/entrypoint.sh ./apps/api/
RUN chmod +x ./apps/api/entrypoint.sh

RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 3333

WORKDIR /app/apps/api

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3333/api/health || exit 1

ENTRYPOINT ["/app/apps/api/entrypoint.sh"]


