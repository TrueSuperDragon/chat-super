FROM node:22-bookworm-slim

WORKDIR /app

RUN corepack enable

COPY . .

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @chat/server prisma:generate
RUN pnpm --filter @chat/server build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["sh", "-c", "pnpm --filter @chat/server prisma:migrate:deploy && node apps/server/dist/main.js"]
