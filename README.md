# RentEasy 🏠

> **Tagline:** *"Affordable student housing and local services in one place."*  
> **Launch Area:** Alandi, Pune (near MITAOE), expanding city-wide.

---

## 🌟 Overview
RentEasy is a comprehensive web platform built specifically for university students, interns, and newcomers. It connects them with verified PGs, hostels, flats, and essential everyday local services (messes, laundry, transport, healthcare, and daily needs) with guaranteed price transparency, stay-verified reviews, real-time availability tracking, and secure token bookings.

---

## 🚀 Tech Stack

### Frontend (`/client`)
- **Framework:** React.js 18+ (Vite)
- **Styling:** Tailwind CSS + Lucide React + Framer Motion
- **Routing:** React Router v6
- **Data Fetching:** TanStack React Query + Axios
- **Real-Time:** Socket.io Client
- **Feedback:** React Hot Toast
- **Maps:** Google Maps JavaScript API & Google Places API
- **Payments:** Razorpay Checkout SDK

### Backend (`/server`)
- **Runtime & Framework:** Node.js (v20+ LTS) + Express.js
- **Database & ODM:** MongoDB Atlas + Mongoose
- **Authentication:** Firebase Auth & JSON Web Tokens (JWT) + Bcrypt.js
- **Real-Time Engine:** Socket.io
- **Payments & Commission:** Razorpay SDK
- **File Uploads:** Multer
- **Validation & Security:** Helmet, CORS, Express Rate Limit, Express Validator

---

## 📂 Repository Structure

```
Easy Rent/
├── docs/                       # Project specifications & progress tracking
│   ├── PROJECT_SPEC.md         # Comprehensive architectural & business spec
│   ├── PROGRESS.md             # Master feature checklist & changelog
│   └── API_REFERENCE.md        # API contracts & schemas
├── client/                     # React + Vite frontend application
│   ├── src/
│   │   ├── components/         # Reusable common & layout components
│   │   ├── context/            # React contexts (Theme, Auth, Socket)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── layouts/            # Base route layouts
│   │   ├── pages/              # View pages (Home, Listings, Dashboards)
│   │   ├── services/           # Axios API client instances
│   │   └── utils/              # Currency & date formatters
├── server/                     # Node.js + Express backend application
│   ├── src/
│   │   ├── config/             # DB & service initialization
│   │   ├── controllers/        # Route logic handlers
│   │   ├── middleware/         # Auth, validation, & central error handling
│   │   ├── models/             # Mongoose data schemas
│   │   ├── routes/             # Express API endpoints
│   │   ├── services/           # Notification & payment business logic
│   │   └── utils/              # ApiError & ApiResponse envelopes
├── AGENTS.md                   # Strict development rules & protocols
├── .gitignore
├── package.json                # Monorepo root scripts with concurrently
└── README.md
```

---

## 🛠️ Getting Started & Run Instructions

### 1. Prerequisites
- **Node.js:** v18.0.0 or later (v20+ LTS recommended)
- **npm:** v9.0.0 or later
- **MongoDB:** Local instance on port `27017` or a MongoDB Atlas connection string

### 2. Environment Configuration
Set up the environment variables from the provided templates:

```bash
# In the root or server directory
cp server/.env.example server/.env

# In the client directory
cp client/.env.example client/.env
```

### 3. Installation
Install all dependencies across the monorepo with one command:

```bash
# Installs root, server, and client packages
npm run install:all
```

Or install individually:
```bash
# Server
cd server && npm install

# Client
cd ../client && npm install
```

### 4. Running the Development Environment
Run both backend and frontend concurrently with live reloading:

```bash
# From the root directory:
npm run dev
```

Alternatively, run each service independently in separate terminals:

```bash
# Terminal 1 - Backend Server (Port 5000)
npm run dev:server

# Terminal 2 - Frontend Client (Port 5173)
npm run dev:client
```

### 5. Accessing Services
- **Frontend App:** [http://localhost:5173](http://localhost:5173)
- **Backend API Root:** [http://localhost:5000](http://localhost:5000)
- **System Health Check:** [http://localhost:5000/api/v1/health](http://localhost:5000/api/v1/health)

---

## 📄 Key Documentation
- [Comprehensive Specification (`docs/PROJECT_SPEC.md`)](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROJECT_SPEC.md)
- [Agent & Development Rules (`AGENTS.md`)](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/AGENTS.md)
- [Master Feature Checklist (`docs/PROGRESS.md`)](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROGRESS.md)
