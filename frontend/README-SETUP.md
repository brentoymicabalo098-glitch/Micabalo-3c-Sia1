# Disenyo Desk website update

This package contains the website files for the existing React/Vite frontend. It connects to the PHP API already in your XAMPP project; it does not change your database or PHP files.

## Before you copy

1. Keep XAMPP Apache and MySQL running.
2. In File Explorer, open your project folder: `C:\xampp\htdocs\it304-3c-micabalo-brent-anthony`.
3. Open that project's `frontend` folder, then its `src` folder.
4. Make a backup copy of the current `frontend\src\App.jsx`, `frontend\src\App.css`, and `frontend\src\api.js` somewhere safe.

## Copy these files into your project

From this package, copy:

| Package file | Replace or add in your project |
| --- | --- |
| `src\App.jsx` | `frontend\src\App.jsx` |
| `src\App.css` | `frontend\src\App.css` |
| `src\api.js` | `frontend\src\api.js` |
| `vite.config.js` | `frontend\vite.config.js` |
| `index.html` | `frontend\index.html` |

Choose **Replace the files in the destination** if Windows asks. Keep your existing `frontend\src\main.jsx`, `package.json`, and `package-lock.json`.

## Start the website

1. Open VS Code and choose **File → Open Folder**.
2. Select `C:\xampp\htdocs\it304-3c-micabalo-brent-anthony\frontend`.
3. Choose **Terminal → New Terminal**.
4. Run `npm install` once if this is the first time installing the frontend packages.
5. Run `npm run dev`.
6. Open the `Local` address printed in the terminal (usually `http://localhost:5173`).
7. Sign in with one of the sample accounts below.

## Sample sign-in accounts

The project's `database.sql` says the sample accounts use `Demo123!`:

| Role | Email | Password |
| --- | --- | --- |
| Requesting office | `planning@example.test` | `Demo123!` |
| Requesting office | `health@example.test` | `Demo123!` |
| Designer | `designer@example.test` | `Demo123!` |
| PIO head | `pio@example.test` | `Demo123!` |

If these accounts are missing from your local MySQL database, import the project's `database.sql` into the `it304_local` database. Do not re-import it into a database with work you need to keep unless you have first backed up that database.

## What the website includes

- Sign-in and sign-out through `api/auth.php` using the PHP session cookie.
- Request list, search, status filtering, and 20-item server-side pages.
- Request creation for requesting offices, designer status updates, and PIO editing/assignment/deletion.
- Versioned design-file uploads, links, version edits, and deletion. The Vite development server forwards uploaded file links through `/uploads` to the project folder.
- Revision feedback, editing, and deletion, with the API enforcing office ownership and latest-round rules.
- PIO extra-round approvals and turnaround reports per completed request and designer.
- Responsive layouts for phone and laptop screens.

The PHP API remains the authority for access and revision limits. A button being visible in the website is not a replacement for those server-side checks.
