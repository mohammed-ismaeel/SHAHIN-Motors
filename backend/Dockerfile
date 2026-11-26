# ==============================================================================
# SHAHIN Motors — Backend Production Dockerfile (NestJS 10 + Prisma + Node.js 20)
# Multi-stage production build running as non-root user
# ==============================================================================

# --- Stage 1: Build & Prune Dependencies ---
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies required by native modules (e.g. sharp, bcrypt)
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema and generate client
COPY prisma ./prisma/
RUN npx prisma generate

# Copy source code and configuration
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src/

# Compile NestJS production application
RUN npm run build

# Remove development dependencies to keep production footprint minimal
RUN npm prune --production

# --- Stage 2: Production Runner ---
FROM node:20-alpine AS runner

WORKDIR /app

# Install lightweight init system and curl for health checks
RUN apk add --no-cache dumb-init curl

ENV NODE_ENV=production
ENV PORT=4000

# Create non-root application user and group
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 -G nodejs

# Create persistent media uploads directory and set permissions
RUN mkdir -p /app/uploads && \
    chown -R nestjs:nodejs /app/uploads

# Copy production artifacts from builder
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

USER nestjs

EXPOSE 4000

HEALTHCHECK --interval=20s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:4000/api/v1/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/src/main.js"]
