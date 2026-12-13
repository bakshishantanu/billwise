# syntax=docker/dockerfile:1

# ---- manifests: what npm needs to install the workspaces ----
FROM node:24-alpine AS manifests
WORKDIR /app
ENV MONGOMS_DISABLE_POSTINSTALL=1
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
COPY e2e/package.json e2e/

# ---- build: install everything and build the client ----
FROM manifests AS build
RUN npm ci
COPY client client
RUN npm run build -w client

# ---- runtime: server production dependencies + built client ----
FROM manifests AS runtime
ENV NODE_ENV=production
RUN npm ci --omit=dev -w server && npm cache clean --force
COPY server/src server/src
# The demo data, and start.sh, which loads it on first start (docker-compose.yml, render.yaml).
COPY server/seed server/seed
COPY data data
COPY --from=build /app/client/dist client/dist
USER node
EXPOSE 4000
CMD ["node", "server/src/server.js"]
