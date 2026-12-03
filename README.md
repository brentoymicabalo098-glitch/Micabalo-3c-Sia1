## My system: DisenyoDesk: Information Office Design Requests

**Developer:** Brent Anthony Micabalo (BSIT-3C)

### The problem in my own words

The municipal information office handles design requests from every department, but right now 
everything comes in through chat messages with no clear deadlines or tracking. This makes it hard 
to know what's urgent, who's working on what, and how many revisions a request has already gone 
through. Requests often get delayed because there's no structured way to follow their progress from 
submission to approval. DisenyoDesk fixes this by giving every request a clear status, a revision 
history, and a deadline that everyone involved can see.

### Roles
| Role | What they can do |
| --- | --- |
| Requesting office | Submits new design requests and gives feedback only on their own requests |
| Designer | Works on requests assigned to them and uploads design files per version |
| PIO head | Assigns requests to designers and can approve extra revision rounds |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Requests | id, title, details, due_date, requesting_office_id, designer_id, status, revision_rounds_allowed, created_at |
| Design files | id, request_id, version_number, file_path, uploaded_by, uploaded_at |
| Revisions | id, request_id, round_number, feedback, requested_by, created_at |

### Key feature
The PIO head can also view a report showing turnaround days for each completed request and the average turnaround time per designer.
Each request is allowed a fixed number of revision rounds, and once that limit is reached the system 
blocks further revision requests unless the PIO head approves an extra round. This has to be enforced 
in PHP, not just hidden in React, because a user could otherwise bypass the UI and call the API 
directly to submit unlimited revisions.

### Rules (who can do what)
- A requesting office can only view and give feedback on their own requests, not other offices' requests
- A designer can only update requests that are assigned to them
- Only the PIO head can assign a request to a designer or approve extra revision rounds beyond the set limit
## Run and verify the website

1. Start Apache and MySQL in XAMPP.
2. In phpMyAdmin, create or select the database named it304_local, then import database.sql if it has not been created yet. Importing this file again resets its sample tables and data.
3. Copy api/config.local.example.php to api/config.local.php and fill in the local MySQL settings. This local file is ignored by Git.
4. In a terminal, open frontend and run npm install once, then npm run dev.
5. Open the local address printed by Vite and sign in with a sample account from frontend/README-SETUP.md.

### Requirement coverage

- React/Vite website, PHP endpoints, and MySQL schema/sample data are under frontend/, api/, and database.sql.
- The Requests, Design files, and Revisions resources support create, read, update, and delete operations through their PHP APIs.
- PHP checks the signed-in role and record ownership. Offices see their own requests, designers see their assigned requests, and the PIO head can assign work and approve extra revision rounds.
- PHP enforces the revision limit even when a request is sent directly through Postman.
- The PIO report shows turnaround days for completed requests and the average per designer.
- The request list searches and filters results and uses 20-item server-side pages.
- SQL values use PDO prepared statements. Database passwords live in ignored local/server configuration, not in the frontend.
- Responsive CSS supports laptop and phone widths.

### Before release

Use POSTMAN-VERIFICATION.md to check each role and CRUD action, then check the website at laptop and phone widths. Build the production website from frontend with npm run build so frontend/dist/ contains the current source. Work on dev, push that branch, and open a pull request from dev to main; release only after the pull request is reviewed and merged.