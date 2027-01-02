FROM hexpm/elixir:1.17.3-erlang-27.1.2-alpine-3.20.3 AS build
WORKDIR /app
ENV MIX_ENV=prod
RUN mix local.hex --force && mix local.rebar --force
COPY mix.exs mix.lock ./
RUN mix deps.get --only prod --check-locked && mix deps.compile
COPY lib ./lib
RUN mix compile && mix release

FROM alpine:3.20.3 AS app
RUN apk add --no-cache libstdc++ openssl ncurses-libs
WORKDIR /app
ENV MIX_ENV=prod PORT=4000
COPY --from=build /app/_build/prod/rel/swink_api ./
EXPOSE 4000
CMD ["/app/bin/swink_api", "start"]
