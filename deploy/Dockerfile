# 多阶段构建：Node 编译 Vite 纯静态产物 -> Caddy 极轻量托管（容器内存占用 < 60MB）
FROM node:22-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM caddy:2-alpine
COPY --from=builder /app/dist /srv/dist
COPY deploy/Caddyfile /etc/caddy/Caddyfile
EXPOSE 80 443
