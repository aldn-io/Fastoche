# The game as a container: the Next.js standalone server on Node, no dev dependencies.
#   docker build -t fastoche .
#   docker run -p 3000:3000 fastoche        then http://localhost:3000
# No run-time configuration. Deployed to Kubernetes from deploy/ (see README.md).

FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules node_modules
COPY . .
# public/ is optional in Next.js; make sure the run stage has one to copy.
RUN mkdir -p public && npm run build

FROM node:24-slim AS run
WORKDIR /app
LABEL org.opencontainers.image.source=https://github.com/aldn-io/Fastoche
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static .next/static
COPY --from=build --chown=node:node /app/public public
USER node
EXPOSE 3000
# Which build this is, shown at /version: CI passes the image it pushes and its commit
# (.github/workflows/ci.yml). Last, so a new tag does not rebuild the layers above.
ARG APP_IMAGE=
ARG APP_COMMIT=
ENV APP_IMAGE=$APP_IMAGE APP_COMMIT=$APP_COMMIT
CMD ["node", "server.js"]
