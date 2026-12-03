# Postman verification checklist

Base URL for XAMPP: http://localhost/it304-3c-micabalo-brent-anthony/api

For each role, send POST {{baseUrl}}/auth.php with raw JSON credentials from frontend/README-SETUP.md. Postman keeps the PHP session cookie for later calls. Log out with DELETE {{baseUrl}}/auth.php before switching roles.

## 1. Requests

| Role | Request | Expected |
| --- | --- | --- |
| Planning office | GET {{baseUrl}}/requests.php?page=1&limit=20&q=Poster | 200; only Planning Office rows; response has data, page, limit, and total |
| Health office | GET {{baseUrl}}/requests.php | 200; only Health Office rows |
| Designer | GET {{baseUrl}}/requests.php | 200; only requests assigned to that designer |
| PIO head | GET {{baseUrl}}/requests.php | 200; all requests |
| Requesting office | POST {{baseUrl}}/requests.php, JSON {"title":"Postman test","details":"Delete after testing","due_date":"2026-12-20"} | 201; response includes the new request id |
| Requesting office | PUT {{baseUrl}}/requests.php?id=3, JSON {"title":"Changed"} | 403; offices cannot edit the request record |
| PIO head | PUT {{baseUrl}}/requests.php?id=3, JSON {"title":"Community Notice updated","details":"Postman edit check","due_date":"2026-12-20","designer_id":2,"status":"assigned"} | 200; PIO can edit and assign a designer |
| PIO head | DELETE {{baseUrl}}/requests.php?id=NEW_ID | 200; use the id created by the POST row above |

## 2. Design files

As the designer, upload a JPG, PNG, or PDF to POST {{baseUrl}}/design_files.php using form-data: request_id = an assigned request ID and file = a small file. Expected: 201 with version_number.

Then check:
- GET {{baseUrl}}/design_files.php returns the file only to allowed roles and scoped designers/offices.
- PUT {{baseUrl}}/design_files.php?id=FILE_ID with JSON {"version_number":2} as the PIO head returns 200.
- DELETE {{baseUrl}}/design_files.php?id=FILE_ID as the PIO head returns 200 and removes the stored upload.
- Attempt an upload as a requesting office: expected 403.

## 3. Revisions and PHP-enforced limit

Request 2 in the sample SQL already has both allowed rounds used.

1. Sign in as health@example.test.
2. Send POST {{baseUrl}}/revisions.php with JSON {"request_id":2,"feedback":"Testing the revision limit"}. Expected: 409 and an error explaining the limit was reached.
3. Sign out, sign in as pio@example.test, then send POST {{baseUrl}}/revisions_approvals.php with JSON {"request_id":2}. Expected: 201.
4. Sign back in as the Health Office and repeat the revision POST. Expected: 201 with the next round number.
5. As the Health Office, PUT {{baseUrl}}/revisions.php?id=REVISION_ID with JSON {"feedback":"Updated test feedback"}. Expected: 200.
6. DELETE {{baseUrl}}/revisions.php?id=REVISION_ID deletes only the latest round. Try an older round id and confirm it returns 409.

## 4. Reports and role blocks

- As the PIO head, GET {{baseUrl}}/reports.php returns 200 with requests and designers.
- As a requesting office or designer, GET {{baseUrl}}/reports.php returns 403.
- As a requesting office, submit feedback for a request owned by the other office. Expected: 403.
- As a designer, try updating a request assigned to a different designer. Expected: 403.
- Without a session, try GET {{baseUrl}}/requests.php. Expected: 401.

## 5. Phone and laptop check

Open the website at desktop width, then use browser Developer Tools responsive mode at about 375 by 812. Confirm the menu can scroll horizontally, cards fit the screen, and forms/buttons remain usable.

Reimporting database.sql restores the sample records, but it also deletes the sample tables first. Back up anything you need before reimporting.