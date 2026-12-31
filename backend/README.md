# MustAG API

Node.js and Express backend scaffold for the MustAG application.

## Setup

```sh
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

The health endpoint is available at `GET /api/v1/health`.

To sync local development data to the TiDB destination configured in
`.env.tidb`, run this from `backend/`:

```sh
node scripts/migrate-local-to-tidb.js --migrate --merge
```

`--migrate` applies pending migrations to the destination first. `--merge`
upserts every local table except `schema_migrations` while preserving
destination-only rows; without `--merge` the script refuses non-empty tables.
Cell IDs are aligned to local IDs only when destination cell-dependent tables
are empty and both sides have the same cell names. Back up destination data
before running a merge against a live database.
Public account registration is available at `POST /api/v1/auth/register`.
It creates ordinary member accounts from a full name, email address, and
password, and stores a bcrypt password hash rather than a password. Members
can add or update phone, student ID, departments, programme, year of study, cell
group, and date of birth individually in Settings whenever they choose. A member
may belong to zero, one, or several departments. `PATCH /api/v1/auth/me`
accepts a `departments` array of up to 20 unique department names (each 1 to 100
characters) and returns both `departments` and the legacy `department` field;
the legacy `department` string remains accepted for older clients and is
treated as a one-item list. User responses include `departments`, and sending
`departments: []` clears all department memberships. These profile details are
optional and do not limit access to the portal.
Authenticated members can change their password at
`PATCH /api/v1/auth/password` by supplying `currentPassword` and
`newPassword`; the new password must be 8 to 72 bytes and is stored as a
bcrypt hash.

`POST /api/v1/auth/login` returns the session JWT in `data.token` for all
clients and also sets the HttpOnly `must_aog_session` cookie for browser
clients. Browser requests use the bearer token when available, with the cookie
as a fallback, so authentication works when the frontend and API are on
different sites (for example separate Render subdomains). In production or on
Render the cookie uses `SameSite=None; Secure`; set `COOKIE_SAME_SITE=lax` or
`COOKIE_SAME_SITE=none` to override that behavior explicitly. Native clients
continue to receive the bearer token without a cookie.

Role records are available at `GET /api/v1/records/:section` and
`POST /api/v1/records/:section`. Supported sections are `announcements`,
`birthdays`, `services`, `cell`, and `profile`.
Service records require a selected convener (`convenerId` and
`convenerName`) when they are created or updated.

Authenticated members can read service engagement summaries with
`GET /api/v1/service-engagement?serviceIds=:id1,:id2`, like or unlike a service
with `PUT` or `DELETE /api/v1/service-engagement/:serviceId/like`, and read or
post comments with `GET` or `POST /api/v1/service-engagement/:serviceId/comments`.
Comment bodies are limited to 1000 characters. Activity registrations are
submitted to `POST /api/v1/activity-registrations` with the registering name
and the separate activity name to showcase.

## Profile photos and member activity

Members can save an optimized profile photo or a built-in avatar through
`PATCH /api/v1/auth/me` using `profilePhoto`. Profile photos are resized in the
browser before upload. Birthday, service, and announcement poster images can be
uploaded up to 1.2MB before client-side processing. The profile picture is
separate from the birthday photo and is returned by authenticated user
endpoints.

The app records daily active use with `POST /api/v1/member-activity/heartbeat`.
The client sends heartbeats while the app is visible and focused;
`GET /api/v1/member-activity/stats` returns active days, the current
consecutive-day streak, active seconds, and XP. Members can self-record
service attendance from a service card; attendance can be recorded once per
service and is not time- or location-verified.

XP is calculated from 10 points per active day, 5 per service attendance, and
2 per cell post, cell comment, cell contribution record, or service comment.
Service registrations do not award XP.

## Service and announcement archives

Service check-in is available from the service date through five calendar days
afterward in the Africa/Blantyre time zone. Services are archived starting the
day after they occur. Announcements are archived one day after publication.
Archived details are retained for one month; secretary and church-admin users
can view service archives and semester logs, which remain available after the
archived details expire. New services require a semester label.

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

## Cell community

`GET /api/v1/cells/mine` returns the authenticated member's cell feed, roster,
leadership, semester calendar, notifications, and contribution view. Cell
members can share stories and comment; the chair and secretary can publish
announcements and schedule events. Members can record an offering contribution,
and only the cell treasurer can view the full cell ledger. This only records the
reported amount; it does not process a payment.

Accounts with the `cell-admin` role use `GET /api/v1/cells/admin` to track all
cell rosters, `PUT /api/v1/cells/admin/cells/:cellId/leaders` to assign cell
leaders, and `POST /api/v1/cells/admin/cells/:cellId/notifications` to publish
an in-app update and send push notifications to subscribed members. Cell admins
have no cell-group membership and cannot create or edit cell activities. The
migration moves existing cell-director accounts to cell-admin, clears their
cell-group membership, and removes any cell-office assignment. Public
registration remains limited to member accounts.

## Departments and community chat

Department memberships are stored in `user_departments`, allowing each member
to belong to zero or more departments. The public community overview counts
each member once per department, and authenticated members can access a
department chat group for every department they belong to. Older records that
still have only the legacy `users.department` value are included as a fallback.
Account deletion removes the member's department memberships.

## Church leadership

Church administrators can view current app leaders and active member candidates
with `GET /api/v1/church-leadership`, assign one of the supported leadership
roles with `PUT /api/v1/church-leadership/:userId`, and remove a leader with
`DELETE /api/v1/church-leadership/:userId`. Removing a leader returns their
account to the member role. Super administrator accounts and the acting
administrator's own account cannot be changed through this page. Assignments,
reassignments, and removals are kept in the church leadership history.
Assigning the cell-admin account role clears the user's cell-group membership
and removes any cell-office assignment.

The same overview includes cell offices and the available cells. Church
administrators can assign a cell chair, secretary, or treasurer with
`PUT /api/v1/church-leadership/cell-offices/:cellId/:position` and a JSON
`userId`; send `{"userId": null}` to remove an office assignment. The selected
user must be an active member of that cell, and holding a cell office does not
change the user's account role. These changes are also stored in leadership
history with the cell scope.

Authenticated API requests resolve the current role from the active user
account, so role changes also update authorization for already signed-in
sessions. Public registration continues to create member accounts only.

Create the database and application user in MySQL before running migrations:

```sql
CREATE DATABASE must_aog CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'must_aog'@'localhost' IDENTIFIED BY 'change_this_password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX
  ON must_aog.* TO 'must_aog'@'localhost';
```

Set the connection values in `.env`. The API refuses to start if a connection
or migration fails. Protected endpoints require authentication and enforce
their role permissions on the server.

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
