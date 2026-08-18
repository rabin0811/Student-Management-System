# ISMT College — Student Management System (Cloud Computing Assignment)

A three-tier web application for ISMT College, built for the Unit 28 Cloud Computing
assignment. Deployed first locally, then migrated to Microsoft Azure.

## Architecture

| Tier      | Technology                         | Directory    |
|-----------|------------------------------------|--------------|
| Frontend  | HTML + CSS + JavaScript (static)   | `frontend/`  |
| Backend   | Flask (Python) REST API            | `backend/`   |
| Database  | PostgreSQL 18                      | `database/`  |

## Running locally (Windows)

### 1. Database

```powershell
# path to your psql binary, e.g.
$env:PGPASSWORD="postgres"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -f database\schema.sql
```

Creates the `student_management` database with all 6 tables and seed data.

### 2. Backend (serves the API **and** the website)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\python app.py          # everything on http://localhost:5000
```

- On startup the app runs `backend/init_db.py` — creates all tables and seeds
  sample data if the database is empty (so a fresh Azure DB also boots itself).
- Connection settings come from environment variables (see `backend/db.py`):
  `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
  (defaults: localhost/5432/student_management/postgres/postgres).

### 3. Open the site

Open **http://localhost:5000/home.html** — Flask serves both the static frontend
and the API from the same origin (see `backend/app.py` `FRONTEND_DIR`).

For local cross-origin testing only, you may also run `python -m http.server 8080`
inside `frontend/` and set `window.API_URL` in `frontend/config.js`.

The API URL is configured in `frontend/config.js` (`window.API_URL`,
default same-origin `""` — no change needed for local or Azure).

## Demo accounts (password: `ismt123`)

| Role    | Email                          |
|---------|--------------------------------|
| Admin   | admin@ismt.edu.np / admin      |
| Teacher | rajesh@ismt.edu.np             |
| Student | alice@student.ismt.edu.np      |

On the login page the **teacher/student email is a dropdown** pre-loaded with the
real accounts (default: first account selected) — new accounts created by the
admin appear automatically.

## Subjects & modules (course -> subject linking)

- Every course (BSc IT, BBA, BHM, BSc Cyber Security, BSc Computer Science, MBA,
  MSc Computing) has its **subject modules** stored in the `modules` table
  (course + semester + module), seeded from the real ISMT programmes.
- **Teachers** are linked to the subjects they teach (`teacher_modules`): the
  admin manages this via the "Subjects Taught" button in the Teacher Directory;
  the teacher dashboard shows "My Subjects" and its review/result forms use
  dropdowns of the linked subjects.
- **Students** are linked to the subjects they are enrolled in
  (`student_modules`): new students are auto-enrolled into every module of their
  course; the admin can adjust enrolment via the "Modules" button; the student
  portal shows "My Modules" with marks/grade when a result exists.

## Azure deployment

See **`AZURE_DEPLOYMENT.md`** — the full step-by-step lab runbook (VNet, NAT,
NSGs, PostgreSQL, VMSS + autoscale, Load Balancer, open-source Docker/Portainer
implementation, screenshots list, cost and teardown).

## Screenshot checklist (for the report)

1. `psql` running schema.sql (table creation output)
2. PostgreSQL service / pgAdmin showing the 6 tables
3. Flask terminal running on :5000
4. Login page (role tabs)
5. Admin dashboard with stats + student directory
6. Add/edit/delete student modal
7. Results table with grades (view for a student)
8. Teacher directory + assign-students modal
9. Messages / inquiries inbox
10. Home page (public stats + testimonials)
11. Contact page form submission → appears in admin inbox
