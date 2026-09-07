# Build context: the backend/ directory.
FROM node:22-slim AS deps
WORKDIR /app
# build tools so native deps (bcrypt) compile if no prebuilt binary matches
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts

RUN mkdir -p uploads && chown node:node uploads
USER node

EXPOSE 5000
CMD ["node", "src/server.js"]
