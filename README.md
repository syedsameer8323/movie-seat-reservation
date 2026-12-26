# Velvet Row: Movie Seat Reservation System
React (Vite) + Django + MySQL. Tested with Postman.

## Run locally (Python 3.10+, Node 20+, MySQL 8)
1. In MySQL: `CREATE DATABASE cinema;`
2. Backend (PowerShell; on macOS/Linux use `export DB_PASSWORD=...` and `source venv/bin/activate`)
       cd backend
       python -m venv venv
       venv\Scripts\activate
       pip install -r requirements.txt
       $env:DB_PASSWORD="your_mysql_password"
       python manage.py migrate
       python manage.py seed
       python manage.py runserver
3. Frontend (second terminal): `cd frontend`, `npm install`, `npm run dev`, open http://localhost:5173

`database/schema.sql` is the database creation script for submission. The app creates the same tables with `migrate`, so do not run both on one database.

## Deploy (all free)
1. Push this folder to a GitHub repository.
2. Database: sign up at tidbcloud.com, create a **Starter** instance (MySQL compatible, no card). Open Connect, note host, user, password, then run `CREATE DATABASE cinema;` in its SQL editor.
3. Backend: render.com, New > Web Service, pick the repo.
   - Root directory: `backend`, instance type: Free
   - Build: `pip install -r requirements.txt && python manage.py migrate && python manage.py seed`
   - Start: `gunicorn config.wsgi`
   - Environment: `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=cinema`, `DB_SSL=1`, `SECRET_KEY=<long random text>`, `PYTHON_VERSION=3.12.8`
   - Check: `https://<name>.onrender.com/api/movies` returns JSON.
4. Frontend: Render > New > Static Site, same repo. Root `frontend`, build `npm install && npm run build`, publish `dist`. Under Redirects/Rewrites add source `/api/*`, destination `https://<backend>.onrender.com/api/*`, action Rewrite.
5. Submit the static site link. The free backend sleeps when idle, so open the site a minute or two before evaluation.

## Test
- Postman: import `postman/collection.json`, set the `base` variable to your backend URL, use Run collection on a fresh database (on later runs change the request_id values).
- Concurrency: `python backend/race_test.py https://<name>.onrender.com 2 D5` should print one 201 and four 409.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/movies | Movies |
| GET | /api/movies/{id}/seats | Seats and availability |
| POST | /api/bookings | Reserve seats |
| GET | /api/bookings/{BK id} | Booking details |
| DELETE | /api/bookings/{BK id} | Cancel (status changes, record is kept) |
| GET | /api/users/{email}/bookings | User history |

## How to explain it
- **Concurrency:** seats are claimed with one `UPDATE ... WHERE holder_id IS NULL` inside a transaction. The database locks the rows, so only one request updates them; the other gets fewer rows, rolls back and receives 409.
- **Duplicates:** each request carries a `request_id` with a UNIQUE column; a repeat returns the original booking.
- **Cancellation:** a conditional update from CONFIRMED to CANCELLED, so a second cancel gets 409; seats are released in the same transaction.
- **Rules:** price, discount, six-seat limit and show-start check are enforced on the server.
- **Limitation:** users are identified by email, without login (the paper does not ask for authentication).

## Screenshots
Add to `screenshots/`: movies, seat selection, confirmation, history (with a cancelled booking), Postman run.
