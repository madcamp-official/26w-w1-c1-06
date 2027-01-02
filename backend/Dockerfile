# 1단계: TypeScript를 JavaScript로 빌드합니다.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2단계: 실행에 필요한 것만 담습니다.
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY migrate.js ./
COPY drizzle ./drizzle
COPY --from=build /app/dist ./dist
USER node
# 마이그레이션이 실패하면 서버를 켜지 않습니다.
CMD ["sh", "-c", "node migrate.js && exec node dist/main.js"]
