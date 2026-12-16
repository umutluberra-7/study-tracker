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



### Additional test: Clean clone verification

On December 17, 2026, I cloned the repository into a
separate directory and configured a new .env file
with a newly generated MongoDB password.

The following commands were used:

```bash
git clone https://github.com/umutluberra-7/study-tracker.git study-tracker-clean-test
cd study-tracker-clean-test
cp .env.example .env
```

After configuring the environment variables:

```bash
docker compose up -d --build
docker compose ps
curl -i http://localhost:8080/api/health
```

MongoDB and the API became healthy, nginx started
successfully, and a new MongoDB volume was created.
The build reused existing Docker cache layers.

Actual health response:

```text
HTTP/1.1 200 OK
{"status":"ok"}
```

The seed script was executed twice:

```bash
docker compose exec api node seed.js
docker compose exec api node seed.js
```

Actual output:

```text
Seed finished: 3 new course(s), 7 new task(s).
Seed finished: 0 new course(s), 0 new task(s).
```

The courses endpoint returned three courses and
the tasks endpoint returned seven tasks.

Browser verification:

- The application loaded successfully.
- Three courses and seven tasks were displayed.
- The WEB101 course page opened correctly.
- Four WEB101 tasks were displayed.
- Refreshing the course page did not produce a 404 error.

The clean clone test was successful.

## Reasoning questions

### 1. Why are app.js and server.js separate files?

I think separating these files makes the backend easier
to understand and maintain. The app.js file contains the
Express application, routes and middleware, while server.js
handles the database connection and starts the server.
This also makes it possible to test the Express application
without starting the actual server.

### 2. Why must the error-handling middleware be registered last?

Express processes middleware in the order it is registered.
If the error handler is placed before the routers, it cannot
catch errors passed from those later routes.
Having one error handler also means I do not need to write
a different error response in every route.
During my curl tests, I could see that different errors
returned the same JSON structure.

### 3. Why does refreshing a client-side route cause a 404, and how does try_files fix it?

When I open a course page through React Router, React handles
the navigation without requesting a new HTML file.
However, refreshing the page sends the URL directly to nginx.
There is no actual file for that course URL, so nginx would
normally return a 404.
The try_files configuration returns index.html instead,
allowing React Router to display the correct page.
I checked this by refreshing the WEB101 course page.

### 4. Why does the API connect to mongo:27017 instead of localhost?

Inside a Docker container, localhost refers to that container
itself, not to my computer or another container.
Since MongoDB runs in a separate container, the API needs
to use the mongo service name.
Docker Compose allows the containers to find each other
through their service names on the internal network.

### 5. Why should the database have no published port?

MongoDB only needs to communicate with the API, so there
is no reason to expose its port to the outside world.
Publishing the database port would create an unnecessary
security risk.
Docker can configure its own networking and firewall rules,
so relying only on the host firewall may not be enough.
In my project, only nginx publishes a port, and MongoDB
also requires authentication.

### 6. Serving React from Express versus nginx

For a small project, I would consider serving the React
build directly from Express because it is simpler to manage.
However, nginx is designed to serve static files efficiently
and can also work as a reverse proxy.
For a larger application, I would prefer separating the
frontend and backend responsibilities.
In this project, nginx serves React and forwards API
requests to Express.

### 7. What is the difference between docker compose down and docker compose down -v?

The normal docker compose down command removes the
containers and network but keeps the named volume.
Adding -v also removes the Compose-managed named volume,
which would delete the stored MongoDB data in this project.
I tested the normal down command by creating a task,
restarting the containers and checking that the same
task was still available.

## Self-study notes

### 1. Waiting for MongoDB in Docker Compose

Starting a container does not always mean its service is ready.
A healthcheck checks whether MongoDB is ready to accept requests.
With depends_on and service_healthy, the API waits for MongoDB.
Another option is retrying the database connection in the application.
I used the healthcheck approach in my Compose configuration.

Reference: https://docs.docker.com/compose/how-tos/startup-order/

### 2. Pagination with Mongoose

The sort method keeps the results in a consistent order.
The skip method skips records from previous pages.
The limit method controls how many records are returned.
The countDocuments method gives the total number of matching records.
I used a maximum limit of 50 to avoid unnecessarily large requests.

Reference: https://mongoosejs.com/docs/api/query.html

### 3. Docker Compose environment handling

The env_file option loads environment variables into a container.
The environment option defines variables passed to a service.
Variable interpolation replaces expressions such as ${VARIABLE}
with values available to Compose, including those from the root .env.
In my project, I used interpolation and environment to configure MongoDB.

Reference: https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/

## Challenges

### Organizing the backend

One part of this project was separating the backend into
different files instead of putting everything in one place.
Working with models, routers, middleware and configuration
helped me understand the purpose of each part of the application.
It also made it easier to work on one feature at a time.

### Testing API errors

Testing the API took some time because I needed to check
more than just successful requests.
I sent invalid JSON, invalid IDs and duplicate course codes
using curl and checked the returned status codes.
Seeing the actual responses in the terminal helped me
understand why consistent error handling is useful.

### Docker networking and configuration

The Docker part involved several things working together:
the React client, Express API and MongoDB.
An important difference was that localhost inside a container
does not work the same way as localhost on my computer.
Using service names, environment variables and healthchecks
helped the services communicate and start in the correct order.

### React Router and nginx

I tested the course page by opening it directly in the
browser and refreshing it.
The nginx configuration needed to support React Router
while still forwarding API requests to Express.
Checking the page in the Docker environment helped me
understand the purpose of the try_files fallback.

### Checking what happens when the API stops

I stopped only the API container and sent another request
through nginx.
The response was 502 Bad Gateway.
After starting the API again, the health endpoint returned
200 OK.
This test showed me the difference between nginx being
available and the backend actually being available.

### Keeping database records

I wanted to check whether my data would disappear after
removing the containers.
I created a test task, ran docker compose down and started
the application again.
The task was still there with the same ID.
This was a useful way to see how a Docker volume works.

### Testing the project from a clean clone

Before finishing the assignment, I cloned my GitHub
repository into a separate folder on my Mac.
I created a new environment file and started the Docker stack
with a new database volume.
The first seed created three courses and seven tasks,
while the second seed created no additional records.
I also checked the application and course page in the browser.

### Git and the development process

I worked on the project in stages over several days,
starting with the backend and continuing with the frontend,
Docker configuration and documentation.
I used Git commits to keep track of these stages.
Before finishing, I also checked that my real environment
files, dependencies and generated files were not tracked.

### Final thoughts

This assignment helped me connect different parts of web
development in a single project.
The testing process was especially useful because it showed
how the application behaves when something goes wrong,
not only when everything works correctly.
