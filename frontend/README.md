# DisenyoDesk website connected to the PHP API

Copy `App.jsx` and `App.css` into `frontend/src/`. Copy `api.js` into the same folder, replacing the existing helper. Keep the existing `main.jsx` and `index.html`.

The website signs users in through `POST /api/auth.php`, reads requests from `GET /api/requests.php`, submits requesting-office requests through `POST /api/requests.php`, and logs out through `DELETE /api/auth.php`. The API returns the session cookie; the helper sends same-origin cookies automatically.

Run the Vite frontend from the existing `frontend` folder with `npm run dev`. The PHP API must be served by XAMPP.
