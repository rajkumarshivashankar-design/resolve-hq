# ResolveHQ — Next Steps

## Current Phase: Backend Foundation

### Step 1: Initialize Backend
- Initialize the Node.js project.
- Install Express and required dependencies.
- Create and run the initial Express server.

### Step 2: Database Setup
- Configure PostgreSQL.
- Install and configure Prisma.
- Translate the planned database design into Prisma models.
- Create the initial database migration.
- Verify relationships and constraints.

### Step 3: Authentication
- Implement customer registration.
- Implement login and logout.
- Hash passwords securely.
- Generate and verify JWTs.
- Store JWTs in HttpOnly cookies.
- Implement authentication middleware.
- Implement role-based authorization.

### Step 4: Ticket Management
- Create tickets.
- List tickets with role-based filtering.
- Retrieve individual tickets.
- Update ticket descriptions where permitted.
- Implement valid status transitions.
- Implement priority changes.

### Step 5: Assignment and SLA
- Implement workload-based agent assignment.
- Handle concurrent assignment safely.
- Calculate SLA deadlines.
- Track first response and resolution.
- Handle overdue tickets.

### Step 6: Comments and History
- Add public comments.
- Implement comment editing restrictions.
- Record ticket and comment changes.
- Display activity history to authorized users.

### Step 7: Testing
- Test successful operations.
- Test invalid inputs.
- Test authentication failures.
- Test unauthorized access.
- Test ticket ownership restrictions.
- Test assignment and SLA edge cases.

### Step 8: React Frontend
- Initialize React.
- Build authentication pages.
- Build customer, agent, and admin interfaces.
- Connect the frontend to the backend.

### Immediate Next Task

Initialize the Node.js backend project.