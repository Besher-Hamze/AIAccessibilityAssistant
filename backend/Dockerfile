# API image: NestJS + Prisma. All AI (chat, speech-to-text, voice) is OpenAI,
# so nothing else has to run next to it except PostgreSQL.
FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
# Not npm ci: a lock file written on Windows misses some Linux-only optional
# packages (npm/cli#4828); install still follows the locked versions.
RUN npm install --no-audit --no-fund
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build
# Runtime needs no dev tools, except the Prisma CLI for migrations.
RUN npm prune --omit=dev && npm install --no-save --omit=dev prisma@5.22.0

FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./
COPY assets ./assets
USER node
EXPOSE 3000
# Apply pending migrations on every start, then serve.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]
