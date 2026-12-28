# Build: install, test-free bundle. CI has already run the checks.
FROM node:24-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps ./apps
RUN npm ci --no-fund --no-audit && npm run build

# Run: just the bundle and the knowledge corpus, as a non-root user.
FROM node:24-slim
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    KNOWLEDGE_DIR=/app/corpus \
    AUTH_MODE=oauth
WORKDIR /app
COPY --from=build /src/apps/api/dist ./
USER node
EXPOSE 8080
CMD ["node", "main.js"]
