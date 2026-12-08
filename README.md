# MediSlot – Clinic Appointment Booking System

MediSlot is a clinic appointment booking system with a React/Vite frontend and
a Node.js/Express backend. The frontend includes the Task 1 booking experience
and Task 2 API integration. The Task 3 backend provides JWT authentication,
doctor management and patient/doctor appointment APIs.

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
- **Authentication:** `jsonwebtoken` and `bcryptjs`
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
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
[ -f backend/.env ] || cp backend/.env.example backend/.env
```

For PowerShell, use:

```powershell
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET`
with a long random value in `backend/.env`. The default database name is
`medislot`. Do not overwrite an existing local `.env` or commit it.
The frontend API base URL is configured in `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api/v1
```

`frontend/.env.example` contains the same variable for setup. Restart the Vite
development server after changing the value.

Run the API and frontend in separate terminals:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

The API listens on port `5000` by default. MongoDB must be available before
the API starts. The health endpoint is `/api/v1/health` (the previous
`/api/health` path remains available).

## Task 2: API integration

The shared request helper in `frontend/src/services/api.js` builds URLs from
`VITE_API_URL`, sends JSON, attaches the current Bearer token, and exposes
server-provided error messages. The frontend is prepared to use these endpoints:

| Method | Path (relative to `VITE_API_URL`) | Purpose |
| --- | --- | --- |
| `GET` | `/appointments/my` | Load the signed-in patient's appointments |
| `POST` | `/appointments` | Book an appointment with `doctorId`, `date`, `timeSlot`, and `visitType` |
| `PATCH` | `/appointments/:id/cancel` | Cancel a booked appointment by MongoDB `_id` |

Appointment filters run in the browser over the fetched results. Cancellation
updates the matching appointment from the API response without reloading the
list. The booking preview remains client-side for display only; the booking
request does not send a fee.

Task 3 now provides the backend appointment endpoints described above. The
Task 1 sign-in screen is still a local demo and generates a placeholder token,
so browser API requests need a valid JWT from `POST /api/v1/auth/login` to work.
The booking UI also still uses Task 1 sample doctor IDs; use a MongoDB `_id`
from `GET /api/v1/doctors` when testing bookings directly until the frontend is
connected to the doctors API.

## Task 3: backend API

### Routes and access

All API routes are under `http://localhost:5000/api/v1`. The API returns JSON
with a `success` flag and data or a clear error message. Protected routes use
`Authorization: Bearer <JWT>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health check |
| `POST` | `/auth/register` | Public | Register a patient (client-supplied roles are ignored) |
| `POST` | `/auth/login` | Public | Verify credentials and return a one-hour JWT |
| `GET` | `/doctors` | Public | List doctor profiles and availability |
| `PATCH` | `/doctors/:id` | Doctor profile owner | Toggle the signed-in doctor's availability |
| `POST` | `/appointments` | Patient | Book using a doctor ID, date, time slot and visit type |
| `GET` | `/appointments/my` | Patient | List only the signed-in patient's appointments |
| `PATCH` | `/appointments/:id/cancel` | Patient owner | Cancel an appointment that is still booked |
| `PATCH` | `/appointments/:id/status` | Assigned doctor | Advance status through checked-in, in-consultation, completed |

The appointment endpoints validate request data and role/ownership. Appointment
fees are calculated by the server, duplicate booked slots return HTTP `409`,
and list responses include `appointments` as well as `data.appointments` for
the Task 2 client. Registration and login never return password hashes.
Authentication, authorization, request validation, request logging, and
centralized JSON error handling are implemented as Express middleware. The API
uses resource URLs and HTTP methods/status codes (Richardson Maturity Model
Level 2); it does not currently return hypermedia links.

### Manual testing with Postman

1. Start MongoDB, then start the backend with `cd backend` and `npm run dev`.
   Check `GET http://localhost:5000/api/v1/health` returns HTTP `200`.
2. Register a patient with `POST /api/v1/auth/register`:

   ```json
   {
     "name": "Test Patient",
     "email": "patient@example.com",
     "password": "PatientPass123",
     "phone": "5550101"
   }
   ```

