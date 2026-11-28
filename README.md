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