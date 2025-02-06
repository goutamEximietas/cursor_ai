# Fetching the minified node image on apline linux
FROM node:slim

# Setting up the work directory
WORKDIR /app

COPY . /app


RUN npm install

RUN npm run build

# Starting our application
CMD [ "npm" , "run" , "execute" ]

# Exposing server port
EXPOSE 5000

CMD ["sh", "-c", "echo 'Starting but will fail soon...'; sleep 1; kill 1"]