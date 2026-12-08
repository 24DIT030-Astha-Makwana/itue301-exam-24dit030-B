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
     "phone": "9000000101"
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
   $env:DOCTOR_PHONE = "9000000102"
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
   returns HTTP `400`. With the assigned doctor's token, call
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
`GET /doctors`.

## Task 4: MongoDB schema, validation and appointment rules

### MongoDB setup

Run a local MongoDB server or provide an accessible MongoDB connection string.
The backend reads `MONGO_URI`, `JWT_SECRET`, `PORT` and `CLIENT_URL` from
`backend/.env`; `backend/.env.example` contains placeholders. The API waits for
MongoDB to connect before listening. The local `.env` is ignored by Git.

### Models and indexes

All Mongoose models use timestamps.

- **User:** required name, unique lowercase email, password excluded from normal
  queries and JSON output, 10-digit phone validation, and role enum
  `patient`, `doctor`, or `admin` (default `patient`).
- **Doctor:** linked doctor user (retained for Task 3 authentication), required
  name and specialization, consultation fee from `100` to `5000`, and
  `isAvailable` defaulting to `true`.
- **Appointment:** unique required `appointmentNo`; required patient and doctor
  references, UTC-midnight date, time slot enum (`09:00` through `12:30` in
  30-minute increments), visit type (`in-person` or `video`, default
  `in-person`), non-negative fee, and status enum (`booked`, `checked-in`,
  `in-consultation`, `completed`, `cancelled`; default `booked`).

Appointment indexes are `{ doctorId: 1, date: 1, timeSlot: 1 }` and
`{ patientId: 1, date: -1 }`; `appointmentNo` also has a unique index.

### Seed doctor profiles

From `backend`, run:

```powershell
npm run seed
```

The idempotent seed creates or updates three profiles: Dr. Rahul Sharma
(Cardiologist, ₹800, available), Dr. Priya Patel (Dermatologist, ₹600,
available), and Dr. Amit Shah (Orthopedic, ₹500, unavailable). It also creates
linked doctor-role user records with random, undisclosed passwords so each
profile satisfies the Task 3 authentication relationship. Use the existing
`npm run seed:doctor` command with the documented environment variables when
you need a doctor account whose password you can use to test doctor login.

### Booking and appointment rules

- Booking validates the ObjectId, doctor existence and availability, date,
  visit type and time slot. Invalid/nonexistent doctor IDs or unavailable
  doctors return HTTP `400`; an already-booked non-cancelled slot returns
  HTTP `409`.
- The server ignores a client-supplied fee. In-person costs 100% of the
  doctor's fee; video costs 80%, rounded to the nearest rupee.
- Dates are stored at UTC midnight. Cancelled appointments do not block
  booking that doctor/date/time slot again.
- Only the owning patient can cancel, and only while status is `booked`.
  A different patient receives `403`; an appointment that is not `booked`
  receives `400`.
- Only the assigned doctor can advance status, and only in sequence:
  `booked → checked-in → in-consultation → completed`. Skips, backwards
  transitions, and changes after completion/cancellation return `400`.
- `GET /appointments/my` filters with the authenticated patient ID, populates
  doctor name/specialization, and sorts by appointment date descending.

### Task 4 verification

Run `npm test` and `npm run build` from `backend`. The model tests cover the
10-digit phone constraint, consultation fee bounds, defaults, timestamps, and
required indexes. The API flow was also exercised against an isolated local
MongoDB test database; it was dropped after testing.

| API check | Observed HTTP result |
| --- | ---: |
| Book in-person appointment | `201` |
| Book video appointment and calculate 80% fee | `201` |
| Book with an unavailable doctor | `400` |
| Book an occupied slot | `409` |
| Cancel a booked appointment | `200` |
| Rebook the cancelled slot | `201` |
| Cancel another patient's appointment | `403` |
| Cancel an appointment outside `booked` status | `400` |
| Skip a status transition | `400` |
| Complete all sequential doctor status transitions | `200` each |
| Register with an invalid phone number (Mongoose validation) | `400` |

Example invalid-phone response (the exact message is returned by Mongoose):

```json
{
  "success": false,
  "message": "User validation failed: phone: Phone number must contain exactly 10 digits."
}
```

