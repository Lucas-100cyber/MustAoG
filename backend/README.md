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

Authenticated members can read service engagement summaries with
`GET /api/v1/service-engagement?serviceIds=:id1,:id2`, like or unlike a service
with `PUT` or `DELETE /api/v1/service-engagement/:serviceId/like`, and read or
post comments with `GET` or `POST /api/v1/service-engagement/:serviceId/comments`.
Comment bodies are limited to 1000 characters. Activity registrations are
submitted to `POST /api/v1/activity-registrations` with the registering name
and the separate activity name to showcase.

## Birthday posts and push notifications

The API server runs a five-minute birthday scheduler. It queues a member
reminder on the day before their birthday and publishes the member's saved
photo and/or caption on their birthday. If they do not save content for that
birthday, the scheduler publishes a default greeting instead of reusing older
profile content. Birthday posts are available in the authenticated member feed
for likes, comments, and sharing. Existing members should add their date of
birth in Settings; older accounts may not have one saved.
Secretary and administrator birthday announcements support the same community
reactions through `GET /api/v1/birthdays/records/engagement?recordIds=:id1,:id2`,
`PUT` or `DELETE /api/v1/birthdays/records/:recordId/like`, and the comment
routes `GET /api/v1/birthdays/records/:recordId/comments` and
`POST /api/v1/birthdays/records/:recordId/comments`.

Push delivery is opt-in and requires a subscription on the member's browser or
native device. To enable browser push, generate VAPID keys with
`npx web-push generate-vapid-keys` and set these backend environment variables:

```dotenv
VAPID_PUBLIC_KEY=<public-key>
VAPID_PRIVATE_KEY=<private-key>
VAPID_SUBJECT=mailto:admin@example.com
```

For native push, create a Firebase project for the mobile app, add its Android
and iOS app configuration to the corresponding Capacitor projects, and
configure APNs in Firebase for iOS. Android expects
`frontend/android/app/google-services.json`; do not commit that file. Give the
backend Firebase Admin credentials for the same project using either
`FIREBASE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS`. Keep
service-account credentials private and out of source control. Native push
requires a newly built app with the Firebase platform configuration installed.

The scheduler is started by the API server. Run one API instance for push
delivery unless the scheduler is configured with a shared distributed
coordination mechanism. Without VAPID or Firebase credentials, the matching
push provider remains disabled; the in-app birthday flow and posts still work.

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
