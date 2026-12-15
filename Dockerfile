# ── StockWay production image ─────────────────────────────────
# Build:  docker build -t stockway .
# Run:    docker run -d --name stockway --restart unless-stopped \
#           -p 3000:3000 -v stockway-data:/app/.data \
#           -e NUXT_PUBLIC_PUBLIC_APP_URL=https://appstock.uarea.in \
#           stockway
# ข้อมูลคลังเก็บใน volume "stockway-data" → ไม่หายเมื่อ rebuild/restart

# ── build ──
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

# ── runtime (slim, ไม่มี devDeps) ──
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build /app/.output ./.output
RUN mkdir -p /app/.data
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
