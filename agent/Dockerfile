# Standalone LiveKit Agents worker - built and run independently of the
# Next.js app's own deployment. Used by `lk agent create` / `lk agent deploy`
# for LiveKit Cloud's managed agent hosting (see README.md).

FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY --from=build /app/dist ./dist

CMD ["node", "dist/agent.js", "start"]
