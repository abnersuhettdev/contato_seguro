FROM node:22-slim

WORKDIR /app

# Prisma requires OpenSSL to run the query engine on Debian/slim images
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copia apenas os arquivos de dependência primeiro (melhor cache de camadas)
COPY package*.json ./
COPY tsconfig.json ./
COPY prisma ./prisma/

RUN npm ci

# Copia o código-fonte e compila
COPY src ./src

RUN npx prisma generate
RUN npm run build

EXPOSE 3000

# Na inicialização do container: aplica migrations pendentes e sobe o servidor
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
