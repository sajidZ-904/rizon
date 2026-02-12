FROM golang:1.22-alpine AS build

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -o /out/server .

FROM alpine:3.20

RUN adduser -D -H -s /sbin/nologin appuser
WORKDIR /app
COPY --from=build /out/server /app/server

EXPOSE 8080
USER appuser

ENTRYPOINT ["/app/server"]

