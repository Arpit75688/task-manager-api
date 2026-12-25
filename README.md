# Task Manager REST API

A backend REST API for managing tasks — create, list, update and delete tasks, each with a title, description, status (pending / in-progress / done), priority (low / medium / high) and due date. Tasks can be filtered by status, priority and search text.

**Tech stack:** Node.js + Express.js, SQL database (SQLite file, MySQL-style queries), input validation, structured error handling, Postman collection.

## Features

- Full CRUD with correct status codes (201 on create, 204 on delete, 404 when missing)
- Input validation before anything reaches the database — invalid input returns 400 with a clear message
- Parameterized SQL queries throughout, so user input can never alter a query (no SQL injection)
- Filtering by status, priority and search text
- Database-level CHECK constraints on status/priority as a second line of defence
- Automated test script plus a ready-to-import Postman collection

## Getting started

```bash
npm install
npm start        # http://127.0.0.1:4100
npm test         # boots the server and checks every endpoint
```

The `tasks.db` database file is created automatically. To try the API in Postman, import `postman/Task-Manager-API.postman_collection.json` and run the requests in order.

## Project structure

- `src/server.js` — the whole API: table creation, validation, all routes, error handling
- `test-api.js` — automated tests: create, invalid input returns 400, list filters, update, get, delete, missing task returns 404
- `postman/Task-Manager-API.postman_collection.json` — prepared Postman requests

## API

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/tasks?status=pending&priority=high&search=dsa` | List tasks, with filters |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create task (201) |
| PUT | `/api/tasks/:id` | Update task (only sent fields change) |
| DELETE | `/api/tasks/:id` | Delete task (204) |

Invalid input returns `400` with a clear error message; a missing task returns `404`.
