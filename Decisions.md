# ResolveHQ — Technical Decisions and Reasoning

This document records what we chose, why we chose it, and the trade-offs involved.

## 1. Database Design

### PostgreSQL + Prisma

- **Decision:** PostgreSQL as the database and Prisma as the ORM.
- **Reason:** PostgreSQL provides relational data, foreign keys, constraints, and transactions. Prisma makes database operations easier to write and provides type-safe queries.
- **Trade-off:** Prisma adds an abstraction layer. We still need to understand SQL, relationships, indexes, and transactions.

### Four initial tables

- **Decision:** User, Ticket, Comment, TicketActivity.
- **Reason:** Each table represents a distinct entity. Separating them avoids repeating user or comment data across tickets and gives us a place to preserve ticket history.
- **Trade-off:** More relationships and queries to manage than putting everything into one table.

### UUID primary keys

- **Decision:** Use UUIDs for primary keys.
- **Reason:** IDs can be generated without relying on a sequential database counter and are harder to guess than simple incremental IDs.
- **Trade-off:** UUIDs are larger and less readable than integer IDs. UUIDs do not replace authorization checks.

## 2. User Management

### Role-based users

- **Decision:** CUSTOMER, AGENT, ADMIN roles.
- **Reason:** Each role has different responsibilities and permissions. One User table avoids maintaining separate user records for each role.
- **Trade-off:** Backend authorization must carefully enforce role-specific access.

### Customer-only public registration

- **Decision:** Public registration creates CUSTOMER accounts only. Admin creates agents and other admins.
- **Reason:** Otherwise, anyone could register as an agent or admin and gain privileges.
- **Trade-off:** Staff accounts need an administrative creation process.

### Deactivation instead of deletion

- **Decision:** Set `isActive = false` instead of deleting users.
- **Reason:** Existing tickets, comments, and activity records must retain their original authors and ownership history.
- **Trade-off:** Queries and authentication must check whether an account is active.

## 3. Ticket Management

### Separate customer and assigned-agent relationships

- **Decision:** Each ticket has a `customerId` and a nullable `assignedAgentId`.
- **Reason:** The creator and the person handling the ticket are different users. An agent may not be available at creation time.
- **Trade-off:** We must handle unassigned tickets and validate both relationships.

### Status lifecycle

- **Decision:** OPEN → IN_PROGRESS → RESOLVED → CLOSED. Customers can reopen resolved tickets.
- **Reason:** A ticket should move through an understandable support lifecycle. Reopening handles cases where the issue was not actually fixed.
- **Trade-off:** Backend rules must prevent invalid status transitions.

### No physical ticket deletion

- **Decision:** Close tickets instead of deleting them.
- **Reason:** Historical tickets are useful for accountability and analytics.
- **Trade-off:** Old records remain in the database, so filtering and pagination matter.

### Lock ticket description after first agent response

- **Decision:** Customers can edit the description only before the agent's first public response.
- **Reason:** Once support work begins, silently changing the original issue could create confusion or disputes.
- **Trade-off:** Customers must explain later changes through comments.

## 4. Automatic Assignment

- **Decision:** Assign new tickets to the active agent with the fewest unresolved tickets.
- **Reason:** This is a simple workload-balancing strategy that avoids sending every ticket to the same agent.
- **Trade-off:** Ticket counts do not represent actual effort or complexity. Concurrent ticket creation can also produce inaccurate assignments unless handled safely with database transactions or locking.

- **Decision:** Count OPEN and IN_PROGRESS tickets as workload.
- **Reason:** These tickets still require attention. RESOLVED and CLOSED tickets do not.
- **Trade-off:** The strategy is based on ticket quantity, not estimated workload.

- **Decision:** Leave tickets unassigned if no active agent is available.
- **Reason:** Assigning work to an inactive or nonexistent agent would be incorrect.
- **Trade-off:** Admins need to monitor and assign unassigned tickets.

