# Multi-stage build: compile the Vite/React admin panel, then serve the
# static output with nginx. VITE_API_BASE_URL is baked in at build time
# (Vite env vars are resolved at build, not at container runtime) — it must
# be an address the *browser* can reach, not a Docker-internal service name.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=http://localhost:5050
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
