@echo off
echo Starting Starial (local databases)... first run takes 5-10 minutes.
docker compose -f docker-compose.local.yml up --build
pause
