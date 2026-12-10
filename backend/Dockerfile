FROM node:24-alpine AS builder
WORKDIR /app

RUN apk add --no-cache openssl && npm install -g pnpm@12.16.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm exec prisma generate --config prisma7.config.ts && pnpm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PATH=/app/node_modules/.bin:$PATH

RUN apk add --no-cache openssl

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma7.config.ts ./
# Корневой сертификат Минцифры для запросов к GigaChat (см. src/common/extra-ca.ts)
COPY --from=builder /app/certs ./certs
# Сиды импортируют сгенерированный клиент из src/generated
COPY --from=builder /app/src/generated ./src/generated

EXPOSE 3000

CMD ["sh", "-c", "prisma migrate deploy --config prisma7.config.ts && node dist/main.js"]
