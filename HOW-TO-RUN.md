# How to run Starial Admin on this laptop

Everything runs on this laptop with its **own** PostgreSQL and MySQL databases.
Nothing connects to the live databases. The databases start **empty**.
## 0. USE YOUR OWN API KEYS 

## 1. Install Docker Desktop (one time)
Download from https://www.docker.com/products/docker-desktop/ and install it.
Open Docker Desktop and wait until it says **"Engine running"**.
(On Windows, accept the WSL 2 install if it asks, then restart.)

## 2. Start the app
- **Windows:** double-click `start-windows.bat`
- **Mac:** open Terminal in this folder and run `./start-mac.sh`

Or in a VS Code terminal opened in this folder:
```
docker compose -f docker-compose.local.yml up --build
```
The first start takes 5–10 minutes (downloads and builds). It is ready when you see
`Started StarialApplication` in the log.

Then open **http://localhost:5173**

## 3. Make yourself admin (one time)
1. In the app, sign up / log in once (Google or email).
2. In a **new** terminal in this folder, run (put your email in):
```
docker compose -f docker-compose.local.yml exec postgres psql -U starial -d starial -c "UPDATE customers SET role='ADMIN' WHERE email='you@example.com';"
```
3. Log out and log in again.

## Stop / reset
- Stop: press `Ctrl + C`, or run `docker compose -f docker-compose.local.yml down`
- Delete all local data and start fresh: `docker compose -f docker-compose.local.yml down -v`

## Local database details (if you want to open them in a DB tool)
| | Host | Port | Database | User | Password |
|---|---|---|---|---|---|
| PostgreSQL | localhost | 5433 | starial | starial | starial_pass |
| MySQL | localhost | 3307 | starial_local | starial_local | starial_local_pass |

## Troubleshooting
- **"port is already allocated"**: another program is using port 8080, 5173, 5433 or 3307. Close it, or change the left-hand number under `ports:` in `docker-compose.local.yml`.
- **Google login fails**: the Google OAuth client must allow `http://localhost:8080/login/oauth2/code/google`. Use email sign-up instead.
