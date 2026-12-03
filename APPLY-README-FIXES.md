# Apply the README fixes

1. Download and extract this ZIP.
2. Copy its contents into C:\xampp\htdocs\it304-3c-micabalo-brent-anthony. When asked, replace the matching files.
3. This update changes source code, secures the old starter notes.php route, and includes a fresh production build in frontend/dist. It does not change the database schema. Do not re-import database.sql just for this update; importing it resets the sample tables.
4. Open a terminal in the project frontend folder and run npm run build. This refreshes frontend/dist from the current source.
5. Follow POSTMAN-VERIFICATION.md for the required role, CRUD, revision-limit, report, and phone checks.
6. In the project root, check git status, commit the intended files on dev, and push the branch to the repository you intend to use. Then open a pull request from dev to main.

Do not add mobile-app/ to this website release unless your instructor separately asks for the Expo project. The README stack is React/Vite for the website.