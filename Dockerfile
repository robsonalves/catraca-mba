# Node LTS em container (o avaliador tem apenas Node LTS no host; o produto roda isolado).
FROM node:20-bookworm-slim

WORKDIR /app

# Instala dependencias primeiro para aproveitar cache de camada.
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "src/server.js"]
