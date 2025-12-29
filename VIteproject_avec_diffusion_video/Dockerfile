# Stage 1: Build
FROM node:20-alpine AS builder

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Copier et rendre exécutable le script de build
COPY build-docker.sh /app/build-docker.sh
RUN chmod +x /app/build-docker.sh

# Build the application avec le script qui ignore les erreurs TypeScript
RUN /app/build-docker.sh

# Stage 2: Production
FROM nginx:alpine

# Copy built files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 81
EXPOSE 81

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

