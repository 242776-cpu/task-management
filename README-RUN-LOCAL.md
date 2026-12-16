# Task Management System — repaired local setup

This archive contains the current React frontend and NestJS backend with the authentication/API integration fixes applied.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer

## 1. Configure PostgreSQL

Create a PostgreSQL database, for example `task_management`..

Copy `backend/.env.example` to `backend/.env` and set:

- `DATABASE_URL` to your PostgreSQL connection string
- `JWT_SECRET` to a long random secret (at least 32 characters)
- `PORT=5000`
- `CORS_ORIGIN=http://localhost:5173`

Do not commit your real `.env` file or share its secrets.

## 2. Prepare the database

The project retains the original Prisma initial schema migration and uses TypeORM at runtime.

For a brand-new empty database, from `backend` run:

```bash
npm install
npx prisma migrate deploy
npm run migration:run
```

For an existing database that already has the application tables, do not reset it. Back it up first, then run the TypeORM migrations only if they are not already recorded:

```bash
npm run migration:run
```

The audit log table is created by the new TypeORM migration. The runtime has `synchronize: false`; it will not destructively recreate tables.

For a fresh local/demo database only, you can optionally create the sample departments, users, and tasks with `npx prisma generate` followed by `npm run prisma:seed`. The seed includes demo administrator accounts (`sam@example.com` / `password123` and `hisham@gmail.com` / `123456`). These are development credentials: change them immediately and never use them in production. Do not run the seed against a database containing real user data because it updates those demo accounts and inserts demo tasks.

## 3. Start the backend

From `backend`:

```bash
npm install
npm run dev
```

The API runs at `http://localhost:5000`; the health endpoint is `http://localhost:5000/health`.

## 4. Start the frontend

Open another terminal, from `frontend`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

The Vite development server proxies `/api` and `/uploads` to `http://localhost:5000`.

## 5. Sign in

Use an existing account from your database. If this is a new database, register a user through `/register`; public registration creates an Employee account. An administrator must create or promote administrative users through the authorized user-management workflow.

After the repair, sign in again once so the browser stores a fresh JWT. If the browser still has an old token, clear the site's local storage entry `evernest_auth_token` and sign in again.

## What was repaired

- Restored the missing Axios HTTP client, API base URL handling, and Bearer-token interceptor.
- Added centralized 401 handling without treating 403 permission errors as expired sessions.
- Added the missing registration DTO and registration page/route.
- Added the missing NestJS register and logout endpoints.
- Made logout send its JWT explicitly before the client clears the local session.
- Restored the audit log entity, service, module, controller, and TypeORM migration.
- Protected department endpoints through the global JWT guard and limited department creation/deletion to administrators; authenticated users can read department lists and members.

## Notes

- `401 Unauthorized` means the request did not contain a valid, unexpired JWT. Sign in again and check that the browser sends `Authorization: Bearer <token>`.
- `403 Forbidden` means the user is authenticated but lacks the permission required by that specific operation. Do not fix this by disabling guards.
- A `403` on `GET /api/departments/:id/users` should no longer be caused by a role restriction in the repaired controller; if it remains, inspect the actual server response and ensure the repaired backend is the one running.
- The project build can be checked with `npm run build` in both `backend` and `frontend`.
