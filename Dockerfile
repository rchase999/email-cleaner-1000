# Multi-stage Dockerfile
FROM node:18-alpine AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package*.json ./
COPY client/package*.json ./client/
COPY server/package*.json ./server/
COPY shared/package*.json ./shared/
RUN npm ci

# Build frontend
FROM deps AS build-client
COPY client/ ./client/
COPY shared/ ./shared/
RUN cd client && npm run build

# Build backend
FROM deps AS build-server
COPY server/ ./server/
COPY shared/ ./shared/
RUN cd server && npm run build

# Production image
FROM node:18-alpine AS production
WORKDIR /app

COPY --from=build-server /app/server/dist ./server/dist
COPY --from=build-client /app/client/dist ./client/dist
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/server/node_modules ./server/node_modules
COPY package*.json ./
COPY server/package*.json ./server/

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server/dist/index.js"]
