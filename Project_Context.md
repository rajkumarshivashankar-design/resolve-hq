# ResolveHQ — Project Context

## Overview

ResolveHQ is a support operations and SLA management platform.

It helps organizations manage customer support tickets, assign work to agents, track response and resolution deadlines, and monitor support performance.

## Problem Statement

Support teams need a structured way to manage incoming customer issues. Without proper assignment, tracking, and accountability, tickets can be delayed, overlooked, or handled inefficiently.

ResolveHQ aims to solve this through centralized ticket management and workload-based assignment.

## Technology Stack

- **Frontend:** React
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **ORM:** Prisma
- **API:** REST
- **Authentication:** JWT stored in HttpOnly cookies
- **Version Control:** Git and GitHub

## User Roles

1. **Customer:** Creates tickets and tracks their own issues.
2. **Agent:** Handles tickets assigned to them and communicates with customers.
3. **Admin:** Manages users, assignments, and support operations.

## Core Features

- User registration and login
- Role-based access control
- Ticket creation and lifecycle management
- Automatic workload-based ticket assignment
- SLA tracking for first response and resolution
- Public comments and activity history
- Ticket search, filtering, and pagination
- Admin analytics and agent workload monitoring

## Development Approach

The project will be developed from scratch.

Implementation order:

1. Database and backend setup
2. Authentication and authorization
3. Ticket management APIs
4. Assignment and SLA logic
5. Comments and activity history
6. Testing and backend validation
7. React frontend
8. Integration and deployment

The goal is to understand and implement each part independently rather than rely on AI-generated application code.