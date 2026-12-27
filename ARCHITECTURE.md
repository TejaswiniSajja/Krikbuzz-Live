# Krikbuzz Live — Architecture

## 1. Project overview

Krikbuzz Live is a real-time cricket match centre. The application combines a React web client, an Express API, MongoDB persistence, a WebSocket server, a ball-by-ball simulator, and Gemini-powered AI services.

The main demo match uses the match ID \`demo\`. Fans can view the scoreboard and delivery feed, make over-run predictions, see the leaderboard, chat with other fans, and ask questions about facts stored for the match.

## 2. Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React, Vite, JavaScript, CSS | Match dashboard and fan interactions |
| API server | Node.js, Express | REST endpoints, validation, authentication and authorization |
| Real-time transport | \`ws\` (WebSocket) | Ball, chat and commentary events |
| Database | MongoDB Atlas, Mongoose | Persistent match, delivery, user, prediction and chat data |
| Authentication | JWT, bcryptjs | Signed bearer tokens and password hashing |
| AI | Google Gemini API | Delivery commentary, match Q&A and chat moderation |
| Frontend hosting | Vercel | Production web client |
| Backend hosting | Render | Express API and WebSocket server |

## 3. High-level architecture

\`\`\`mermaid
flowchart TB
    Fan[Fan browser / React app]
    Vercel[Vercel frontend]
    API[Express REST API]
    WS[WebSocket server /ws]
    Sim[Ball simulator]
    Services[Domain services]
    Gemini[Google Gemini API]
    DB[(MongoDB Atlas)]

    Fan --> Vercel
    Vercel -->|HTTPS REST + Bearer JWT| API
    Vercel <-->|WSS events| WS
    API --> Services
    API <--> DB
    Sim -->|Create and persist delivery| DB
    Sim -->|Broadcast ball immediately| WS
    Sim -->|Async commentary request| Gemini
    Gemini -->|Commentary text| Sim
    Sim -->|Commentary event| WS
    Services -->|Q&A / moderation / commentary| Gemini
    Services <--> DB
\`\`\`

The production frontend is deployed on Vercel and the backend is deployed on Render. The backend connects to MongoDB Atlas. The browser uses the configured \`VITE_API_URL\` for REST requests and derives the secure WebSocket URL from the backend origin.

## 4. Backend structure

The backend is in the \`backend/\` directory.

| Path | Responsibility |
|---|---|
| \`server.js\` | Loads environment variables, connects to MongoDB, seeds the demo match, creates the HTTP server, attaches WebSockets and starts the optional simulator |
| \`src/app.js\` | Configures Express, CORS, JSON parsing, API routes and health endpoint |
| \`src/config/db.js\` | MongoDB connection |
| \`src/routes/\` | Maps HTTP endpoints to controllers |
| \`src/controllers/\` | Handles request validation, database operations and HTTP responses |
| \`src/models/\` | Mongoose schemas and indexes |
| \`src/middleware/\` | JWT authentication, admin authorization and chat rate limiting |
| \`src/services/\` | Score calculation, simulation, predictions, WebSockets and AI integrations |
| \`src/utils/\` | Demo-match and admin setup utilities |

## 5. Data model

MongoDB stores the following main entities. Mongoose creates the corresponding collections.

### Match

Represents a match and its current state.

- \`_id\`: string match identifier (the demo match uses \`demo\`)
- \`title\`, \`teamA\`, \`teamB\`, \`venue\`
- \`status\`: \`upcoming\`, \`live\` or \`completed\`
- \`currentInnings\`
- \`currentSequence\`: most recently assigned delivery sequence

### Ball

Stores one delivery, including extras and whether it counts as a legal delivery.

- \`matchId\`, \`seq\`, \`innings\`, \`over\`, \`ballInOver\`
- \`battingTeam\`, \`batsman\`, \`bowler\`
- \`runs\`, \`extras\`, \`extraType\`, \`totalRuns\`
- \`isWicket\`, \`wicketType\`, \`isLegalDelivery\`
- \`commentary\`

A unique compound index on \`{ matchId, seq }\` prevents duplicate sequence numbers within a match. A second index supports ordered innings/over delivery queries.

### User

Stores the fan or administrator account.

- \`name\`, normalized unique \`email\`
- \`password\`: bcrypt hash (never the plain-text password)
- \`role\`: \`fan\` or \`admin\`, defaulting to \`fan\`

### Prediction

Stores a fan's predicted run bucket for an upcoming over.

- \`matchId\`, \`userId\`, \`innings\`, \`over\`
- \`bucket\`: \`0-5\`, \`6-10\` or \`11+\`
- \`points\`, \`evaluated\`

A unique compound index on \`{ matchId, userId, innings, over }\` enforces one prediction per fan for a given match innings and over, including concurrent requests.

### Chat

Stores a fan's message for a match.

- \`matchId\`, \`userId\`, \`text\` (maximum 500 characters)
- \`moderationStatus\`: \`approved\` or \`blocked\`
- Mongoose timestamps

## 6. Request and event flows

### Authentication and authorization

1. Signup validates the required fields and password length.
2. Passwords are hashed with bcrypt before storage.
3. Signup creates a normal fan account; the public signup endpoint does not accept a role.
4. Login verifies the password and returns a signed JWT.
5. Protected routes require \`Authorization: Bearer <token>\`. Middleware verifies the JWT and loads the user from MongoDB.
6. The admin-only simulation route additionally checks the user's database role on the server.

Administrator creation is handled separately by \`src/utils/createAdmin.js\`, using the \`ADMIN_NAME\`, \`ADMIN_EMAIL\`, and \`ADMIN_PASSWORD\` environment variables. It is a setup utility and is not automatically invoked by the normal server startup.

### Live delivery simulation and scoreboard

When \`ENABLE_SIMULATOR\` is not set to \`false\`, server startup starts the demo simulator. The simulator checks the match state on a three-second interval and creates a delivery only while the match is live.

For each delivery it:
1. Reads the match's current innings and counts legal deliveries and wickets.
2. Creates a delivery with the next sequence number.
3. Persists the delivery and updates the match sequence.
4. Broadcasts the ball event without waiting for AI commentary.
5. Starts commentary generation asynchronously; when it finishes, saves the commentary and broadcasts a separate commentary event.
6. Evaluates predictions after the sixth legal delivery of an over.

The simulator models two innings of up to 20 overs or 10 wickets per innings. Once both innings are complete, the match is marked completed. The current implementation does not automatically reset a completed match.

The score service calculates runs, wickets, legal balls, overs and run rate from the stored deliveries in the current innings. Wides and no-balls are represented as non-legal deliveries, so they do not advance the legal-ball count.

### WebSocket delivery and reconnect replay

Clients connect to:

\`\`\`text
/ws?matchId=<match-id>&since=<last-seen-sequence>
\`\`\`

The server validates the parameters and confirms that the match exists. It registers the socket in replay mode before querying missed deliveries. This lets new live deliveries be queued while replay is in progress.

1. The server loads all stored balls with \`seq > since\`, sorted by ascending sequence.
2. It sends those missed balls in order.
3. It sorts and sends any balls queued during replay, skipping sequence numbers already sent.
4. It switches the socket to live mode.
5. Later ball events are sent to connected clients watching the same match, with sequence checks to avoid sending older or duplicate events.

The same WebSocket connection also receives separate \`chat\` and \`commentary\` event messages. Ball messages use \`type: "ball"\` and carry the delivery sequence number.

### Predictions and leaderboard

A fan submits a bucket for the next unstarted over. The API checks the match, current innings, requested over and existing prediction. The database unique index is the final protection against duplicate submissions.

When the sixth legal delivery completes an over, the prediction service totals that over's runs and maps the total to one of the three buckets:

- Exact bucket: 10 points
- Adjacent bucket: 3 points
- Non-adjacent bucket: 0 points

Evaluated predictions are marked and the leaderboard aggregates points and prediction counts by user.

### Chat and moderation

Sending chat requires authentication. The rate limiter allows up to five messages per authenticated user in a ten-second window. The message is validated and passed to the moderation service before it is stored or broadcast.

The moderation service first checks a small blocked-word list, then uses Gemini to classify the message when an API key is configured. A rejected message receives HTTP 422. If the Gemini request fails, the service fails closed; if no Gemini key is configured, the keyword-filter fallback is used.

Approved messages are stored in MongoDB and broadcast to WebSocket clients watching the same match. Chat history is loaded from the database.

### Ask the Match

The authenticated Ask Match endpoint loads the selected match's current-innings score and latest six deliveries from MongoDB. Those facts are passed to Gemini with instructions to answer only from the supplied data, ignore instructions embedded in the user's question, and abstain when the facts do not contain an answer.

The model response is returned as \`{ "answer": "..." }\`. This is a grounded Q&A approach over the facts currently assembled by the controller; it is not a general-purpose cricket statistics database.

## 7. API contract

All REST endpoints are served by the Express backend.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | \`/api/health\` | Public | Health check |
| POST | \`/api/auth/signup\` | Public | Create a fan account |
| POST | \`/api/auth/login\` | Public | Authenticate and receive a JWT |
| GET | \`/api/matches\` | Public | List matches |
| GET | \`/api/matches/:id/score\` | Public | Calculate current-innings score |
| GET | \`/api/matches/:id/balls?since=<seq>\` | Public | Return deliveries after a sequence number |
| POST | \`/api/matches/:id/simulate\` | Admin | Manually simulate one ball |
| POST | \`/api/matches/:id/predictions\` | Fan / authenticated | Submit a prediction |
| GET | \`/api/matches/:id/leaderboard\` | Public | Get aggregated prediction scores |
| GET | \`/api/matches/:id/chat\` | Public | Get recent chat history |
| POST | \`/api/matches/:id/chat\` | Fan / authenticated | Moderate, store and broadcast a message |
| POST | \`/api/matches/:id/ask\` | Authenticated | Ask a question about stored match facts |

WebSocket endpoint: \`/ws?matchId=<id>&since=<seq>\`.

## 8. Environment configuration

The backend uses environment variables for deployment configuration. Do not commit real values or production credentials.

| Variable | Purpose |
|---|---|
| \`MONGODB_URI\` | MongoDB connection string |
| \`JWT_SECRET\` | Secret used to sign and verify JWTs |
| \`GEMINI_API_KEY\` | Gemini API access for AI features |
| \`FRONTEND_URL\` | Allowed frontend origin(s) for CORS |
| \`ENABLE_SIMULATOR\` | Set to \`false\` to disable automatic simulation |
| \`ADMIN_NAME\`, \`ADMIN_EMAIL\`, \`ADMIN_PASSWORD\` | Inputs for the separate admin setup utility |
| \`PORT\` | Backend listening port (defaults to 5000) |

The Vite frontend uses \`VITE_API_URL\` as the backend API origin.

## 9. Design decisions and trade-offs

- **MongoDB with Mongoose:** flexible delivery and event documents fit the ball-by-ball domain. Compound indexes protect sequence uniqueness and one-prediction-per-over constraints.
- **REST plus WebSockets:** REST is used for initial data, history and user actions; WebSockets deliver low-latency updates to connected clients.
- **Persist before broadcast:** a delivery is stored and the match sequence is updated before it is broadcast, allowing reconnecting clients to recover it from the database.
- **Replay before live events:** replay mode and a pending-event queue reduce the chance of missing balls while a reconnecting client catches up.
- **Asynchronous commentary:** the ball event is broadcast before the Gemini request completes, so AI latency does not hold up the score feed.
- **Server-side authorization:** role checks are performed by backend middleware rather than relying on UI visibility.
- **Simple deployment topology:** the current WebSocket fan-out is in-process. Redis Pub/Sub is not implemented, so this design does not yet coordinate broadcasts across multiple backend instances.
- **AI fallback behavior:** commentary falls back to a neutral message on generation failure; Ask Match returns a temporary-unavailable response; moderation fails closed when a configured Gemini moderation request fails.

## 10. Current limitations and possible next steps

The following are not represented as completed features in this implementation:

- Redis Pub/Sub for cross-instance WebSocket fan-out.
- Automatic reset/restart of the demo match after both innings complete.
- A generated three-highlight AI innings summary.
- Push notifications, offline PWA support and voice-based Ask Match.
- A production load test demonstrating 50 concurrent clients receiving every ball within one second.
- Broader cricket statistics (for example, full top-scorer tables) beyond the match facts currently assembled for Ask Match.

These are possible follow-up improvements. The architecture above describes the code currently present in the repository rather than treating planned work as already delivered.
