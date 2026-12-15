FROM node:26.15.0-bookworm-slim AS build
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.30.9-alpine
RUN apk add --no-cache inotify-tools jq
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 docker/photo-galleries-entrypoint.sh /docker-entrypoint.d/40-photo-galleries.sh
COPY docker/tariff-values.jq src/data/tariffs-default.json /etc/divinedance/
COPY --from=build /app/dist/ /srv/divinedance/
