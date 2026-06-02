FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10 --activate

FROM base AS builder
WORKDIR /app
COPY pnpm-workspace.yaml package.json turbo.json ./
COPY packages/tsconfig ./packages/tsconfig
COPY packages/eslint-config ./packages/eslint-config
COPY apps/auth ./apps/auth
RUN pnpm install --no-frozen-lockfile --filter @todo-opentui/auth -r
RUN pnpm --filter @todo-opentui/auth build

FROM base AS runner
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY --from=builder /app/apps/auth/package.json ./apps/auth/package.json
COPY --from=builder /app/pnpm-lock.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/auth/node_modules ./apps/auth/node_modules
COPY --from=builder /app/apps/auth/dist ./apps/auth/dist

EXPOSE 3002
ENV PORT=3002
ENV OPENAUTH_PERSIST=/data/persist.json
WORKDIR /app/apps/auth
CMD ["node", "dist/issuer.js"]
