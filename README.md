# ☁️ CloudPro — Multi-Tenant SaaS Platform

<div align="center">

**A production-ready multi-tenant SaaS project management platform built with the MERN stack.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

---

## 🏗️ Architecture Overview

```
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│   Frontend (React)   │     │  Backend (Express)    │     │   Services (Cloud)   │
│                      │     │                       │     │                      │
│  • Vite + React 18   │────▶│  • RESTful API        │────▶│  • MongoDB Atlas     │
│  • React Router      │     │  • JWT Auth           │     │  • Cloudinary CDN    │
│  • Recharts          │     │  • Tenant Middleware   │     │                      │
│  • Axios             │     │  • Role-Based Access   │     │                      │
│  • react-hot-toast   │     │  • Express Validator   │     │                      │
│                      │◀────│  • Rate Limiting       │◀────│                      │
│  Deploy: Vercel      │     │  Deploy: Render        │     │  Free Tier           │
└──────────────────────┘     └──────────────────────┘     └──────────────────────┘
```

### Multi-Tenant Data Flow

```
Request → Auth Middleware (JWT verify) → Tenant Middleware (inject tenantId)
       → Controller (tenant-scoped query) → MongoDB (filtered by tenantId)
       → Response (only tenant's data)
```

**Key Design Principle:** Every database query is filtered by `tenantId`, ensuring complete data isolation between organizations.

---

## ✨ Features

### Core
- 🏢 **Multi-Tenant Architecture** — Data isolation using `tenantId` on every model
- 🔐 **JWT Authentication** — Secure token-based auth with bcrypt password hashing
- 👑 **Role-Based Access** — Admin vs User dashboards and permissions
- 📊 **Analytics Dashboard** — Charts and metrics using Recharts
- 📎 **File Uploads** — Cloudinary integration for task attachments
- 🎨 **Modern UI** — Classic blue, turquoise & gold design with glassmorphism

### Technical
- 🛡️ **Security** — Helmet, CORS, rate limiting, input validation
- 📱 **Responsive** — Mobile-first responsive design
- 🐳 **Docker Ready** — docker-compose for local development
- 🚀 **Deploy Ready** — Configured for Vercel (frontend) + Render (backend)
- ✅ **MVC Pattern** — Clean separation: models, controllers, routes, middleware

---

## 📁 Project Structure

```
cloudpro/
├── server/                        # Backend (Node.js + Express)
│   ├── config/db.js               # MongoDB Atlas connection
│   ├── controllers/
│   │   ├── authController.js      # Register, login, profile, user management
│   │   ├── projectController.js   # CRUD projects (tenant-scoped)
│   │   ├── taskController.js      # CRUD tasks (tenant-scoped)
│   │   ├── uploadController.js    # Cloudinary file upload
│   │   └── analyticsController.js # Dashboard analytics (aggregation)
│   ├── middleware/
│   │   ├── auth.js                # JWT verification
│   │   ├── tenant.js              # tenantId extraction & injection
│   │   ├── roleCheck.js           # Role-based access guard
│   │   └── errorHandler.js        # Global error handler
│   ├── models/
│   │   ├── Tenant.js              # Organization model
│   │   ├── User.js                # User with tenantId & role
│   │   ├── Project.js             # Projects scoped to tenant
│   │   └── Task.js                # Tasks with assignment & attachments
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── taskRoutes.js
│   │   ├── uploadRoutes.js
│   │   └── analyticsRoutes.js
│   ├── utils/validators.js        # Express-validator rules
│   ├── server.js                  # Entry point
│   └── package.json
│
├── client/                        # Frontend (React + Vite)
│   ├── src/
│   │   ├── api/axios.js           # Configured Axios instance
│   │   ├── context/AuthContext.jsx # Auth state management
│   │   ├── components/layout/     # Sidebar, Navbar, Layout
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx      # Login with star animation
│   │   │   ├── RegisterPage.jsx   # Register (creates tenant)
│   │   │   ├── DashboardPage.jsx  # Summary cards & recent tasks
│   │   │   ├── ProjectsPage.jsx   # Project CRUD with color picker
│   │   │   ├── TasksPage.jsx      # Task CRUD with file upload
│   │   │   ├── AnalyticsPage.jsx  # Charts (pie, bar, line)
│   │   │   ├── AdminPage.jsx      # Team management
│   │   │   └── NotFoundPage.jsx   # 404
│   │   ├── App.jsx                # Routes & auth guards
│   │   ├── main.jsx               # Entry point
│   │   └── index.css              # Design system (CSS variables)
│   ├── index.html
│   └── vite.config.js
│
├── docker-compose.yml
├── Dockerfile.server
├── Dockerfile.client
├── .gitignore
└── README.md
```

---

## 🗄️ Database Schema

| Model | Key Fields | Indexes |
|-------|-----------|---------|
| **Tenant** | `name`, `slug` (unique), `plan`, `isActive` | `slug` |
| **User** | `name`, `email`, `password` (hashed), `tenantId`, `role` | `{tenantId, email}` (unique compound) |
| **Project** | `title`, `description`, `tenantId`, `createdBy`, `status`, `color` | `{tenantId}`, `{tenantId, status}` |
| **Task** | `title`, `description`, `projectId`, `tenantId`, `assignedTo`, `status`, `priority`, `attachmentUrl`, `dueDate` | `{tenantId, projectId}`, `{tenantId, status}` |

