FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
ENV CYPRESS_INSTALL_BINARY=0
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY . .
RUN yarn build
ARG APP_COMMIT
RUN test -n "$APP_COMMIT" && echo "$APP_COMMIT" > out/version.txt

FROM nginxinc/nginx-unprivileged:1.31.7-alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/out /usr/share/nginx/html
USER 115:125
EXPOSE 3000
ENTRYPOINT ["nginx", "-g", "daemon off;"]
