# MESS MANAGER Backend — Production Container (Google Cloud Run)
# Runtime: Node.js 22 + Express + Drizzle ORM + Cloud SQL PostgreSQL 18.7 (Unix Socket)
# Note: Repository uses bun.lock (no package-lock.json) and tsx is declared in devDependencies,
# so we run `npm install --no-audit --no-fund` and execute the bundled `./node_modules/.bin/tsx`.

FROM node:22-slim AS runtime

ENV NODE_ENV=production \
    PORT=8080 \
    XDG_CACHE_HOME=/tmp/.cache

WORKDIR /app

# Install dependencies declared in package.json (no dev/test secrets copied)
COPY package.json ./
RUN npm install --no-audit --no-fund && npm cache clean --force

# Copy backend entry point, TypeScript config, public Firebase project ID config, and source
# (NEVER copy .env* files, service account keys, or frontend build artifacts)
COPY tsconfig.json firebase-applet-config.json server.ts ./
COPY src ./src

# Run as non-root user for hardened container security
RUN chown -R node:node /app
USER node

EXPOSE 8080

# Cloud Run manages startup/liveness probes via deploy/cloudrun-service.yaml
CMD ["./node_modules/.bin/tsx", "server.ts"]
