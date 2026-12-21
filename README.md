# Frigga Cloud MERN Assessment

A 72-hour assessment project: a Cloud Resource and Incident Management Console built with MongoDB, Express, React, and Node.js.

## Features

- Email/password registration and login with protected application routes.
- Authenticated cloud resource creation, editing, deletion, search, filters, and pagination.
- Incidents linked to resources, with severity, investigation, resolution, and reopen workflows.
- Dashboard summary of resource status, incident status, and recent incidents.
- Client and server-side request validation and consistent API errors.
- Backend API integration tests and frontend component/workflow tests.

Audit logging and advanced role-based access are intentionally optional and should not delay the core experience.

## Architecture

```text
client/
  src/
    app/                  # Protected routes and shared page layout
    components/           # Shared application components
    features/             # Authentication, dashboard, resources, incidents
    lib/                  # API client
    test/                 # Test setup and helpers
server/
  src/
    config/               # MongoDB connection
    controllers/          # HTTP handlers
    middleware/           # Authentication, validation, error handling
    models/               # Mongoose schemas
    routes/               # Versioned REST endpoints
    services/             # Resource and incident queries
    scripts/              # Seed command
  tests/                  # API integration tests
```

The Express request flow is routes -> validation/authentication middleware -> controllers -> services/models. The React client uses React Router, TanStack Query, React Hook Form, and Zod.

## Requirements

- Node.js 20 LTS recommended (Node.js 18 or newer supported by the selected Vite toolchain).
- npm.
- MongoDB 5.0 or newer, locally or through a MongoDB-compatible connection URI.

## Setup

From the repository root:

```bash
npm run install:all
```

Copy `.env.example` to `server/.env` and set `MONGO_URI` and a `JWT_SECRET` of at least 32 characters. For a local MongoDB instance, the example URI is `mongodb://127.0.0.1:27017/frigga_assessment`. Put `VITE_API_URL` in `client/.env` so Vite loads it from its application root.

The backend reads `PORT`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN`. The frontend reads `VITE_API_URL`.

Start the API in one terminal:

```bash
npm --prefix server run dev
```

Start the frontend in another terminal:

```bash
npm --prefix client run dev
```

The frontend is served at `http://localhost:5173`, and the API defaults to `http://localhost:5000`. Check `GET /api/v1/health` to verify API readiness.

## Seed data

**LOCAL ASSESSMENT / DEVELOPMENT ONLY**

With a local MongoDB instance running and `server/.env` configured:

```bash
npm --prefix server run seed
```

The seed command validates `MONGO_URI` before connecting and refuses remote hosts, MongoDB Atlas, and `mongodb+srv` URIs. It creates a demo account, one cloud resource, and a linked incident.

**Demo credentials: LOCAL ASSESSMENT / DEVELOPMENT ONLY**

```text
Email: demo@frigga.cloud
Password: Demo123!
```

These credentials are for local assessment and development only. Do not reuse them in production or run the seed script against a production database.

## API overview

All endpoints are under `/api/v1`. Resource and incident endpoints require a bearer token from registration or login:

```http
Authorization: Bearer <token>
```

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API health check |
| `POST` | `/auth/register` | Register a user |
| `POST` | `/auth/login` | Authenticate and return a token |
| `GET` | `/auth/me` | Get the authenticated user |
| `POST` | `/auth/logout` | Protected logout endpoint; the client logout action removes its stored token |
| `GET` | `/resources` | List/search/filter/paginate resources |
| `POST` | `/resources` | Create a resource |
| `GET` | `/resources/:id` | Get a resource |
| `PATCH` | `/resources/:id` | Update a resource |
| `DELETE` | `/resources/:id` | Delete a resource without linked incidents |
| `GET` | `/resources/summary` | Dashboard resource and incident summaries |
| `GET` | `/incidents` | List/search/filter/paginate incidents |
| `POST` | `/incidents` | Report an incident linked to a resource |
| `GET` | `/incidents/:id` | Get an incident |
| `PATCH` | `/incidents/:id` | Update status, severity, description, or resolution |

List endpoints accept `page` and `limit` (maximum 100). Resource filters: `q`, `provider`, `environment`, and `status`. Incident filters: `q`, `severity`, and `status`. Responses contain `data` and `pagination` fields.

Example resource:

```json
{
  "name": "Production API",
  "provider": "AWS",
  "region": "us-east-1",
  "type": "Compute",
  "environment": "production",
  "status": "active",
  "tags": ["api", "production"]
}
```

To resolve an incident, send `PATCH /incidents/:id` with both `status: "resolved"` and a non-empty `resolution`. A resource with linked incidents cannot be deleted until its incidents are removed or linked resources are handled.

Errors use this format:

```json
{
  "error": {
    "message": "A readable error message"
  }
}
```

## Tests and verification

Run the planned checks from the repository root:

```bash
npm run test:backend
npm run test:frontend
npm run lint
npm run build
npm run verify
```

The backend suite uses Vitest, Supertest, and an isolated in-memory MongoDB instance. The frontend suite uses Vitest, jsdom, and React Testing Library. `npm run verify` runs backend tests, frontend tests, lint, and the Vite production build in sequence.

## Debugging

- Check `GET /api/v1/health` and the backend terminal for startup or request errors.
- Confirm `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, and `VITE_API_URL` are set correctly.
- Use browser DevTools Network to inspect API URLs, bearer headers, status codes, and JSON errors.
- Authenticated API requests need a valid token; a `401` response requires signing in again.
- Test failures should use the isolated test database and must not require a separate running MongoDB service.

## Limitations

- This is an assessment/demo application, not a production-ready cloud management platform.
- It does not connect to AWS, Azure, GCP, or any actual cloud provider.
- Authentication uses a bearer token stored in browser local storage; use an appropriately hardened session strategy for production.
- Advanced roles, audit history, tenant management, deployment automation, and real-time infrastructure discovery are out of scope.
