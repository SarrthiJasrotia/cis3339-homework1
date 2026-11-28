# CIS 3339 Homework 1 — Student Management System

Manage students, courses, and enrollments in a Vue 3 application. Express serves the production frontend and REST API, and MongoDB stores all records.

## Requirements

- Node.js 20 or newer and npm
- MongoDB Community Edition installed locally (tested with MongoDB 7)
- A modern browser

## Run locally

1. Start MongoDB Community Edition. If it was installed as a service, start that service (for example, `sudo systemctl start mongod` on Linux or `net start MongoDB` from an administrator terminal on Windows). On macOS, use `brew services start mongodb-community@7.0` if you installed that Homebrew formula. Alternatively, run `mongod --dbpath <existing-data-directory> --bind_ip 127.0.0.1` in a separate terminal.
2. From the repository root, run:

   ```sh
   npm ci
   npm run build
   npm start
   ```

3. Open [http://localhost:3000](http://localhost:3000).

The tracked `.env` sets `MONGODB_URI=mongodb://127.0.0.1:27017/cis3339_homework1` and `PORT=3000`. No database preparation or seed data is required. Startup creates the collections and unique indexes, and records stay in MongoDB after the server restarts.

For frontend development, keep `npm start` running and launch `npm run dev` in a second terminal. Vite proxies API requests to port 3000.

## App features

- **Students** — Add students, search by name or ID, view contact details, and delete by student ID.
- **Courses** — Add courses, view the course list, and delete by course ID.
- **Enrollments** — Choose a saved student and course, enroll the student, and view a course roster.

Student and course IDs are unique, and each student/course pair can appear only once. Deleting a student or course removes its enrollments. The app is configured for one local Express server, which processes relationship changes in order so enrollment and deletion requests cannot overlap.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/students?search=John` | List or search students |
| POST | `/api/students` | Add a student with `name`, `id`, `phone`, and `zip` |
| DELETE | `/api/students/:id` | Delete a student and related enrollments |
| GET | `/api/courses` | List courses |
| POST | `/api/courses` | Add a course with `id` and `name` |
| DELETE | `/api/courses/:id` | Delete a course and related enrollments |
| POST | `/api/enrollments` | Enroll an existing `studentId` in an existing `courseId` |
| GET | `/api/courses/:id/students` | List students enrolled in a course |
