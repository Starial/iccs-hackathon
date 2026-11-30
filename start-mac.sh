#!/bin/bash
cd "$(dirname "$0")"
echo "Starting Starial (local databases)... first run takes 5-10 minutes."
docker compose -f docker-compose.local.yml up --build
