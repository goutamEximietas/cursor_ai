# Fetching the minified node image on alpine linux
FROM node:slim

# Setting up the work directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

RUN npm install

# Copy the rest of the application
COPY . .

# Ensure logs directory exists with proper permissions
RUN mkdir -p /app/logs && chmod -R 777 /app/logs

RUN npm run build

# Starting our application
CMD [ "npm" , "run" , "execute" ]

# Exposing server port
EXPOSE 5000