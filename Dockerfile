# El servidor de Avalon (la API). La web, ya compilada, la sirve el Nginx de hedwig.es.
FROM node:24-alpine AS compilar
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w backend --include-workspace-root=false --no-audit --no-fund
COPY backend backend
RUN npm run build -w backend

FROM node:24-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w backend --include-workspace-root=false --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=compilar /app/backend/dist backend/dist
COPY narracion/es-ES/frases.json narracion/es-ES/
COPY narracion/es-419/frases.json narracion/es-419/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["node", "backend/dist/main.js"]
