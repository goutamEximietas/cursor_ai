# Fetching the minified node image on apline linux
FROM node:slim

# Setting up the work directory
WORKDIR /app

COPY . /app


RUN npm install

RUN npm run build

# Starting our application
CMD [ "npm" , "run" , "migrate:up" ]
CMD [ "npm", "start" ]

# Exposing server port
EXPOSE 5000