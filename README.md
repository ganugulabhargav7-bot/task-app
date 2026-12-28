# Task App

Express + MongoDB, with a plain HTML/JS page on top.

## Run

Needs Node 20.6+ and Docker (or any MongoDB; put its address in `.env`).

1. `npm install`
2. Copy `.env.example` to `.env` and set `JWT_SECRET`
3. `npm run db` (starts MongoDB)
4. `npm start`, then open http://localhost:3000

The first account you register becomes the admin.

## API

Everything is JSON. Send `Authorization: Bearer <token>` on all routes except register and login.

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| POST | /api/auth/register | anyone | name, email, password |
| POST | /api/auth/login | anyone | email, password |
| GET | /api/auth/me | logged in | |
| POST | /api/tasks | logged in | title |
| GET | /api/tasks | own tasks (admin: all) | |
| GET | /api/tasks/:id | owner or admin | |
| PUT | /api/tasks/:id | owner or admin | title, done |
| DELETE | /api/tasks/:id | owner or admin | |
| GET | /api/users | admin | |
| DELETE | /api/users/:id | admin | |
| GET | /api/weather?city=London | logged in | |

Weather comes from [Open-Meteo](https://open-meteo.com/).
