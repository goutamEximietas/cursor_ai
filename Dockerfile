# Fetching the minified node image on alpine linux
FROM node:20.10.0-slim

# Setting up the work directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

RUN npm install

# Copy the rest of the application
COPY . .

# Ensure logs directory exists with proper permissions
RUN mkdir -p /logs && chmod -R 777 /logs

RUN npm run build

# Starting our application
CMD [ "npm" , "run" , "execute" ]

# Exposing server port
EXPOSE 5000