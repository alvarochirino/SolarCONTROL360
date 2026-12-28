# Imagen única: el servidor entrega la API y la aplicación web. Railway la detecta y la construye sola.

FROM node:22-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
COPY compartido/package.json compartido/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY compartido compartido
COPY frontend frontend
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production TZ=America/La_Paz
COPY package.json package-lock.json ./
COPY compartido/package.json compartido/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev -w backend -w compartido && npm cache clean --force
COPY compartido compartido
COPY backend backend
COPY base-de-datos base-de-datos
COPY --from=web /app/frontend/dist frontend/dist
USER node
EXPOSE 3000
CMD ["node", "backend/src/servidor.js"]
