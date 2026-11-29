FROM node:24.22.1-bookworm-slim AS rag
WORKDIR /app
COPY src ./src
COPY server/index.ts server/rag-service.ts server/public-law.json ./server/
COPY package.json ./
ENV VV_RAG_HOST=0.0.0.0 VV_RAG_PORT=8080
USER node
CMD ["node","server/rag-service.ts"]

FROM node:24.22.1-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json ./
COPY app ./app
COPY components ./components
COPY src ./src
COPY server ./server
COPY cloud ./cloud
RUN npm run build:hosted && npm prune --omit=dev --ignore-scripts

FROM node:24.22.1-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/cloud/.next ./cloud/.next
COPY --from=build /app/cloud/next.config.mjs ./cloud/next.config.mjs
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "cloud", "--hostname", "0.0.0.0", "--port", "3000"]
