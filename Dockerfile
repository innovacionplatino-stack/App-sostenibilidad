FROM python:3.12-alpine AS builder
WORKDIR /build
COPY build.py .
COPY dist dist
RUN python build.py
FROM oven/bun:1.3.14
WORKDIR /srv
COPY --from=builder /build/app.html .
COPY server.ts login.html work.html portal.html welcome.html comunas.json ./
COPY dist/report.js ./dist/report.js
CMD ["bun","server.ts"]
