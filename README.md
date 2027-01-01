# ResolveHQ

A full-stack support ticket management platform that automatically assigns
tickets based on agent workload, tracks service-level agreements (SLAs),
and maintains a history of ticket activity.

**[Live Demo](https://resolve-hq-seven.vercel.app/)** ·
[Report an Issue](https://github.com/rajkumarshivashankar-design/resolve-hq/issues)

## Interactive Demo

Explore the application directly without creating an account.

| Role | Experience |
|------|------------|
| Customer | Create tickets, track progress and participate in conversations |
| Agent | Manage assigned tickets, respond to customers and resolve issues |
| Admin | Monitor tickets, workloads and service deadlines across the platform |

The interactive demo uses sample data. Changes reset when you exit demo mode.

![ResolveHQ Agent Dashboard](docs/screenshots/agent.png)

## Problem Statement

Support teams often face uneven workload distribution, unclear ticket
ownership and missed response deadlines.

ResolveHQ addresses these problems through automated ticket assignment,
role-based access control and priority-based SLA tracking.

## Key Features

- **Workload-based assignment** — Automatically assigns incoming tickets
  to active agents with the fewest unresolved tickets.
- **SLA monitoring** — Tracks first-response and resolution deadlines
  independently.
- **Role-based access control** — Enforces permissions for customers,
  agents and administrators.
- **Ticket lifecycle management** — Controls ticket progression from
  creation to closure.
- **Conversation history** — Maintains communication between customers
  and support staff.
- **Activity tracking** — Records ticket creation, assignment, comments
  and status changes.
- **Dashboard analytics** — Displays active, resolved and overdue ticket
  counts with filtering and search.

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| Frontend | React 19, JavaScript, CSS, Vite |
| Backend | Node.js, Express.js 5 |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Authentication | JWT, HTTP-only cookies, bcryptjs |
| Validation | Zod |
| Rate Limiting | Express Rate Limit |
| Deployment | Vercel |
| Database Hosting | Neon |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] -->|HTTP Requests| B[Express API]
    B --> C[Authentication and Authorization]
    C --> D[Request Validation]
    D --> E[Ticket Controllers]
    E --> F[Workload Assignment]
    E --> G[SLA Calculation]
    E --> H[Activity Tracking]
    F --> I[Prisma ORM]
    G --> I
    H --> I
    I --> J[(PostgreSQL)]
```

## Core Engineering Decisions

### 1. Workload-Based Ticket Assignment

Incoming tickets are assigned according to the current workload of
eligible support agents.

The assignment process:

1. Retrieve active users with the AGENT role.
2. Count their OPEN and IN_PROGRESS tickets.
3. Identify the agent with the lowest active workload.
4. Resolve equal workloads using deterministic ID ordering.
5. Assign the ticket and record the assignment event.
6. Leave the ticket unassigned if no active agent is available.

#### Example

| Agent | Open | In Progress | Active Workload |
|-------|------|-------------|-----------------|
| Asha | 3 | 2 | 5 |
| Kabir | 1 | 1 | 2 |
| Neha | 2 | 2 | 4 |

Kabir receives the next ticket because he has the lowest active workload.

The application-level selection algorithm runs in **O(n)** time, where
n is the number of eligible agents, excluding database query costs.

This approach accounts for existing unfinished work. A limitation is that
it treats all active tickets as equally demanding.

### 2. SLA Tracking

Each ticket receives two deadlines based on its priority.

| Priority | First Response | Resolution |
|----------|---------------|------------|
| HIGH | 1 hour | 8 hours |
| MEDIUM | 4 hours | 24 hours |
| LOW | 8 hours | 48 hours |

The system stores deadlines and actual completion timestamps separately.

- **MET** — Completed within the deadline.
- **LATE** — Completed after the deadline.
- **OVERDUE** — Deadline passed without completion.
- **ON TRACK** — Work remains within the permitted time.

Separating response and resolution deadlines allows the system to
distinguish between acknowledging an issue and actually resolving it.

### 3. Ticket Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> IN_PROGRESS: First staff response
    IN_PROGRESS --> RESOLVED: Issue resolved
    RESOLVED --> CLOSED: Closure confirmed
    CLOSED --> [*]
```

Ticket assignment and ticket status are managed independently.
An assigned ticket remains open until work begins.

### 4. Role-Based Access Control

| Operation | Customer | Agent | Admin |
|-----------|----------|-------|-------|
| Create tickets | Yes | No | No |
| View own tickets | Yes | — | — |
| View assigned tickets | No | Yes | Yes |
| View all tickets | No | No | Yes |
| Reply to accessible active tickets | Yes | Yes | Yes |
| Resolve tickets | No | Yes | Yes |
| Close resolved tickets | Yes | No | Yes |

Permissions are enforced on the backend, including ticket ownership
and assignment checks.

## Database Design

The application uses four primary relational models.

```mermaid
erDiagram
    USER ||--o{ TICKET : creates
    USER o|--o{ TICKET : assigned_to
    USER ||--o{ COMMENT : writes
    TICKET ||--o{ COMMENT : contains
    TICKET ||--o{ TICKET_ACTIVITY : records
    USER o|--o{ TICKET_ACTIVITY : performs
    COMMENT o|--o{ TICKET_ACTIVITY : references
```

| Model | Responsibility |
|-------|----------------|
| User | Account information, authentication and roles |
| Ticket | Issue details, ownership, priority, status and SLA timestamps |
| Comment | Ticket conversations |
| TicketActivity | History of ticket operations and state changes |

Separate customer and agent relationships allow the same User model
to represent different responsibilities without duplicating account data.

[View Prisma Schema](prisma/schema.prisma)

## Authentication and Security

- Password hashing using bcryptjs.
- JWT-based authentication using HTTP-only cookies.
- Secure cookies in production.
- Server-side role and ownership checks.
- Request validation using Zod.
- Rate limiting for authentication endpoints.
- Environment variables for sensitive configuration.
- Account activation checks during authentication.

## Screenshots

### Authentication and Interactive Demo

![Login](docs/screenshots/login.png)

### Customer Dashboard

![Customer Dashboard](docs/screenshots/customer.png)

### Administrator Dashboard

![Admin Dashboard](docs/screenshots/admin.png)

### Ticket Details and Activity History

![Ticket Details](docs/screenshots/ticket.png)

## Project Structure

```text
resolve-hq/
├── client/                 # React frontend
├── docs/
│   └── screenshots/        # Application screenshots
├── prisma/
│   ├── migrations/         # Database migration history
│   └── schema.prisma       # Database models and relationships
├── src/
│   ├── config/             # Database configuration
│   ├── controllers/        # Request handlers
│   ├── middleware/         # Authentication and authorization
│   ├── routes/             # API endpoints
│   ├── utils/              # Shared utilities and SLA logic
│   ├── validators/         # Request validation schemas
│   └── server.js           # Express application
├── package.json
└── README.md
```

## Local Development

### Prerequisites

- Node.js 24
- PostgreSQL
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/rajkumarshivashankar-design/resolve-hq.git
cd resolve-hq
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env` file in the project root.

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/resolve_hq"
JWT_SECRET="YOUR_RANDOM_SECRET"
PORT=5000
NODE_ENV=development
```

Create the PostgreSQL database and replace the placeholder values
with your local configuration.

Generate a random JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Apply database migrations

```bash
npx prisma migrate deploy
```

### 5. Build the application

```bash
npm run build
```

### 6. Start the server

```bash
npm start
```

Open [http://localhost:5000](http://localhost:5000).

### Development Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the backend in watch mode |
| `npm run build` | Generate Prisma Client and build the frontend |
| `npm run build:cloud` | Generate the production cloud build |
| `npm start` | Start the Express server |
| `npx prisma studio` | Inspect database records |

## Deployment

The frontend and Express API are deployed through Vercel, with
PostgreSQL hosted on Neon.

Production deployment requires database connectivity, environment
variables, applied migrations and Prisma Client generation.

## Limitations and Future Improvements

- Workload calculation currently uses ticket counts without accounting
  for individual ticket complexity.
- SLA calculations use continuous elapsed hours rather than business hours.
- Email notifications and escalation policies could improve deadline management.
- Automated integration tests could improve regression coverage.
- Pagination and database-level analytics could improve scalability.

## Author

**Shiva Shankar Rajkumar**

[GitHub](https://github.com/rajkumarshivashankar-design)

## License

ISC