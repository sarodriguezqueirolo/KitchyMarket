FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts && chown -R node:node /app/node_modules
COPY . .
EXPOSE 5173
USER node
CMD ["npm", "run", "dev", "--", "--host"]