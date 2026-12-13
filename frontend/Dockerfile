# Frontend Dockerfile - Multi-stage build

# Stage 1: Build the React application with the same Node release as CI and
# the backend's embedded provider-panel build. The bundle is
# platform-independent, so it builds on the build host's own platform.
FROM --platform=$BUILDPLATFORM node:24.22.0-alpine AS builder

WORKDIR /app

# Dependencies first; the npm cache mount keeps downloaded tarballs between
# builds when the lockfile changes.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --include=dev --prefer-offline --no-audit --fund=false

# Only the files `npm run build` reads. Copying the whole context would let an
# nginx config, lint config or README edit rerun the full build.
COPY index.html panel.html components.json postcss.config.js tailwind.config.js \
     tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY src ./src

# The build args reach `npm run build` as environment variables, where
# vite.config.ts bakes them into the bundle for the About dialog and bug
# reports. They come after the source copy so a new revision does not
# invalidate the dependency layer.
ARG PRISM_RELEASE=development
ARG PRISM_REVISION=unknown
ARG PRISM_BUILD_DATE=unknown
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
ARG PRISM_RELEASE=development
ARG PRISM_REVISION=unknown
ARG PRISM_BUILD_DATE=unknown
LABEL org.opencontainers.image.title="KiCAD Prism frontend" \
    org.opencontainers.image.version="${PRISM_RELEASE}" \
    org.opencontainers.image.revision="${PRISM_REVISION}" \
    org.opencontainers.image.created="${PRISM_BUILD_DATE}" \
    org.opencontainers.image.source="https://github.com/krishna-swaroop/KiCAD-Prism" \
    org.opencontainers.image.licenses="Apache-2.0"

# Copy built assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config for SPA routing and API proxy.
# Map lives in a separate conf.d file (http context) so $prism_forwarded_proto
# can prefer the outer X-Forwarded-Proto over the internal HTTP $scheme.
COPY nginx-forwarded-map.conf /etc/nginx/conf.d/00-forwarded-map.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=10 \
    CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