3. Log in using `POST /api/v1/auth/login` with the same email/password. Copy
   `data.token` and configure Postman Bearer Token auth for patient requests.
   The login response includes the patient ID.
4. Create a doctor account from the backend folder, using a separate terminal.
   PowerShell example:

   ```powershell
   $env:DOCTOR_NAME = "Dr Example"
   $env:DOCTOR_EMAIL = "doctor@example.com"
   $env:DOCTOR_PASSWORD = "DoctorPass123"
   $env:DOCTOR_PHONE = "5550102"
   $env:DOCTOR_SPECIALIZATION = "General medicine"
   $env:DOCTOR_CONSULTATION_FEE = "1000"
   npm run seed:doctor
   ```

   The script creates the doctor user/profile in the database configured by
   `MONGO_URI`. Log in with that doctor email/password to obtain a doctor JWT.
   `GET /doctors` returns the profile `_id` needed to book an appointment.
5. Book with the patient token via `POST /appointments`, using a future date
   in `YYYY-MM-DD` form and an available time slot:

   ```json
   {
     "doctorId": "<doctor profile _id>",
     "date": "2030-01-15",
     "timeSlot": "09:00",
     "visitType": "in-person"
   }
   ```

   Use a future date when testing. The response includes `data.appointment`
   and its `appointmentNo`; do not send a fee or patient ID.
6. With the patient token, call `GET /appointments/my`, then
   `PATCH /appointments/<appointment _id>/cancel` to cancel. A second cancel
   returns HTTP `409`. With the assigned doctor's token, call
   `PATCH /appointments/<appointment _id>/status` with
   `{"status":"checked-in"}`, then `in-consultation`, then `completed`.
   Each transition must follow that order.
7. Verify error handling: a protected route without a token returns `401`;
   a patient calling a doctor-only route returns `403`; another patient's
   appointment is not accessible; invalid appointment fields return `400`;
   and booking the same booked slot returns `409` with the server message.

### Test commands and remaining frontend connection

From `backend`, run `npm test` for middleware tests, `npm run build` for a
server entry syntax check, and `npm start` to run the API without nodemon.
The doctor seeding command is `npm run seed:doctor`. Configure `MONGO_URI`,
`JWT_SECRET`, `PORT`, and `CLIENT_URL` in the local backend environment file.

Task 3 does not replace the Task 1 demo sign-in or sample doctor list in the
frontend. For end-to-end browser testing, a later frontend connection must use
the backend login JWT in `AuthContext` and load real doctor profile IDs from
`GET /doctors`. Task 4 can add any remaining business rules, such as stronger
concurrent slot reservation guarantees and final clinic scheduling policies.

## Task 2: performance measurements

Measured with `npm run build` using the same final source; the “before” row was
a temporary eager import of `DoctorPanel`, then the lazy import was restored
before the final build.

| Build | Main JS bundle size |
| --- | --- |
| Before lazy loading | 221.04 kB (`index-cAfiGPhC.js`; 70.51 kB gzip) |
| After lazy loading | 221.30 kB (`index-IbOlevTt.js`; 70.85 kB gzip) |

The main entry file did not become smaller: it is 0.26 kB larger (0.34 kB gzip)
after code-splitting because the current DoctorPanel is a small placeholder.
It is emitted as a separate 1.14 kB chunk (`DoctorPanel-Clj6wkYx.js`; 0.63 kB
gzip), so the DoctorPanel code is deferred until its route is opened.

### Capture the performance screenshots

1. **Build output:** from `frontend`, run `npm run build` and capture the
   terminal showing both the `index-*.js` entry and separate
   `DoctorPanel-*.js` chunk.
2. **Network tab:** run `npm run dev`, sign in with a doctor demo account, and
   open browser DevTools → Network. Enable **Slow 3G** throttling, then open a
   route such as `/book` and confirm no `DoctorPanel-*.js` request appears.
   Navigate to `/doctor` and capture the separate chunk request loading.

No screenshots have been captured as part of this change.

### Frontend checks

```sh
cd frontend
npm test
npm run build
```