---

## 🔌 API Documentation

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | ❌ | Register user + create tenant |
| `POST` | `/api/auth/login` | ❌ | Login, returns JWT |
| `GET` | `/api/auth/me` | ✅ | Get current user profile |
| `POST` | `/api/auth/users` | ✅ Admin | Add user to tenant |
| `GET` | `/api/auth/users` | ✅ Admin | List tenant users |
| `PUT` | `/api/auth/tenant` | ✅ Admin | Update tenant details |

### Projects
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/projects` | ✅ | List tenant's projects |
| `GET` | `/api/projects/:id` | ✅ | Get single project |
| `POST` | `/api/projects` | ✅ Admin | Create project |
| `PUT` | `/api/projects/:id` | ✅ Admin | Update project |
| `DELETE` | `/api/projects/:id` | ✅ Admin | Delete project + tasks |

### Tasks
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/tasks` | ✅ | List tasks (filterable) |
| `GET` | `/api/tasks/:id` | ✅ | Get single task |
| `POST` | `/api/tasks` | ✅ | Create task |
| `PUT` | `/api/tasks/:id` | ✅ | Update task |
| `DELETE` | `/api/tasks/:id` | ✅ Admin | Delete task |

### Other
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/upload` | ✅ | Upload file to Cloudinary |
| `DELETE` | `/api/upload/:publicId` | ✅ | Delete file from Cloudinary |
| `GET` | `/api/analytics` | ✅ Admin | Get dashboard analytics |
| `GET` | `/api/health` | ❌ | Health check |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+ installed
- MongoDB Atlas account (free tier)
- Cloudinary account (free tier — optional)

### Step 1: Clone & Install

```bash
git clone https://github.com/your-username/cloudpro.git
cd cloudpro

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### Step 2: Configure Environment Variables

**Backend** — Create `server/.env`:
```env
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/cloudpro?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_secret_key_here
JWT_EXPIRES_IN=7d
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Cloudinary (optional)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**Frontend** — Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=CloudPro
```

### Step 3: Start Development Servers

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

### Step 4 (Alternative): Docker

```bash
# From project root
docker-compose up --build
```

---

## 🌐 Deployment Guide

### Backend → Render (Free Tier)

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Configure:
   - **Name:** `cloudpro-api`
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Add Environment Variables:
   - `MONGODB_URI` — Your Atlas connection string
   - `JWT_SECRET` — Strong random string
   - `JWT_EXPIRES_IN` — `7d`
   - `CLIENT_URL` — Your Vercel URL (e.g., `https://cloudpro.vercel.app`)
   - `NODE_ENV` — `production`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
6. Deploy!

### Frontend → Vercel (Free Tier)

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variables:
   - `VITE_API_URL` — Your Render backend URL (e.g., `https://cloudpro-api.onrender.com/api`)
5. Deploy!

### Post-Deployment
- Update `CLIENT_URL` on Render to match your Vercel URL
- Test the full flow: Register → Login → Create Project → Add Tasks

---

## 🔐 Security Features

| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcrypt with 12 salt rounds |
| JWT Tokens | Signed with secret, 7-day expiry |
| Tenant Isolation | `tenantId` filter on every query |
| RBAC | Middleware-based role checking |
| Input Validation | express-validator on all inputs |
| Rate Limiting | 20 requests/15min on auth endpoints |
| Security Headers | Helmet.js |
| CORS | Origin-restricted |

---

## 🧪 Testing the Multi-Tenant Isolation

1. Register as **Tenant A** (creates org "Company A")
2. Create projects and tasks under Tenant A
3. Open an incognito window
4. Register as **Tenant B** (creates org "Company B")
5. Verify: Tenant B sees **zero** projects/tasks — complete data isolation ✅

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, Recharts, Axios |
| Backend | Node.js, Express.js, Mongoose |
| Database | MongoDB Atlas (free tier) |
| Auth | JWT, bcryptjs |
| File Storage | Cloudinary (free tier) |
| Styling | Vanilla CSS with design system |
| DevOps | Docker, docker-compose |
| Deployment | Vercel (frontend), Render (backend) |

---

## 📝 Subdomain-Based Tenant Support (Advanced)

This architecture supports subdomain-based tenants. Example:
- `acme.cloudpro.com` → resolves to Tenant "Acme"
- `globex.cloudpro.com` → resolves to Tenant "Globex"

**Implementation approach:**
1. Extract subdomain from `req.hostname`
2. Look up tenant by `slug` field
3. Inject `tenantId` into request

```javascript
// middleware/subdomainTenant.js (conceptual)
const Tenant = require('../models/Tenant');

const subdomainTenant = async (req, res, next) => {
  const host = req.hostname; // e.g., "acme.cloudpro.com"
  const subdomain = host.split('.')[0];
  
  if (subdomain && subdomain !== 'www' && subdomain !== 'cloudpro') {
    const tenant = await Tenant.findOne({ slug: subdomain, isActive: true });
    if (tenant) {
      req.tenantId = tenant._id;
    }
  }
  next();
};
```

> **Note:** This requires DNS wildcard configuration and is documented for reference/interview discussion.

---

## 📄 License

MIT License — free for personal and commercial use.

---

<div align="center">

**Built with ❤️ for learning, interviews, and real-world deployment.**

</div>