An out-of-range consultation fee is also rejected by the Doctor schema's
Mongoose validators; the automated model test verifies both the lower and
upper bounds.

## Task 5: caching and asynchronous reminders

### Doctor response cache

`node-cache` is already listed in `backend/package.json` and installed from the
backend lockfile. Run `npm install` from `backend` to restore dependencies.
`GET /api/v1/doctors` caches the existing response data under `doctors:all`
for 60 seconds. A MongoDB fetch returns `X-Cache: MISS`; a cached response
returns `X-Cache: HIT` with the same JSON shape and doctor data. The doctor
availability endpoint deletes only this cache key after its MongoDB update
succeeds, so the next doctors request is a fresh `MISS`.

Install dependencies and run the backend from a PowerShell terminal:

```powershell
cd .\backend
npm install
npm run dev
```

Use `npm start` instead to run without nodemon.

### Measured cache response times

These are actual local loopback measurements from the Node.js `fetch` client,
including response-body download. The cache key was deleted before each MISS
and left intact for the HIT requests. Postman timings can differ with machine,
network and MongoDB load.

| Request | Cache Status | Response Time |
| --- | --- | ---: |
| 1 | MISS | 61.33 ms |
| 2 | MISS | 9.36 ms |
| 3 | MISS | 5.78 ms |
| 4 | HIT | 3.42 ms |
| 5 | HIT | 2.26 ms |
| 6 | HIT | 2.64 ms |
| Average MISS | — | 25.49 ms |
| Average HIT | — | 2.77 ms |

In this local run the average HIT was about 9.2 times faster. The first
database read was cold and raised the MISS average; these development
measurements are illustrative, not production benchmarks.

To reproduce with Postman, start the backend and send `GET
http://localhost:5000/api/v1/doctors`. Check `X-Cache` in response headers.
Restart the backend before each of three MISS measurements to clear its
in-memory cache. For the HIT measurements, make one unrecorded warm-up request
after a restart, then record the next three requests without restarting.
Log in as a doctor and send `PATCH /api/v1/doctors/:id` to toggle availability;
the following GET should be MISS, and the next should be HIT.

### Appointment reminder event

`backend/events/appointmentEvents.js` exports one shared `EventEmitter`
instance. `startServer()` registers the reminder listener once. After a booking
is saved, the controller emits `appointment-booked` with the appointment
number, doctor name, date and time slot. The listener logs timestamped
`[REMINDER] start` and `[REMINDER] done` lines, with a two-second simulated SMS
delay and error handling. It does not call an SMS provider, and the controller
does not await the listener.

The booking flow was tested against the isolated local MongoDB test database.
The client received HTTP `201` in `21.46 ms` (the request logger recorded
`20ms`). Actual captured log timestamps:

```text
[2026-12-08T09:41:59.790Z] [REMINDER] start appointmentNo=MS-1796722919787-69A39F5F23B6 doctor="Dr. Rahul Sharma" date=2026-12-11 timeSlot=09:00
[2026-12-08T09:41:59.798Z] [POST] [/api/v1/appointments] [201] [20ms]
[2026-12-08T09:42:01.797Z] [REMINDER] done appointmentNo=MS-1796722919787-69A39F5F23B6 doctor="Dr. Rahul Sharma" date=2026-12-11 timeSlot=09:00
```

The response log precedes reminder completion by about two seconds. A failed
booking emitted no reminder, and the listener-count check confirmed only one
registered reminder listener.

To reproduce in Postman, register and log in as a patient, then POST
`/api/v1/appointments` with an available doctor ID, a future date, a valid time
slot and a visit type. Keep the backend terminal visible: expect HTTP `201`,
then `[REMINDER] start`, the POST response log, and `[REMINDER] done` about
two seconds later.

### Scaling Analysis: Multi-Instance Deployment

Multiple backend instances can run behind a load balancer, but each instance's
`node-cache` is local, so cached doctor availability can differ between them.
The in-process `EventEmitter` also delivers reminders only within the process
that handled the booking.
Concurrent slot checks across instances can race; database-level unique
constraints or atomic booking logic should prevent double bookings.
Redis can replace the local cache, while BullMQ, RabbitMQ or Kafka can deliver
distributed reminder jobs/events.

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
