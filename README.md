# MediSlot – Clinic Appointment Booking System

MediSlot is scaffolded as a separate React/Vite frontend and Node.js/Express
backend. This repository currently contains the initial project setup only;
clinic and appointment features have not been implemented.

## Project structure

```text
frontend/
  src/
    components/  Reusable interface components
    pages/       Route-level screens
    context/     Shared React state
    services/    API client and requests
    hooks/       Reusable React hooks
    assets/      Static assets
    styles/      Custom CSS
    App.jsx
    main.jsx
backend/
  config/        Database and application configuration
  models/        Mongoose models
  controllers/   Request business logic
  routes/        Express route definitions
  middleware/    Express middleware
  events/        EventEmitter setup
  listeners/     Event listeners
  utils/         Shared backend utilities
  server.js
```

## Technology and dependencies

- **Frontend:** React, Vite, React Router DOM, and Lucide React
- **Backend:** Node.js, Express, and Mongoose
- **Authentication groundwork:** `jsonwebtoken` and `bcrypt`
- **Caching and background events:** `node-cache` and Node.js `EventEmitter`
- **Configuration:** `dotenv`; secrets and connection strings belong in local
  environment files, not source code
- **Styling:** Custom CSS; no Bootstrap or Tailwind

## Setup

Use Node.js 20 or newer. Install dependencies separately:

```sh
cd frontend
npm install
cd ../backend
npm install
```

Create local environment files from the examples:

```sh
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET`
with a long random value in `backend/.env`. Do not commit local `.env` files.
The frontend API base URL can be changed through `VITE_API_URL`.

Run the API and frontend in separate terminals:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

The API listens on port `5000` by default and exposes a basic setup health
check at `/api/health`. MongoDB must be available for the API to start.
