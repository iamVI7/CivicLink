# 🏙️ CivicLink

***Empowering citizens. Connecting communities. Resolving issues — together.***

A **full-stack civic issue reporting platform** where citizens report local problems,
authorities resolve them, and communities stay informed — _in real time._

---

---

## 📌 Table of Contents

- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
- [🔌 API Overview](#-api-overview)
- [👥 User Roles](#-user-roles)
- [⚙️ Environment Variables](#️-environment-variables)
- [📦 Building for Production](#-building-for-production)

---

## ✨ Features

| # | Feature | Description |
|---|---------|-------------|
| 🗺️ | **Interactive Map** | Leaflet-based map with _marker clustering_ and _heatmap overlays_ |
| 📸 | **Issue Reporting** | Report potholes, garbage, streetlights & more with photos and geolocation |
| 👆 | **Upvoting** | Citizens upvote issues to signal priority to authorities |
| 💬 | **Live Comments** | Real-time comment threads with _typing indicators_ via Socket.IO |
| 🔔 | **Notifications** | Instant in-app alerts for status changes and issue activity |
| 🔐 | **Role-based Access** | Scoped dashboards for `citizen`, `authority`, and `admin` |
| 🕵️ | **Anonymous Mode** | Report issues without revealing your identity |
| ⚠️ | **Duplicate Detection** | Alert shown when a nearby similar issue already exists |
| ☁️ | **Image Uploads** | Photos stored securely via Cloudinary |
| 🛡️ | **Security** | Helmet, JWT, bcrypt, rate limiting & account lockout |
| 🔁 | **Password Reset** | Email-based recovery via tokenized reset links |
| 🔗 | **Issue Sharing** | Share individual issue pages via a public link |

---

## 🛠️ Tech Stack

### ⚙️ Backend

| Package | Purpose |
|---------|---------|
| **Node.js** + **Express** | Server & REST API |
| **MongoDB** + **Mongoose** | Database with 2dsphere geospatial indexing |
| **Socket.IO** | Real-time comments, notifications & typing indicators |
| **Cloudinary** + **Multer** | Image upload & storage |
| **Nodemailer** | Email delivery for password reset |
| **JWT** + **bcryptjs** | Authentication & password security |
| **Helmet** + **express-rate-limit** | Security hardening |

### 🎨 Frontend

| Package | Purpose |
|---------|---------|
| **React 19** + **Vite** | UI framework & build tool |
| **React Router v7** | Client-side routing |
| **Tailwind CSS** | Utility-first styling |
| **Leaflet** + **React Leaflet** | Interactive maps with clustering & heatmaps |
| **Recharts** | Data visualizations in dashboards |
| **Socket.IO Client** | Real-time updates |
| **Axios** | HTTP client |
| **react-hot-toast** · **lucide-react** · **react-icons** | UI utilities |

---

## 📁 Project Structure

```
CivicLink/
├── backend/
│   ├── controllers/
│   │   └── commentController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── rateLimiter.js
│   │   └── upload.js
│   ├── models/
│   │   ├── Comment.js · Issue.js · Notification.js
│   │   ├── StatusHistory.js · User.js
│   ├── routes/
│   │   ├── auth.js · admin.js · issues.js
│   │   ├── comments.js · notifications.js
│   │   └── PasswordReset.js · users.js
│   ├── utils/
│   │   ├── emailHelper.js
│   │   ├── notificationHelper.js
│   │   └── socketManager.js
│   ├── .env
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── public/
    │   └── civiclink_icon.svg
    ├── src/
    │   ├── components/Layout/
    │   │   ├── comments/               ← CommentForm, CommentItem, CommentSection, TypingIndicator
    │   │   └── Navbar · Footer · NotificationPopup · MapSidePanel · ProtectedRoute · ...
    │   ├── context/                    ← AuthContext · SocketContext · NotificationContext · CommentContext
    │   ├── pages/
    │   │   ├── Home · Login · Register · MapView · ReportIssue
    │   │   ├── IssueDetails · Dashboard · AdminDashboard · MyReports
    │   │   └── NotificationsPage · ForgotPassword · ResetPassword · NotFound
    │   ├── services/                   ← api.js
    │   └── utils/                      ← location.js · shareUtils.js
    ├── package.json
    └── vite.config.js
```

---

## 🚀 Getting Started

### Prerequisites

> Make sure you have the following before starting:

- ✅ **Node.js** v18+
- ✅ **MongoDB** — local instance or [MongoDB Atlas](https://cloud.mongodb.com)
- ✅ A [**Cloudinary**](https://cloudinary.com/) account
- ✅ An email account for Nodemailer _(e.g. Gmail with an App Password)_

---

### Step 1 — Clone the repository

```bash
git clone https://github.com/your-username/civiclink.git
cd civiclink
```

---

### Step 2 — Backend setup

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/civiclink
JWT_SECRET=your_jwt_secret_here

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

FRONTEND_URL=http://localhost:5173
```

Start the server:

```bash
# Development — with auto-reload
npm run dev

# Production
npm start
```

> 🟢 Server runs on **`http://localhost:5000`**

---

### Step 3 — Frontend setup

```bash
cd ../frontend
npm install
```

Create a `.env` file inside `frontend/`:

```env
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev
```

> 🔵 Frontend runs on **`http://localhost:5173`**

---

> [!WARNING]
> The `.env` committed in the repo contains **real Cloudinary credentials and an email app password.**
> _Rotate these before pushing anywhere public._

---

## 🔌 API Overview

All routes are prefixed with **`/api`**.

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `POST` | `/api/auth/forgot-password` | Request a password reset email |
| `POST` | `/api/auth/reset-password/:token` | Reset password via token |
| `GET` | `/api/issues` | List all issues _(with filters)_ |
| `POST` | `/api/issues` | Create a new issue |
| `GET` | `/api/issues/:id` | Get issue details |
| `PATCH` | `/api/issues/:id/status` | Update status _(authority / admin)_ |
| `POST` | `/api/issues/:id/upvote` | Upvote an issue |
| `GET` | `/api/issues/:issueId/comments` | Get comments on an issue |
| `POST` | `/api/issues/:issueId/comments` | Add a comment |
| `GET` | `/api/notifications` | Get user notifications |
| `GET` | `/api/admin/...` | Admin management routes |
| `GET` | `/api/users/...` | User profile routes |

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| `citizen` | Report issues · upvote · comment · track own reports · anonymous mode · share links |
| `authority` | View all issues · update statuses · access authority dashboard · resolution charts |
| `admin` | _Everything_ — manage users, issues, logs, and system settings |

---

## ⚙️ Environment Variables

### Backend — `backend/.env`

| Variable | Description |
|----------|-------------|
| `PORT` | Express server port _(default: `5000`)_ |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing JWTs |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `EMAIL_USER` | Sender email for password reset emails |
| `EMAIL_PASS` | Email password or app-specific password |
| `FRONTEND_URL` | Frontend origin URL _(for CORS)_ |

### Frontend — `frontend/.env`

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Base URL of the backend API |

---

## 📦 Building for Production

```bash
cd frontend
npm run build
```

Static output lands in **`frontend/dist/`**.
Serve it with any static host or CDN, and set your backend's `FRONTEND_URL` to the deployed origin.

---

_Built with ❤️ for better cities_ · **MIT License**