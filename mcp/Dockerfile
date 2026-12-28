FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY dlu.mjs tools.mjs server.mjs push.mjs ./
USER node
ENV PORT=3333
EXPOSE 3333
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3333/health || exit 1
CMD ["node", "server.mjs"]
