# Multi-stage build for optimized production image
FROM node:20-alpine as builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build && npm prune --omit=dev

# Production stage
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

# Copy runtime files
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY server ./server

ENV PORT=3200
EXPOSE 3200

CMD ["node", "server/index.js"]