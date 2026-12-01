# MUST AoG API

Node.js and Express backend scaffold for the MUST AoG application.

## Setup

```sh
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

The health endpoint is available at `GET /api/v1/health`.
Public account registration is available at `POST /api/v1/auth/register`.
It creates ordinary member accounts only, validates the submitted member and
academic information, and stores a bcrypt password hash rather than a password.

Role records are available at `GET /api/v1/records/:section` and
`POST /api/v1/records/:section`. Supported sections are `announcements`,
`birthdays`, `services`, `cell`, and `profile`.

Create the database and application user in MySQL before running migrations:

```sql
CREATE DATABASE must_aog CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'must_aog'@'localhost' IDENTIFIED BY 'change_this_password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX
  ON must_aog.* TO 'must_aog'@'localhost';
```

Set the connection values in `.env`. The API refuses to start if a connection
or migration fails. The current role pages do not yet have authenticated
sessions, so these record endpoints are for local integration/testing only and
must not be exposed publicly before authentication and server-side role checks
are implemented.

## Structure

```text
src/
  config/       Environment and infrastructure configuration
  constants/    Shared role names and application constants
  controllers/  HTTP request handlers
  middleware/   Authentication, authorization, and error handling
  models/       Persistence models
  routes/       Versioned API routes
  services/     Business logic
  validators/   Request validation
  app.js        Express app configuration
  server.js     HTTP server entry point
tests/          Automated API tests
```

Role authorization middleware expects an authenticated `req.user`; it does
not authenticate requests by itself.
