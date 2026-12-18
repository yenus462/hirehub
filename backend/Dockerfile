# Backend image: Express API with Prisma. Build from the backend folder:  docker build -t hirehub-backend .

# ---------- Base: Node 24 plus what Prisma needs ----------
FROM node:24-bookworm-slim AS base
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---------- Dependencies: exact versions from the lock file, no dev tools, Prisma client generated ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY prisma ./prisma
# Generating the client needs no real database. This address is only a placeholder.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

# ---------- Runtime: only what is needed to run ----------
FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=5000

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node prisma ./prisma
COPY --chown=node:node src ./src

# The app never runs as root
USER node
EXPOSE 5000

# Ready when the API answers. (The database is checked separately by Compose.)
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "src/server.js"]