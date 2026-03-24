FROM node:20-bookworm-slim AS img

WORKDIR /application

FROM img AS dependencies

COPY package*.json /application/

RUN npm ci

FROM dependencies AS code

COPY . .

FROM code AS build

RUN npm run build

## DEV IMAGE
FROM img AS dev

RUN echo "dev img"

## TESTING IMAGE
FROM code AS testing

RUN echo "testing img"

FROM code AS prerelease

RUN npm ci --only=production
COPY --from=build /application/dist/ /application/dist/

## MAIN
FROM img

WORKDIR /application

COPY --from=prerelease /application/node_modules/ /application/node_modules/
COPY --from=prerelease /application/dist/ /application/dist/
COPY --from=prerelease /application/package.json /application/

RUN mkdir -p /application/uploads && \
    chown -R www-data:www-data /application

USER www-data

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
CMD node -e "require('http').get('http://127.0.0.1:3000/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "dist/server.js"]
