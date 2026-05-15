# 🧩 TeamAccess : A Team Task Management Application (Backend)

<p align="left">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge" />
</p>

> A production-grade REST API for collaborative project management, featuring role-based access control, full task lifecycle tracking, and real-time user analytics.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Authentication](#authentication)
- [Project Management](#project-management)
- [Role-Based Access Control](#role-based-access-control)
- [Task Management](#task-management)
- [Dashboard](#dashboard)
- [Database Design](#database-design)
- [API Reference](#api-reference)
- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [Future Improvements](#future-improvements)

---

## Overview

TeamAccess is engineered around **three** core pillars:

**1. Role-Based Access Control** : Every action is gated by a role. Admins own the workspace; members operate within it. Permissions are enforced at the middleware layer, not scattered across controllers.

**2. Task Visibility** : Each task carries a status, priority level, assignee reference, and due date, giving teams a single source of truth for ongoing work.

**3. Integrated Analytics** : A dedicated dashboard endpoint aggregates task counts by status for the authenticated user, without requiring a separate analytics service or third-party tool.

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Runtime | `Node.js` | Server-side JavaScript execution |
| Framework | `Express` | HTTP routing and middleware |
| Language | `TypeScript` | Type safety and developer experience |
| Database | `MongoDB` + `Mongoose` | Document storage and ODM |
| Auth | `JWT` | Stateless token-based authentication |
| Security | `bcrypt` | Password hashing |
| Validation | `Zod` | Schema-first request validation |

---

## Architecture

```
src/
├── controllers/     # Domain-specific business logic
├── routes/          # Express route definitions and grouping
├── middleware/      # JWT verification and RBAC enforcement
├── schemas/         # Zod validation schemas for all request bodies
├── config.ts        # Centralised environment configuration
├── db.ts            # MongoDB connection and lifecycle
└── index.ts         # Application entry point
```

### Design Principles

**Separation of Concerns** : Routes declare endpoints. Controllers handle logic. Middleware enforces access. Each layer has one job.

**Validation at the Gate** : Every incoming request body passes through a Zod schema before it reaches a controller. Invalid payloads are rejected early with structured error messages.

**Scalable RBAC** : Roles are not embedded inside user documents. A dedicated `ProjectMember` collection stores `(userId, projectId, role)` triplets. Adding or changing a role is an isolated document operation with no side effects.

**Secure by Default** : Passwords are hashed with bcrypt before storage. JWTs are verified on every protected route via middleware, not manually inside controllers.


---

## Authentication

Users register and receive a JWT on login. That token is required on all subsequent requests.

--- 

### Sign Up

The registration endpoint validates the request body against a Zod schema. Duplicate emails are caught and rejected before any database write occurs.

**`POST /api/auth/signup` : Registering a new user account**

![Signup with new information](images/auth-signup-duplicate.png)

> A new user submits their name, email, and password. The API validates the payload, hashes the password with bcrypt, and returns a success response with the created user object.
 
<br>

**`POST /api/auth/signup` : Duplicate email rejection**

![Signup with duplicate information](images/auth-users-mongodb.png)

> Attempting to register with an already-existing email returns a descriptive error. No duplicate document is created in MongoDB.

<br>

**MongoDB : Collection `users` after successful registration**

![Users collection in MongoDB](images/auth-login-response.png)

> The stored user document contains the hashed password, not the plaintext value. The `_id` field becomes the reference used across all other collections.

---

### Login

A valid login returns a signed JWT alongside the user object. This token must accompany every subsequent API request in the `Authorization` header.

**`POST /api/auth/login` : Successful login with token response**

![Login response with JWT](images/projects-empty-db.png)

> The response contains the `accessToken` and the authenticated user's details. The token is signed with the `JWT_SECRET` and carries the user's ID as its payload.

---

## Project Management
Projects are the top-level container for members and tasks. Any authenticated user can create a project and immediately becomes its administrator.

### Create a Project

On project creation, the system performs two writes in sequence: The project document is inserted, then a `ProjectMember` record is created linking the creator to the project with the `ADMIN` role with no extra request needed.

**MongoDB : Collection `projects` before any project exists**

![Empty projects collection](images/create-project-postman.png)

> Clean slate. The collection is empty before the first project creation request is made.

<br>

**`POST /api/projects` : Create project with name and description**

![Create project via Postman](images/create-project-mongodb.png)

> The request body requires a project name and an optional description. The authenticated user's ID is extracted from the JWT and stored as the `createdBy` reference.

<br>

**MongoDB : Project document stored after creation**

![Project document in MongoDB](images/create-project-admin-role.png)

> The project is persisted with its metadata, a reference to the creator, and auto-generated `createdAt` / `updatedAt` timestamps via Mongoose.

<br>

**MongoDB : Creator automatically assigned `ADMIN` role in `projectmembers`**

![Admin role auto-assigned in ProjectMember collection](images/get-projects-postman.png)
> A `ProjectMember` document is written simultaneously with the project. The `ADMIN` role is assigned without any extra action from the client.

--- 

### Get All Projects

Returns every project the authenticated user belongs to, regardless of role.

**`GET /api/projects` : Fetching the full list of user projects**

![Get all projects via Postman](images/add-member-wrong-id.png)
> The query filters by the requesting user's ID across the `projectmembers` collection, ensuring users only ever see projects they are part of.

---

## Role-Based Access Control

Access control is handled through a dedicated `ProjectMember` collection rather than embedded role arrays. This keeps role changes atomic, queries indexed, and the data model flat.

| Role | Capabilities |
|---|---|
| `ADMIN` | Add/remove members · Create, update, and delete any task · Full project control |
| `MEMBER` | View all project tasks · Update tasks assigned to them |

--- 

### Add a Member

Only an `ADMIN` can invite new members. The API validates the target user's ID before creating the membership record.

<br>

**`POST /api/projects/:projectId/members` : Invalid user ID rejected**

![Add member with wrong user ID](images/add-member-success.png)

> Submitting a non-existent or malformed user ID returns a clear validation error. No partial write occurs.

<br>

**`POST /api/projects/:projectId/members` : Member successfully added**

![Add member success](images/add-member-mongodb.png)

> A valid request returns a success response confirming the membership was created with the `MEMBER` role.

<br>

**MongoDB : New `MEMBER` document written to `projectmembers`**

![Member document in MongoDB](images/delete-member-wrong.png)

> The membership document references both `userId` and `projectId`. Role is stored as a plain string field, making future role upgrades a single field update.

--- 

### Remove a Member

Admins can revoke membership at any time. The API checks that the target membership document exists before attempting deletion.

**`DELETE /api/projects/:projectId/members/:userId` : Request with invalid data**

![Delete member with wrong info](images/delete-member-postman.png)

> Passing a user who is not a member of the project returns a descriptive error with no side effects on any document.

<br>

**`DELETE /api/projects/:projectId/members/:userId` : Successful member removal**

![Delete member via Postman](images/delete-member-mongodb.png)

> The DELETE request targets the specific user within the specific project. A success response confirms the membership has been revoked.

<br>

**MongoDB : `MEMBER` document removed from `projectmembers`**

![Member removed from MongoDB](images/tasks-empty-db.png)

> The membership document is hard-deleted from the collection. The user's account is untouched, only their association with this project is removed.

---

## Task Management

Tasks are the primary unit of work. Every task belongs to a project, carries a `status` and `priority`, supports an optional assignee and due date, and maintains `createdAt` / `updatedAt` timestamps automatically via Mongoose.

| Field | Default | Accepted Values |
|---|---|---|
| `status` | `TODO` | `TODO` · `IN_PROGRESS` · `DONE` |
| `priority` | `MEDIUM` | `LOW` · `MEDIUM` · `HIGH` |

### Create a Task

Tasks default to `status: TODO` and `priority: MEDIUM` unless specified. Assignment and due date are optional at creation.

**MongoDB : Collection `tasks` before any task is created**

![Empty tasks collection](images/create-task-postman.png)

> The collection starts empty. Tasks are always scoped to a project and never exist independently.

<br>

**`POST /api/tasks` : Creating a new task with assignment and due date**

![Create task via Postman](images/create-task-mongodb.png)

> The request body accepts a title, description, `projectId`, optional `assigneeId`, and optional `dueDate`. Status and priority are defaulted server-side if omitted.

<br>

**MongoDB : Task document with default `status` and `priority` applied**

![Task document in MongoDB](images/get-tasks-postman.png)


> The stored document confirms `status: "TODO"` and `priority: "MEDIUM"` were applied automatically. Both `createdAt` and `updatedAt` are set on insertion.

--- 

### Get All Tasks for a Project

Tasks are fetched by passing `projectId` as a query parameter. The response includes full task detail for the project.

**`GET /api/tasks?projectId=<id>` : Fetches all tasks scoped to a project**

![Get tasks via Postman](images/update-task-postman.png)

> `projectId` is passed as a query parameter. The response returns all tasks belonging to that project along with their full document detail.

---

### Update a Task

Status and priority can be updated in a single request. The `updatedAt` timestamp is updated automatically by Mongoose.

**`PUT /api/tasks/:taskId` : Updates task status and priority in one request**

![Update task via Postman](images/update-task-mongodb.png)

> A single PUT request can update both `status` and `priority` simultaneously. RBAC is enforced, only ADMINs or the task's own assignee can make changes.

<br>

**MongoDB : Updated fields with refreshed `updatedAt` timestamp**

![Updated task in MongoDB](images/delete-task-postman.png)

> Mongoose automatically refreshes `updatedAt` on every save. The `createdAt` field is immutable and serves as a reliable creation audit.

---

### Delete a Task

Tasks are deleted by task ID in the URL path. RBAC is enforced and only ADMINs or the assignee can delete.

**`DELETE /api/tasks/:taskId` : Deletion request with success response**

![Delete task via Postman](images/delete-task-mongodb.png)

> The task ID is passed as a URL parameter. Only ADMINs or the task's assignee may delete. A `201` response confirms the task has been removed.

<br>

**MongoDB : Task document permanently removed from the collection**

![Task deleted from MongoDB](images/dashboard-postman.png)

> The document is hard-deleted from `tasks`. No tombstone or soft-delete record is retained.

---

## Dashboard

## Dashboard & Analytics

The dashboard endpoint provides a real-time summary of all tasks relevant to the authenticated user, aggregated across every project they belong to and no additional service or external tooling required.

**Metrics returned in a single response:**

| Metric | Description |
|---|---|
| Total Tasks | All tasks assigned to or created by the user |
| Completed | Tasks with `status: DONE` |
| In Progress | Tasks with `status: IN_PROGRESS` |
| Pending | Tasks with `status: TODO` |
| Overdue | Tasks past their due date and not yet `DONE` |

<br>

**`GET /api/dashboard` : Full analytics payload for the authenticated user**

![Dashboard analytics response](images/dashboard-postman-new.png)

> A single authenticated request returns the complete breakdown. Aggregation runs via a MongoDB pipeline grouped by `status`, with overdue detection filtered against the current timestamp.


---

## Database Design

The system runs on **four** collections with intentionally flat, indexed relationships:

| Collection | Responsibility |
|---|---|
| `users` | Account credentials and profile metadata |
| `projects` | Project identity, description, creator reference |
| `projectmembers` | User-to-project role mappings |
| `tasks` | Task content, lifecycle state, and all relationships |


### The `projectmembers` Decision

The defining architectural choice in this system is keeping roles out of the `projects` document entirely. Rather than an embedded array like `members: [{ userId, role }]`, every membership is its own document in a separate collection.

**Why this matters in practice:**

- Revoking a member is a single `deleteOne`, not an `$pull` on a nested array.
- Finding all projects for a user is a standard indexed scan on `projectmembers`, not a recursive document search.
- Role changes are atomic writes with no risk of corrupting a parent document.
- The `projectmembers` collection can be queried, indexed, and scaled entirely independently of projects.

---

## API Reference

### Auth
```
POST   /api/auth/signup                      # Register a new user
POST   /api/auth/login                       # Authenticate and receive JWT
```

### Projects
```
POST   /api/projects                         # Create a new project
GET    /api/projects                         # List all projects for the current user
POST   /api/projects/:id/members             # Add a member to a project  [ADMIN only]
DELETE /api/projects/:id/members/:userId     # Remove a member            [ADMIN only]
```

### Tasks
```
POST   /api/tasks                            # Create a task within a project
GET    /api/tasks?projectId=<id>             # Get all tasks for a project
PUT    /api/tasks/:taskId                    # Update task status or priority
DELETE /api/tasks/:taskId                    # Delete a task
```

### Dashboard
```
GET    /api/dashboard                        # Aggregated task analytics for current user
```

---
## Setup & Installation

**Prerequisites:** Node.js v18+, a running MongoDB instance (local or Atlas)

```bash
# Clone the repository
git clone <repo-url>
cd backend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The API will be available at `http://localhost:3000`.

---

## Environment Variables

Create a `config.ts` file in the project root:

```env
MONGO_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

---

## Future Improvements

- [ ] Introduce centralized error handling middleware (`middleware/error.middleware.ts`)
- [ ] Add pagination to task listing endpoints
- [ ] Implement task filtering (status, assigned user)
- [ ] Improve type safety by extending Express Request types
- [ ] Optimize responses using `.select()` and `.populate()`

---

<div align="center">

Built with a focus on clean architecture, secure authentication, and real-world API design patterns.

</div>