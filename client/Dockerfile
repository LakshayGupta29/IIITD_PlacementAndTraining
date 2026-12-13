FROM node:24-bookworm-slim AS build
WORKDIR /client
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY public ./public
COPY index.html vite.config.js ./
RUN npm run build
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /client/dist/ /usr/share/nginx/html/