## 5. SLA Tracking

### Priority-based deadlines

- **Decision:** HIGH = 1-hour response / 8-hour resolution; MEDIUM = 4-hour response / 24-hour resolution; LOW = 8-hour response / 48-hour resolution.
- **Reason:** Different priorities should have different service targets.
- **Trade-off:** These are simplified elapsed-hour targets, not business-hour calculations.

### Store deadlines on each ticket

- **Decision:** Store `firstResponseDueAt` and `resolutionDueAt` on Ticket.
- **Reason:** Each ticket retains the exact deadlines calculated for it, making overdue checks and reporting straightforward.
- **Trade-off:** Priority changes require deadline recalculation.

### First response means first public agent comment

- **Decision:** A status change does not count as a first response.
- **Reason:** Moving a ticket to IN_PROGRESS does not prove that the customer received a response.
- **Trade-off:** Comment creation must reliably update `firstRespondedAt`.

### Recalculate deadlines from original creation time

- **Decision:** Priority changes use the ticket's original creation time as the calculation anchor.
- **Reason:** Changing priority should not silently give a ticket extra time.
- **Trade-off:** Raising priority can make a ticket immediately overdue.

## 6. Comments and Activity History

### Separate Comment and TicketActivity tables

- **Decision:** Store comments separately from activity records.
- **Reason:** A customer-facing conversation and an audit trail serve different purposes. Comments contain messages; activities record system and ticket changes.
- **Trade-off:** Some actions require writing to multiple tables, ideally within one database transaction.

### Preserve edits

- **Decision:** Store old and new content in activity records when ticket descriptions or comments are edited.
- **Reason:** Overwriting content without a history makes it impossible to understand what changed.
- **Trade-off:** Audit records consume additional storage and need careful access control.

### No comment deletion

- **Decision:** Do not provide a comment deletion endpoint in the first version.
- **Reason:** Deleting conversation records undermines accountability.
- **Trade-off:** Incorrect comments cannot simply disappear; corrections need another comment or an edit where permitted.

## 7. Authorization

### Enforce access in the backend

- **Decision:** Customers see their own tickets, agents see their assigned tickets, and admins see all tickets.
- **Reason:** Frontend restrictions can be bypassed. The backend must decide whether a user is allowed to access a resource.
- **Trade-off:** Every relevant endpoint needs correct authorization and ownership checks.

### One shared ticket-list endpoint

- **Decision:** Use GET /api/tickets for all three roles.
- **Reason:** The backend can identify the authenticated user and filter tickets based on their role, avoiding duplicated list endpoints.
- **Trade-off:** The filtering logic must be well-tested to prevent data leaks.

## 8. Authentication

### JWT in an HttpOnly cookie

- **Decision:** Use JWT authentication with an HttpOnly cookie.
- **Reason:** JWT allows the backend to verify a signed identity token. HttpOnly prevents ordinary browser JavaScript from reading the cookie.
- **Trade-off:** Cookie-based authentication requires appropriate CSRF protection, cookie settings, expiry, and logout handling. HttpOnly does not prevent every type of attack.

### Check current user status and role

- **Decision:** After verifying the token, the backend checks the user's current database record.
- **Reason:** A deactivated user or demoted admin should not retain old permissions just because an earlier token is still valid.
- **Trade-off:** This adds a database lookup to authenticated requests.

## 9. Scope

- **Decision:** No microservices, real-time chat, payments, Kubernetes, AI integration, or complex notification infrastructure in version one.
- **Reason:** These features add complexity without being necessary to demonstrate the core support workflow.
- **Trade-off:** The first version will have fewer features, but we can implement its core functionality properly.

---

## Interview Revision

For every major decision, practise answering:

1. What problem were we solving?
2. Why did we choose this approach?
3. What alternative could we have chosen?
4. What is the trade-off or failure case?

If you can answer those four questions, you understand the decision rather than merely memorizing it.