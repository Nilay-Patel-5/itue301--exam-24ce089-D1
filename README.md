# SwiftParcel — Courier Booking & Tracking System

Full-stack MERN web platform built for **ITUE301: Advanced Web Development Frameworks** (Open-Book Practical Examination — Set A).

## Project Structure

```
├── frontend/                  # React + Vite SPA
│   ├── src/
│   │   ├── api/client.js      # Fetch API wrapper using VITE_API_URL
│   │   ├── components/        # NavBar, ParcelCard, ProtectedRoute
│   │   ├── context/           # AuthContext (customer, token, role, login, logout)
│   │   └── pages/             # LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy)
│   └── .env.example
├── backend/                   # Node.js + Express REST API (/api/v1)
│   ├── events/                # parcelEvents.js (EventEmitter singleton)
│   ├── listeners/             # notificationListener.js (async SMS simulation)
│   ├── middleware/            # requestLogger, authGuard, authorize, validateParcel, 404, errorHandler
│   ├── models/                # Customer, Hub, Parcel (Mongoose schemas)
│   ├── routes/                # authRoutes, hubRoutes, parcelRoutes
│   ├── utils/                 # cache.js (node-cache, 60s TTL)
│   ├── seed.js                # Seeds 4 hubs (1 non-operational) + demo accounts
│   ├── server.js              # Entry point (node server.js / npm start)
│   └── .env.example
└── README.md
```

---

## MongoDB Atlas Setup Steps

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) and add a database user with read/write permissions.
2. Under **Network Access**, whitelist your current IP address (or `0.0.0.0/0` for exam/lab testing).
3. Copy the MongoDB connection string (including the database name, e.g. `.../swiftparcel?retryWrites=true&w=majority`).
4. Paste it into `backend/.env` as `MONGO_URI`.
5. Run the seed script once to populate 4 hubs (including 1 with `isOperational: false`) and demo accounts:
   ```bash
   cd backend
   npm run seed
   ```
   - Demo Customer: `customer@swiftparcel.com` / `Customer@123`
   - Demo Agent: `agent@swiftparcel.com` / `Agent@123` *(role `'agent'` set directly in MongoDB)*

---

## Run Instructions

### 1. Backend
```bash
cd backend
cp .env.example .env          # Fill in MONGO_URI, JWT_SECRET, PORT=5000
npm install
node server.js                # or: npm start
```
The API runs on `http://localhost:5000` with base prefix `/api/v1`.

### 2. Frontend
```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev
```
The React app runs on `http://localhost:5173`.

---

## Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model. It uses dedicated resource-oriented URIs (`/api/v1/auth/...`, `/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`) with proper HTTP verbs (`GET`, `POST`, `PATCH`) and semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing HATEOAS hypermedia links (Level 3).

---

## Lazy Loading Bundle-Size Comparison (Task 2)

Measured from `npm run build` (`vite build`):

| Build Stage | Main JS Bundle (`index-*.js`) | Gzipped Size | Separate Chunks Emitted |
| --- | --- | --- | --- |
| Before Lazy Loading (Static Import) | `267.61 kB` (`index-BKfPwZb8.js`) | `84.59 kB` | None |
| After Lazy Loading (`React.lazy` + `Suspense`) | `272.12 kB` (`index-UJP1ZamZ.js`)* | `86.11 kB` | `AgentPanel-BylnF6WH.js` (`3.43 kB` / `1.40 kB` gzip) |

*\*Note: The post-lazy build also includes the Task 2 API client (`api/client.js`) and fetch integration added alongside `React.lazy`, while `AgentPanel` is split out into its own on-demand chunk loaded only when `/agent` is opened.*

---

## Cache Response-Time Evidence (Task 5b)

Measured in Postman for `GET /api/v1/hubs` (`node-cache`, 60s TTL, `X-Cache` header):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | _[Record in Postman]_ | _[Record in Postman]_ |
| Run 2 | _[Record in Postman]_ | _[Record in Postman]_ |
| Run 3 | _[Record in Postman]_ | _[Record in Postman]_ |
| **Average** | _[Avg MISS ms]_ | _[Avg HIT ms]_ |

**Interpretation:** Cache hits bypass the MongoDB Atlas network round-trip and query execution by returning the serialized hub list directly from in-process RAM, reducing response time significantly compared to cache misses.

---

## Scaling Analysis — 3 Backend Instances Behind a Load Balancer (Task 5d)

Running `node-cache` and an in-process `EventEmitter` across 3 load-balanced instances breaks consistency and reliability because each instance maintains its own isolated process memory: an agent calling `PATCH /api/v1/hubs/:id` only invalidates the cache on the single instance that handled that request (leaving stale hub data on the other 2 instances), and `parcel-booked` events emitted in one process cannot be observed or recovered by other instances if that process crashes or restarts. To follow **stateless service design**, replace `node-cache` with a shared external cache such as **Redis**, and replace the in-process `EventEmitter` with an external message broker/queue such as **RabbitMQ** or **BullMQ (Redis-backed)** so every backend instance shares the same state and background jobs survive restarts and scale independently.
