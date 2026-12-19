# Frontend image: React (Vite) built once, served by Nginx.
# Build from the frontend folder:  docker build --build-arg VITE_API_URL=http://localhost:5000/api -t hirehub-frontend .

# ---------- Build the site ----------
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Vite reads this at build time and writes it into the JavaScript files
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# The Content-Security-Policy must allow the API address this build talks to.
# "http://localhost:5000/api" becomes "http://localhost:5000".
RUN API_ORIGIN=$(echo "$VITE_API_URL" | sed -E 's#^(https?://[^/]+).*#\1#') \
 && sed -i "s#__API_ORIGIN__#${API_ORIGIN}#g" nginx.conf

# ---------- Serve the finished files ----------
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
COPY --from=build /app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# This image runs as the "nginx" user and listens on 8080
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/healthz"]