FROM node:24.22.1-bookworm-slim AS rag
WORKDIR /app
COPY src ./src
COPY server/index.ts server/rag-service.ts server/public-law.json ./server/
COPY package.json ./
ENV VV_RAG_HOST=0.0.0.0 VV_RAG_PORT=8080
USER node
CMD ["node","server/rag-service.ts"]

FROM node:24.22.1-bookworm-slim AS mcp
WORKDIR /app
COPY mcp/package.json mcp/package-lock.json ./mcp/
RUN npm ci --prefix mcp --omit=dev --ignore-scripts
COPY mcp/*.mjs ./mcp/
COPY src ./src
COPY server/request-evidence.ts server/index.ts ./server/
COPY package.json ./
ENV NODE_ENV=production VV_MCP_HOST=0.0.0.0 VV_MCP_PORT=8081
USER node
CMD ["node", "mcp/start.mjs"]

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
ARG NEXT_PUBLIC_RELEASE_RUN
RUN VV_CONTAINER=1 npm run build:hosted

FROM node:24.22.1-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/cloud/.next/standalone ./
COPY --from=build /app/cloud/.next/static ./cloud/.next/static
USER node
EXPOSE 3000
CMD ["node", "cloud/server.js"]
