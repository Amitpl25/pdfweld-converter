# PDFWeld converter — Node + headless LibreOffice
FROM node:20-bookworm-slim

# LibreOffice (writer/impress/calc) + good base fonts for fidelity
RUN apt-get update && apt-get install -y --no-install-recommends \
      libreoffice-writer \
      libreoffice-impress \
      libreoffice-calc \
      fonts-liberation \
      fonts-dejavu \
      fontconfig \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./

ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
