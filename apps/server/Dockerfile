# Build from the repository root, because the server depends on the shared
# workspace package:
#   docker build -f apps/server/Dockerfile -t realtime-collab-server .

# Build stage
FROM node:20-alpine AS builder

# Prisma needs OpenSSL to pick its query engine
RUN apk add --no-cache openssl

WORKDIR /app

# Install dependencies for the whole workspace (one lockfile at the root)
COPY package.json package-lock.json turbo.json ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci

# Copy sources and build shared first, then the server
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN npm run build -w @realtime-collab/shared && \
    npm run build -w @realtime-collab/server

# Production stage
FROM node:20-alpine AS runner

RUN apk add --no-cache openssl

WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 server

# Copy necessary files
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json packages/shared/
COPY --from=builder /app/packages/shared/dist packages/shared/dist
COPY --from=builder /app/apps/server/package.json apps/server/
COPY --from=builder /app/apps/server/dist apps/server/dist
COPY --from=builder /app/apps/server/prisma apps/server/prisma

# Switch to non-root user
USER server

WORKDIR /app/apps/server

EXPOSE 3001

# Sync the schema (the project uses `prisma db push`, it has no migrations)
# and start the server
CMD ["sh", "-c", "npx prisma db push --skip-generate && node dist/index.js"]
