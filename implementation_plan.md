# CloudPro — Multi-Tenant SaaS Web Application

A production-ready multi-tenant SaaS platform for managing **projects and tasks** across isolated tenants. Built with the MERN stack, JWT auth, role-based access, Cloudinary file uploads, and analytics dashboards.

## Architecture Overview

```mermaid
graph TB
    subgraph "Frontend (Vercel)"
        React["React.js App"]
        Router["React Router"]
        Axios["Axios HTTP Client"]
        Charts["Recharts Analytics"]
    end
    
    subgraph "Backend (Render)"
        Express["Express.js Server"]
        AuthMW["Auth Middleware"]
        TenantMW["Tenant Middleware"]
        Controllers["Controllers"]
        Models["Mongoose Models"]
    end
    
    subgraph "Services (Free Tier)"
        MongoDB["MongoDB Atlas"]
        Cloudinary["Cloudinary CDN"]
        JWT["JWT Tokens"]
    end
    
    React --> Axios --> Express
    Express --> AuthMW --> TenantMW --> Controllers
    Controllers --> Models --> MongoDB
    Controllers --> Cloudinary
    AuthMW --> JWT
```

## Proposed Folder Structure

```
cloudpro/
├── server/                          # Backend (Node.js + Express)
│   ├── config/
│   │   └── db.js                    # MongoDB Atlas connection
│   ├── controllers/
│   │   ├── authController.js        # Register, login, profile
│   │   ├── projectController.js     # CRUD projects per tenant
│   │   ├── taskController.js        # CRUD tasks per project
│   │   ├── uploadController.js      # Cloudinary file upload
│   │   └── analyticsController.js   # Dashboard analytics
│   ├── middleware/
│   │   ├── auth.js                  # JWT verification
│   │   ├── tenant.js                # tenantId extraction & injection
│   │   ├── roleCheck.js             # Role-based access guard
│   │   └── errorHandler.js          # Global error handler
│   ├── models/
│   │   ├── User.js                  # User with tenantId & role
│   │   ├── Tenant.js                # Tenant metadata
│   │   ├── Project.js               # Projects scoped to tenant
│   │   └── Task.js                  # Tasks scoped to project+tenant
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── taskRoutes.js
│   │   ├── uploadRoutes.js
│   │   └── analyticsRoutes.js
│   ├── utils/
│   │   └── validators.js            # Input validation helpers
│   ├── .env.example
│   ├── server.js                    # Entry point
│   └── package.json
│
├── client/                          # Frontend (React.js via Vite)
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js             # Configured Axios instance
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Navbar.jsx
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   └── Layout.jsx
│   │   │   ├── common/
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   └── Loader.jsx
│   │   │   ├── auth/
│   │   │   │   ├── LoginForm.jsx
│   │   │   │   └── RegisterForm.jsx
│   │   │   ├── projects/
│   │   │   │   ├── ProjectList.jsx
│   │   │   │   ├── ProjectCard.jsx
│   │   │   │   └── ProjectForm.jsx
│   │   │   ├── tasks/
│   │   │   │   ├── TaskList.jsx
│   │   │   │   ├── TaskCard.jsx
│   │   │   │   └── TaskForm.jsx
│   │   │   └── analytics/
│   │   │       └── AnalyticsCharts.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Auth state management
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useApi.js
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProjectsPage.jsx
│   │   │   ├── TasksPage.jsx
│   │   │   ├── AnalyticsPage.jsx
│   │   │   ├── AdminPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── styles/
│   │   │   └── index.css             # Global styles + design system
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── docker-compose.yml               # Optional Docker setup
├── Dockerfile.server
├── Dockerfile.client
├── .gitignore
└── README.md                        # Full docs, architecture, deployment
```

## Database Design

```mermaid
erDiagram
    TENANT {
        ObjectId _id PK
        String name
        String slug
        String plan "free"
        Date createdAt
    }
    USER {
        ObjectId _id PK
        String name
        String email UK
        String password "hashed"
        ObjectId tenantId FK
        String role "admin|user"
        Date createdAt
    }
    PROJECT {
        ObjectId _id PK
        String title
        String description
        ObjectId tenantId FK
        ObjectId createdBy FK
        String status "active|archived"
        Date createdAt
    }
    TASK {
        ObjectId _id PK
        String title
        String description
        ObjectId projectId FK
        ObjectId tenantId FK
        ObjectId assignedTo FK
        String status "todo|in-progress|done"
        String priority "low|medium|high"
        String attachmentUrl "Cloudinary URL"
        Date dueDate
        Date createdAt
    }
    
    TENANT ||--o{ USER : "has"
    TENANT ||--o{ PROJECT : "owns"
    TENANT ||--o{ TASK : "owns"
    PROJECT ||--o{ TASK : "contains"
    USER ||--o{ TASK : "assigned"
    USER ||--o{ PROJECT : "creates"
```

