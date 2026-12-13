FROM node:26-alpine

ENV NODE_ENV=production PORT=8080
WORKDIR /app

COPY package.json ./
COPY src ./src

USER node
EXPOSE 8080
CMD ["npm", "start"]
