# SwiftParcel — Courier Booking & Tracking System

Full-stack MERN application built for the **ITUE301: Advanced Web Development Frameworks** Open-Book Practical Examination (Set A).

## Project Structure

- `/frontend` — React + Vite SPA (`LoginPage`, `BookParcelPage`, `MyParcelsPage`, lazy-loaded `AgentPanel`)
- `/backend` — Express.js REST API (`/api/v1/`), Mongoose ODM, JWT Auth, `node-cache`, and `EventEmitter` async notifications

## Setup & Run Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB (local instance or MongoDB Atlas)

### Backend
```bash
cd backend
cp .env.example .env   # Configure MONGO_URI, JWT_SECRET, PORT
npm install
node server.js         # or: npm start
```

### Frontend
```bash
cd frontend
cp .env.example .env   # Configure VITE_API_URL
npm install
npm run dev
```