### Key Indexes
- `User`: compound index on `{ tenantId, email }` (unique)
- `Project`: index on `{ tenantId }` and `{ tenantId, status }`
- `Task`: index on `{ tenantId, projectId }` and `{ tenantId, status }`

## API Design

### Auth Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register new user + tenant |
| POST | `/api/auth/login` | No | Login, returns JWT |
| GET | `/api/auth/me` | Yes | Get current user profile |

### Project Endpoints (all require auth + tenant)
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | All | List tenant's projects |
| POST | `/api/projects` | Admin | Create project |
| PUT | `/api/projects/:id` | Admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project |

### Task Endpoints (all require auth + tenant)
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/tasks?projectId=X` | All | List tasks for project |
| POST | `/api/tasks` | All | Create task |
| PUT | `/api/tasks/:id` | All | Update task |
| DELETE | `/api/tasks/:id` | Admin | Delete task |

### Upload Endpoint
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/upload` | Yes | Upload file to Cloudinary |

### Analytics Endpoint
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/analytics` | Admin | Tenant analytics data |

## Security Architecture

1. **JWT Authentication**: Token in `Authorization: Bearer <token>` header. Token payload includes `{ userId, tenantId, role }`.
2. **Tenant Isolation**: Middleware extracts `tenantId` from JWT and injects into every DB query. No cross-tenant data leakage.
3. **Role-Based Access**: `roleCheck('admin')` middleware guards admin-only routes.
4. **Password Security**: bcrypt with 12 salt rounds.
5. **Input Validation**: express-validator on all inputs.
6. **CORS**: Configured for production frontend origin.
7. **Rate Limiting**: express-rate-limit on auth endpoints.

## User Review Required

> [!IMPORTANT]
> **Domain: Project & Task Management** — I chose a project/task management SaaS as the domain. This is relatable for interviews and demonstrates CRUD, relationships, and analytics well. If you prefer a different domain (courses, students, invoices), let me know.

> [!IMPORTANT]  
> **Cloudinary Integration** — The plan includes Cloudinary free tier (25 monthly credits) for file uploads on tasks. You'll need to create a free Cloudinary account. If you'd prefer to skip file upload, let me know.

> [!IMPORTANT]
> **MongoDB Atlas** — You'll need to create a free MongoDB Atlas cluster and provide the connection string. The app will use `.env` files (with `.env.example` templates) for all secrets.

## Implementation Phases

### Phase 1: Backend Foundation
- Initialize Node.js project with Express
- Set up MongoDB connection, error handler, CORS
- Create all Mongoose models with tenant-scoped indexes

### Phase 2: Authentication System  
- Register endpoint (creates tenant + admin user)
- Login endpoint (returns JWT)
- Auth middleware, tenant middleware, role middleware

### Phase 3: Core API Routes
- Project CRUD (tenant-scoped)
- Task CRUD (tenant + project scoped)
- Input validation on all routes

### Phase 4: File Upload & Analytics
- Cloudinary upload endpoint with multer
- Analytics controller (task counts, project stats, status distributions)

### Phase 5: Frontend Foundation
- Vite + React project setup
- Design system (CSS variables, dark theme, glassmorphism)
- Layout components (Navbar, Sidebar)
- Auth context + protected routes

### Phase 6: Frontend Pages
- Login & Register pages (modern UI)
- Dashboard with summary cards
- Projects page (list + CRUD)
- Tasks page (list + CRUD with status filters)
- Analytics page (Recharts charts)
- Admin page (user management view)

### Phase 7: Polish & Integration
- Loading states, error toasts, animations
- Responsive design for mobile
- File upload UI on tasks

### Phase 8: Deployment & Documentation
- Docker setup (optional)
- README.md with architecture diagram
- `.env.example` files
- Step-by-step deployment guide (Render + Vercel)
- API documentation

## Verification Plan

### Automated Tests
- Start the backend server and test all API endpoints via curl/Postman-style commands
- Verify tenant isolation: create two tenants and confirm data separation
- Verify role-based access: test admin vs user permissions
- Run the frontend dev server and verify all pages render

### Manual Verification  
- Browser walkthrough of full user flow (register → login → create project → add tasks → view analytics)
- Test responsive design at different viewport sizes
- Verify CORS configuration works for cross-origin requests

### Build Verification
- `npm run build` on frontend to ensure production build succeeds
- Backend starts without errors with environment variables

## Open Questions

> [!NOTE]
> 1. Do you already have MongoDB Atlas, Cloudinary, or Vercel/Render accounts set up? Or should I include account creation instructions in the README?
> 2. Any preference on the color scheme / branding? I'll default to a sleek dark theme with purple/blue gradients.
> 3. Should I include the Docker setup or skip it to keep things simpler?
