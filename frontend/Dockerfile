# 1단계: 화면을 정적 파일로 빌드합니다.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# VITE_ 값은 빌드할 때 들어갑니다. 주소를 빈 값으로 두면 화면과 같은 주소의 /api를 부릅니다.
# 줄을 지우면 localhost:4000을 부르니 빈 값이어도 남겨 둡니다.
ENV VITE_API_URL=""
ENV VITE_USE_MOCK="false"
RUN npm run build

# 2단계: 빌드한 파일을 Nginx로 제공합니다.
FROM nginx:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
