FROM node:18-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --no-frozen-lockfile

# Copy source code, excluding node_modules
COPY . .
RUN rm -rf node_modules/.cache

EXPOSE 3000

CMD ["pnpm", "dev"]