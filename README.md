# Study Tracker

Web Programming – Fall 2026 – Bonus Assignment

## Overview

Study Tracker is a full-stack application for organizing
courses and study tasks. Tasks belong to courses and can
have three statuses: todo, doing and done.

The application uses React, Vite, React Router, Express 5,
Mongoose, MongoDB, nginx and Docker Compose.

## How to run (Docker)

Requirements:

- Git
- Docker with Docker Compose

Clone the repository:

```bash
git clone https://github.com/umutluberra-7/study-tracker.git
cd study-tracker
cp .env.example .env
```

Edit the root `.env` file and set the following variables:

| Variable | Description |
| --- | --- |
| MONGO_ROOT_USERNAME | MongoDB root username |
| MONGO_ROOT_PASSWORD | Strong MongoDB root password |

Use a strong hexadecimal password to avoid special
characters that require encoding in the MongoDB URI.
A password can be generated with `openssl rand -hex 24`.

Never commit the real `.env` file.

Build and start the stack:

```bash
docker compose up -d --build
docker compose ps
```

Once the API is healthy, insert the sample data:

```bash
docker compose exec api node seed.js
```

The seed script creates three courses and seven tasks
on an empty database. Running it repeatedly does not
create duplicate records.

Open http://localhost:8080 in the browser.

Only nginx publishes a host port (8080). The API uses
port 3000 and MongoDB uses port 27017 internally.

To stop the application:

```bash
docker compose down
```

The named MongoDB volume preserves the database.

## How to run (development, without Docker)

Requirements:

- Node.js 24 LTS
- npm
- A running local MongoDB instance

### Backend

From the project root:

```bash
cd server
npm ci
cp .env.example .env
```

The development environment variables are:

```env
MONGODB_URI=mongodb://localhost:27018/study-tracker
PORT=3000
NODE_ENV=development
```

The example assumes that a development MongoDB instance
is available on port 27018. Adjust MONGODB_URI to match
your local MongoDB port and authentication settings.

Insert sample data and start the API:

```bash
npm run seed
npm run dev
```

The API runs at http://localhost:3000.

Node's built-in `--env-file` option loads environment
variables without requiring an additional package.
The `--watch` option restarts the server when source
files change. In Docker, Compose supplies the environment
variables directly.

### Frontend

Open a separate terminal from the project root:

```bash
cd client
npm ci
npm run dev
```

Open http://localhost:5173.

The Vite development proxy forwards `/api` requests
to http://localhost:3000. The React application uses
relative API URLs in both development and production.

## File organization

### Server

| File or directory | Responsibility |
| --- | --- |
| server/app.js | Configures Express, JSON parsing, routers and middleware. |
| server/server.js | Connects to MongoDB and starts the HTTP server. |
| server/config.js | Reads, validates and converts environment variables. |
| server/models/Course.js | Defines the course schema and unique course code. |
| server/models/Task.js | Defines the task schema, status and course reference. |
| server/models/toJSON.js | Provides a shared JSON transformation for models. |
| server/routes/courses.js | Handles course CRUD operations and deletion conflicts. |
| server/routes/tasks.js | Handles task CRUD, filtering and pagination. |
| server/middleware/HttpError.js | Represents application-level HTTP errors. |
| server/middleware/notFound.js | Handles unmatched API requests. |
| server/middleware/errorHandler.js | Converts errors into consistent JSON responses. |
| server/utils/pick.js | Selects allowed fields from request bodies. |
| server/seed.js | Inserts sample data without creating duplicates. |

### Client

| File or directory | Responsibility |
| --- | --- |
| client/src/main.jsx | React application entry point. |
| client/src/App.jsx | Application layout and routing. |
| client/src/api/request.js | Shared Fetch API wrapper and error handling. |
| client/src/api/courses.js | Course API requests. |
| client/src/api/tasks.js | Task API requests. |
| client/src/pages/TasksPage.jsx | Task listing, filters, pagination and actions. |
| client/src/pages/CoursePage.jsx | Course details and course-specific tasks. |
| client/src/pages/NotFoundPage.jsx | Client-side not-found page. |
| client/src/components/ | Reusable forms and task list components. |
| client/src/index.css | Application styles. |
| client/vite.config.js | Vite configuration and development API proxy. |

