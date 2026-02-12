# React Native + Go + MongoDB (Rizon)

## What’s Included

- Mobile app: Expo (React Native)
- Backend API: Go
- Database: MongoDB

## Prerequisites

### Docker workflow (recommended)

- Docker Desktop (Windows/macOS) or Docker Engine + Docker Compose plugin (Linux)
- Expo Go app installed on your phone (Android/iOS)

### Local (non-Docker) workflow

- Go 1.22+
- Node.js 20+
- MongoDB running locally (or Atlas)
- Expo Go app installed on your phone (Android/iOS)

## Run with Docker (Windows / macOS / Linux)

This runs:
- MongoDB (`27017`)
- Go backend (`8080`)
- Expo dev server / Metro (`19000-19002`, `8081`)

### 1) Set `LAN_HOST`

This must be your computer’s LAN IP so your phone can reach Metro (QR) and the backend.

- Windows (PowerShell):

```powershell
$env:LAN_HOST="192.168.1.50"
docker compose up -d --build
docker logs -f rizon-frontend-mobile
```

- macOS / Linux (bash/zsh):

```bash
export LAN_HOST="192.168.1.50"
docker compose up -d --build
docker logs -f rizon-frontend-mobile
```

Scan the QR code shown in the `rizon-frontend-mobile` logs with Expo Go.

### 2) Useful URLs

- Backend health: `http://localhost:8080/health`
- Expo dev server: `http://localhost:19002`

### 3) Stop containers

- `docker compose down`

### Optional: Web build (not required for mobile)

- `docker compose --profile web up -d --build`
- Web: `http://localhost:3000`

## Run locally (Windows / macOS / Linux)

### 1) Start MongoDB

- Local MongoDB: ensure `mongodb://localhost:27017` is reachable
- Or MongoDB Atlas: update `backend/.env` `MONGODB_URI` to your Atlas URI

### 2) Start backend

- Windows (PowerShell):

```powershell
cd backend
go run .
```

- macOS / Linux (bash/zsh):

```bash
cd backend
go run .
```

Backend health: `http://localhost:8080/health`

### 3) Start Expo dev server

- Windows (PowerShell):

```powershell
cd frontend
npm install
npm run start:tunnel
```

- macOS / Linux (bash/zsh):

```bash
cd frontend
npm install
npm run start:tunnel
```

Scan the QR code in the terminal with Expo Go.

## Notes for Physical Devices

- A phone cannot reach your laptop via `localhost`.
- If you run backend on your host machine, set `frontend/.env`:
  - `EXPO_PUBLIC_API_BASE_URL=http://<your-computer-lan-ip>:8080`
- If you use Docker for backend, the backend is still reachable from your phone via:
  - `http://<your-computer-lan-ip>:8080`
