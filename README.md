# Krikbuzz Live 🏏

A real-time cricket match centre built with React, Node.js, Express, MongoDB and WebSockets. Follow a ball-by-ball feed, view the live scoreboard, predict runs for upcoming overs, chat with other fans, and ask AI questions about stored match data.

## Live Demo

- **Frontend:** https://krikbuzz-live-nu-ecru.vercel.app/
- **Backend health:** https://krikbuzz-live-jd82.onrender.com/api/health
- **GitHub:** https://github.com/TejaswiniSajja/Krikbuzz-Live

The deployed demo currently uses the match ID `demo`. The backend's free hosting tier may take some time to wake after inactivity. The simulator only generates deliveries while the match is marked live; a completed demo match is not automatically reset.

## Features

- **Authentication:** Fan signup and login using bcrypt password hashing and JWT-based authentication.
- **Role-based authorization:** Fan accounts are created through public signup; administrator-only simulation actions are protected by backend role checks.
- **Scoreboard and delivery history:** Match score, wickets, overs and run rate are calculated from stored deliveries. Only legal deliveries advance the over count.
- **Realtime updates:** WebSocket events deliver balls, chat messages and AI commentary. Reconnecting clients provide their last-seen sequence so missed deliveries can be replayed in order.
- **Over predictions:** Fans choose one of three run buckets for the next unstarted over: `0-5`, `6-10`, or `11+`. Exact predictions earn 10 points, adjacent predictions earn 3, and other predictions earn 0.
- **Leaderboard:** Aggregates prediction points by fan.
- **Fan chat:** Authenticated chat with a five-message-per-ten-second rate limit and message moderation. Rejected messages return HTTP 422.
- **Ask the Match:** Gemini-powered answers are grounded in the match facts supplied by the backend; the assistant is instructed to abstain when the stored data does not contain an answer.
- **AI commentary:** Commentary generation runs asynchronously so the ball event does not wait for the AI response.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Realtime | WebSocket (`ws`) |
| Authentication | JWT, bcryptjs |
| AI | Google Gemini API |
| Frontend deployment | Vercel |
| Backend deployment | Render |

## Repository Structure

```text
Krikbuzz-Live/
├── frontend/                 # React + Vite application
│   └── src/
│       ├── components/       # UI components (where applicable)
│       ├── services/         # API client
│       ├── App.jsx
│       └── App.css
├── backend/                  # Express API and WebSocket server
│   ├── src/
│   │   ├── config/           # Database configuration
│   │   ├── controllers/      # Request handlers
│   │   ├── middleware/       # Authentication, roles, rate limiting
│   │   ├── models/           # Mongoose models
│   │   ├── routes/           # REST routes
│   │   ├── services/         # Score, simulation, WebSocket and AI logic
│   │   └── utils/            # Setup utilities
│   ├── server.js
│   └── package.json
├── ARCHITECTURE.md
└── README.md
```

## Run Locally

### Prerequisites

- Node.js (LTS recommended) and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- A Google Gemini API key for Gemini-powered features

### 1. Clone the repository

```bash
git clone https://github.com/TejaswiniSajja/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
FRONTEND_URL=http://localhost:5173
ENABLE_SIMULATOR=true

# Optional: used only by the separate admin setup utility
ADMIN_NAME=Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=use_a_strong_unique_password
```

Do not commit the `.env` file or share its values. Use your own credentials and keep production secrets in your hosting provider's environment-variable settings.

Start the backend:

```bash
npm start
```

The API runs on `http://localhost:5000` by default. Check `http://localhost:5000/api/health` for the health response.

### 3. Configure and run the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### 4. Optional administrator setup

Administrator creation is a separate setup utility and is not run automatically when the backend starts. To create or promote an administrator, configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the backend environment, then run the admin setup script from the `backend/` directory:

```bash
node src/utils/createAdmin.js
```

Use a strong, unique password. Do not expose the administrator credentials. Public signup always creates a fan account; it does not allow a caller to choose the admin role.

## API Overview

All REST endpoints are served by the backend. Protected endpoints require a JWT in the `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Backend health check |
| POST | `/api/auth/signup` | Public | Register a fan |
| POST | `/api/auth/login` | Public | Log in and receive a token |
| GET | `/api/matches` | Public | List matches |
| GET | `/api/matches/:id/score` | Public | Get the current-innings score |
| GET | `/api/matches/:id/balls?since=<seq>` | Public | Get deliveries after a sequence number |
| POST | `/api/matches/:id/simulate` | Admin | Simulate one delivery |
| POST | `/api/matches/:id/predictions` | Authenticated | Submit an over prediction |
| GET | `/api/matches/:id/leaderboard` | Public | Get prediction leaderboard |
| GET | `/api/matches/:id/chat` | Public | Get recent chat history |
| POST | `/api/matches/:id/chat` | Authenticated | Submit a moderated chat message |
| POST | `/api/matches/:id/ask` | Authenticated | Ask about stored match facts |

### WebSocket

Connect to:

```text
ws://localhost:5000/ws?matchId=demo&since=0
```

Use `wss://` for the deployed HTTPS backend. The `since` parameter is the last delivery sequence received by the client. The server replays later stored deliveries in sequence order before continuing with live events.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the system diagram, data models, request/event flows, API details, environment configuration, design decisions and known limitations.

## Current Scope and Limitations

- The demo simulator creates deliveries only while the match is live. A completed match is not automatically reset.
- WebSocket fan-out currently runs in the backend process. Redis Pub/Sub for multi-instance coordination is not implemented.
- A generated AI innings-summary feature is not currently included.
- Push notifications, offline PWA support and voice-based Ask Match are not currently included.
- A production load test demonstrating 50 concurrent clients receiving every ball within one second has not been established.
- Ask the Match can answer only from the match facts assembled by the backend; it is not connected to a comprehensive cricket statistics provider.

## Security Notes

- Keep MongoDB credentials, JWT secrets, Gemini API keys and administrator credentials out of source control.
- Use HTTPS/WSS in production.
- Configure `FRONTEND_URL` with the permitted frontend origin(s).
- Public signup creates fan accounts only. Admin privileges must be assigned through the separate trusted setup process.