### Docker and configuration

| File | Responsibility |
| --- | --- |
| compose.yaml | Defines nginx, api, mongo, health checks and persistent storage. |
| server/Dockerfile | Builds the production API image with a non-root user. |
| client/Dockerfile | Builds React and serves the output using nginx. |
| client/nginx.conf | Serves static files, proxies API requests and supports SPA routing. |
| .env.example | Documents Compose environment variables. |
| server/.env.example | Documents development environment variables. |
| .gitignore | Excludes secrets, dependencies and generated files. |
| .dockerignore files | Exclude unnecessary files and secrets from Docker builds. |

## Testing evidence

The following tests were performed against the Docker Compose
stack through nginx. Outputs are taken from actual terminal
results. Unnecessary HTTP headers are omitted for readability.

### 1. Published ports

Command:

```bash
docker compose ps
```

Observed output (selected columns):

```text
NAME                    SERVICE   STATUS                   PORTS
study-tracker-api-1     api       Up 5 minutes (healthy)   3000/tcp
study-tracker-mongo-1   mongo     Up 5 minutes (healthy)   27017/tcp
study-tracker-nginx-1   nginx     Up 2 minutes             0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
```

Only nginx publishes a host port. The API and MongoDB
are accessible internally through the Compose network.

### 2. API error handling

#### Malformed JSON

```bash
curl -i -X POST http://localhost:8080/api/courses \
  -H 'Content-Type: application/json' \
  -d '{"code":'
```

```text
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON"}}
```

#### Malformed ID

```bash
curl -i http://localhost:8080/api/tasks/abc
```

```text
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id"}}
```

#### Unknown ID

```bash
curl -i http://localhost:8080/api/tasks/000000000000000000000000
```

```text
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Task not found"}}
```

#### Validation failure

```bash
curl -i -X POST http://localhost:8080/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{}'
```

```text
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"course","message":"Course is required"},{"field":"title","message":"Title is required"}]}}
```

#### Duplicate course code

```bash
curl -i -X POST http://localhost:8080/api/courses \
  -H 'Content-Type: application/json' \
  -d '{"code":"WEB101","name":"Duplicate Course"}'
```

```text
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"code already exists"}]}}
```

#### Deleting a course with existing tasks

```bash
COURSE_ID=$(curl -fsS http://localhost:8080/api/courses | python3 -c 'import sys,json; print(next(c["id"] for c in json.load(sys.stdin) if c["code"]=="WEB101"))')

curl -i -X DELETE "http://localhost:8080/api/courses/$COURSE_ID"
```

```text
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Cannot delete course: it still has 4 task(s). Delete them first."}}
```

#### Unknown API URL

```bash
curl -i http://localhost:8080/api/unknown
```

```text
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown"}}
```

All seven errors use the same JSON structure:
an error object containing status, message and optional details.

### 3. Task filtering and pagination

The following tests were performed before creating the
additional persistence test task. There were seven tasks.

#### Status filter

```bash
curl -sS 'http://localhost:8080/api/tasks?status=todo' | python3 -m json.tool
```

Observed response fields:

```json
{
    "page": 1,
    "limit": 10,
    "total": 3
}
```

Returned tasks:

| Title | Status |
| --- | --- |
| Solve 5 graph problems | todo |
| Practice aggregation queries | todo |
| Write compose.yaml | todo |

All three returned tasks have the requested status.

#### Course filter

```bash
curl -sS "http://localhost:8080/api/tasks?course=$COURSE_ID" | python3 -m json.tool
```

Observed response fields:

```json
{
    "page": 1,
    "limit": 10,
    "total": 4
}
```

Returned tasks:

| Title | Course |
| --- | --- |
| Write compose.yaml | WEB101 |
| Build the React client | WEB101 |
| Write the central error handler | WEB101 |
| Split app.js and server.js | WEB101 |

All four tasks belong to WEB101.

#### Pagination

```bash
curl -sS 'http://localhost:8080/api/tasks?page=1&limit=2' | python3 -m json.tool

curl -sS 'http://localhost:8080/api/tasks?page=2&limit=2' | python3 -m json.tool
```

