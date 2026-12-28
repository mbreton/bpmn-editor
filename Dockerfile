# ---- build : dépendances + bundle web ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.js ./
COPY web ./web
COPY shared ./shared
RUN npm run build && npm prune --omit=dev

# ---- exécution ----
FROM node:22-alpine
RUN apk upgrade --no-cache && apk add --no-cache git openssh-client
# npm/npx/corepack ne servent qu'au build : on les retire de l'image d'exécution,
# leurs dépendances embarquées (pacote, sigstore, brace-expansion...) étant remontées par Trivy.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
        /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server ./server
COPY shared ./shared
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000
# commit déployé, affiché par /healthz (Coolify fournit SOURCE_COMMIT, voir docker-compose.yml) ;
# déclaré en dernier pour ne pas invalider le cache des couches précédentes à chaque commit
ARG SOURCE_COMMIT=
ENV SOURCE_COMMIT=${SOURCE_COMMIT}
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "server/index.js"]
