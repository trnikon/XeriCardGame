# ---- Build stage: compile the Svelte client to static assets ----
FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci

# Build the client (static assets for the server to serve)
COPY tsconfig.base.json ./
COPY shared/src ./shared/src
COPY client ./client
RUN npm run build --workspace client

# ---- Runtime stage ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    CLIENT_DIST_PATH=/app/client/dist

# Production dependencies only
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev

# Server source + tsconfig + pre-built client
COPY tsconfig.base.json ./
COPY shared/src ./shared/src
COPY server/src ./server/src
COPY server/tsconfig.json ./server/tsconfig.json
COPY --from=build /app/client/dist ./client/dist

EXPOSE 3000
CMD ["npm", "run", "start", "--workspace", "server"]