Page one response fields:

```json
{
    "page": 1,
    "limit": 2,
    "total": 7
}
```

Page one returned:

- Solve 5 graph problems
- Practice aggregation queries

Page two response fields:

```json
{
    "page": 2,
    "limit": 2,
    "total": 7
}
```

Page two returned:

- Read about indexes
- Write compose.yaml

Both pages contain two different tasks, while total
remains seven.

#### Invalid pagination

```bash
curl -i 'http://localhost:8080/api/tasks?page=0'
```

```text
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid page","details":[{"field":"page","message":"page must be a positive integer"}]}}
```

### 4. Volume persistence

A new task was created before stopping the stack.

```bash
curl -i -X POST http://localhost:8080/api/tasks \
  -H 'Content-Type: application/json' \
  -d "{\"title\":\"Persistence test task\",\"course\":\"$COURSE_ID\",\"status\":\"todo\"}"
```

Actual response:

```text
HTTP/1.1 201 Created
{"title":"Persistence test task","course":{"code":"WEB101","name":"Web Programming","id":"6b22fae31aa0dec5634b802c"},"status":"todo","createdAt":"2026-12-16T21:07:04.734Z","updatedAt":"2026-12-16T21:07:04.734Z","id":"6b22fd78311d8d628d8a44ef"}
```

The containers were removed and recreated:

```bash
docker compose down
docker compose up -d --wait
docker compose ps
```

The same task was requested again:

```bash
curl -i http://localhost:8080/api/tasks/6b22fd78311d8d628d8a44ef
```

```text
HTTP/1.1 200 OK
{"title":"Persistence test task","course":{"code":"WEB101","name":"Web Programming","id":"6b22fae31aa0dec5634b802c"},"status":"todo","createdAt":"2026-12-16T21:07:04.734Z","updatedAt":"2026-12-16T21:07:04.734Z","id":"6b22fd78311d8d628d8a44ef"}
```

```bash
curl -fsS http://localhost:8080/api/tasks | python3 -c 'import sys,json; print("Total tasks:",json.load(sys.stdin)["total"])'
```

```text
Total tasks: 8
```

The task retained its original ID and data because MongoDB
uses a named volume. Running `docker compose down -v`
would have removed that volume and its stored data.

### 5. Client-side route refresh

I opened the WEB101 course page in the browser through
nginx at port 8080 and refreshed the page.

The course page loaded successfully again and displayed
the course information and its four tasks.

The nginx try_files fallback serves index.html for
client-side routes, allowing React Router to render
the requested course page.

### 6. Deliberate API failure

```bash
docker compose stop api
docker compose ps
curl -i http://localhost:8080/api/tasks
```

Actual response:

```text
HTTP/1.1 502 Bad Gateway
Server: nginx/1.30.9
Content-Type: text/html
```

MongoDB and nginx remained running, but nginx could not
connect to the stopped upstream API. The 502 response
was generated by nginx rather than the Express error handler.

The API was started again:

```bash
docker compose start api
docker compose ps
curl -i http://localhost:8080/api/health
```

```text
HTTP/1.1 200 OK
{"status":"ok"}
```

The API returned to a healthy state.

### 7. MongoDB authentication

Without authentication:

```bash
docker compose exec mongo mongosh --quiet --eval 'db.getSiblingDB("study-tracker").courses.findOne()'
```

```text
MongoServerError: Command find requires authentication
```

With authentication:

```bash
docker compose exec mongo sh -c 'mongosh --quiet --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.getSiblingDB(\"study-tracker\").courses.countDocuments()"'
```

```text
3
```

The unauthenticated query was rejected, while the
authenticated query returned the three existing courses.
The credentials are read from container environment
variables instead of being written in the README.

### Additional test: Seed idempotency

```bash
docker compose exec api node seed.js
```

Initial execution on an empty database:

```text
Seed finished: 3 new course(s), 7 new task(s).
```

Repeated execution:

```text
Seed finished: 0 new course(s), 0 new task(s).
```

The seed script uses upserts and natural keys to avoid
creating duplicate courses and tasks.


## Reasoning questions

## Self-study notes

## Challenges
