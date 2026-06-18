FROM node:20-alpine AS deps
ARG PNPM_VERSION=9.14.2
ARG NODE_ENV=production
RUN apk add --no-cache libc6-compat openssl postgresql-client
WORKDIR /app

RUN npm install -g pnpm@${PNPM_VERSION}

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/agents/package.json ./apps/agents/
COPY libs/shared/package.json ./libs/shared/

ENV NODE_ENV=development
RUN pnpm install --frozen-lockfile

FROM node:20-alpine AS builder
ARG PNPM_VERSION=9.14.2
ARG NODE_ENV=production
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

RUN npm install -g pnpm@${PNPM_VERSION}

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/agents/node_modules ./apps/agents/node_modules

COPY . .

WORKDIR /app/apps/agents
ENV NODE_ENV=$NODE_ENV
RUN pnpm build

FROM node:20-alpine AS prod-deps
ARG PNPM_VERSION=9.14.2
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

RUN npm install -g pnpm@${PNPM_VERSION}

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/agents/package.json ./apps/agents/
COPY libs/shared/package.json ./libs/shared/

ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --prod

FROM node:20-alpine AS runner
ARG NODE_ENV=production
RUN apk add --no-cache libc6-compat openssl postgresql-client
WORKDIR /app

ENV NODE_ENV=$NODE_ENV

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/agents/node_modules ./apps/agents/node_modules

COPY --from=builder /app/apps/agents/dist ./apps/agents/dist
COPY --from=builder /app/libs ./libs

RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 3344

WORKDIR /app/apps/agents

CMD ["node", "dist/apps/agents/src/main.js"]


