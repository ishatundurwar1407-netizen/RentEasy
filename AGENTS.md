# AGENTS.md — Development Rules & Operating Protocols for RentEasy

> **Repository:** RentEasy (`/Easy Rent`)  
> **Applies to:** All AI Coding Agents (Antigravity, Cursor, Claude Code, Copilot, etc.) and Human Contributors.  
> **Enforcement Level:** Mandatory. Every rule in this document is non-negotiable.

---

## 1. Prime Directives & Guiding Philosophy

1. **Adhere to the Project Specification:** Always cross-reference [`/docs/PROJECT_SPEC.md`](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROJECT_SPEC.md) before designing models, APIs, or UI components.
2. **Never Write App Code Until Prompted:** When preparing documentation or roadmaps, strictly produce docs and checklists. App code (`/client`, `/server`) must only be created when specifically instructed.
3. **Always Update [`/docs/PROGRESS.md`](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROGRESS.md) After Every Step:**
   - Every completed sub-task, feature, or bugfix must be reflected in `PROGRESS.md` immediately.
   - Maintain the task checklist status (`[ ]` Pending, `[/]` In Progress, `[x]` Completed) and log any technical debt or blockers.
4. **Zero Tolerance for Exposed Secrets:** Never commit `.env` files, API keys, JWT secrets, database connection strings, or cloud tokens.
5. **Defense-in-Depth Input Validation:** Never trust client data. Validate inputs on both the frontend and backend.

---

## 2. Directory & Architecture Structure

All code in this repository must strictly adhere to the following monorepo directory layout:

```
Easy Rent/
├── .gitignore
├── AGENTS.md                   # This rules file
├── README.md                   # High-level repo overview
├── docs/                       # Project documentation & roadmaps
│   ├── PROJECT_SPEC.md         # Comprehensive architectural & business spec
│   ├── PROGRESS.md             # Living task checklist & development log
│   └── API_REFERENCE.md        # API contracts & schemas (as developed)
│
├── client/                     # Frontend Application (React + Vite + Tailwind)
│   ├── public/                 # Static assets, favicon, manifest.json
│   ├── src/
│   │   ├── assets/             # Images, logos, illustrations
│   │   ├── components/         # Reusable UI components
│   │   │   ├── common/         # Buttons, Badges, Modals, Inputs, Loaders
│   │   │   ├── layout/         # Navbar, Footer, Sidebar, PageContainer
│   │   │   ├── listings/       # ListingCard, FilterSidebar, MapView, Gallery
│   │   │   ├── bookings/       # BookingDrawer, CheckoutModal, StatusBadge
│   │   │   └── chat/           # ChatWindow, MessageBubble, TypingIndicator
│   │   ├── context/            # React Contexts (AuthContext, ThemeContext, SocketContext)
│   │   ├── hooks/              # Custom React hooks (useAuth, useGeolocation, useSocket)
│   │   ├── pages/              # Route views (Home, Listings, ListingDetail, Dashboards)
│   │   │   ├── student/        # Student-specific dashboard views
│   │   │   ├── provider/       # Provider-specific listing & booking views
│   │   │   └── admin/          # Admin verification & analytics views
│   │   ├── services/           # Axios/Fetch API client wrappers
│   │   ├── utils/              # Formatters, currency helpers, date utilities
│   │   ├── App.jsx             # Root router & provider wrapper
│   │   ├── main.jsx            # Entry point
│   │   └── index.css           # Tailwind directives & global resets
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   └── .env.example            # Frontend environment variable template
│
└── server/                     # Backend Application (Node.js + Express)
    ├── src/
    │   ├── config/             # DB connection, Firebase Admin, Razorpay client
    │   ├── controllers/        # Route handlers (auth, listings, bookings, reviews)
    │   ├── middlewares/        # Auth verification, role guards, error handlers
    │   ├── models/             # Mongoose schemas (User, Listing, Booking, Review, etc.)
    │   ├── routes/             # Express route definitions grouped by resource
    │   ├── services/           # Business logic, email dispatch, notification service
    │   ├── sockets/            # Socket.io connection handlers & event emitters
    │   ├── utils/              # Helper functions, custom ApiError, async wrapper
    │   ├── validations/        # Joi or Zod validation schemas
    │   ├── app.js              # Express app configuration & middleware pipeline
    │   └── server.js           # Server entry point & HTTP listener
    ├── tests/                  # Unit and integration tests (Jest / Supertest)
    ├── package.json
    └── .env.example            # Backend environment variable template
```

---

## 3. Naming Conventions

Consistency across files, functions, and models ensures maintainability:

| Item | Convention | Example |
| :--- | :--- | :--- |
| **React Components** | `PascalCase.jsx` | `ListingCard.jsx`, `BookingModal.jsx` |
| **React Hooks** | `camelCase.js` prefixed with `use` | `useAuth.js`, `useListingFilters.js` |
| **React Contexts** | `PascalCaseContext.jsx` | `AuthContext.jsx`, `ThemeContext.jsx` |
| **Backend Controllers** | `camelCase.controller.js` | `listing.controller.js`, `booking.controller.js` |
| **Backend Routes** | `camelCase.routes.js` | `listing.routes.js`, `review.routes.js` |
| **Mongoose Models** | `PascalCase.js` (Singular) | `User.js`, `Listing.js`, `Booking.js` |
| **Validation Schemas** | `camelCase.validation.js` | `listing.validation.js` |
| **Database Collections** | Lowercase plural | `users`, `listings`, `bookings` |
| **API Endpoints** | Lowercase plural with hyphens | `/api/v1/listings`, `/api/v1/booking-requests` |
| **Environment Variables** | `UPPER_SNAKE_CASE` | `MONGO_URI`, `RAZORPAY_KEY_SECRET` |

---

## 4. Environment Variables & Secret Handling

1. **No Hardcoded Credentials:** Never hardcode database URIs, Firebase keys, Razorpay secret keys, or JWT secret phrases.
2. **Environment Templates (`.env.example`):**
   - Whenever a new environment variable is introduced, immediately add a documented dummy entry to `.env.example` in both `/client` and `/server`.
3. **Frontend Variable Isolation:** Only prefix variables with `VITE_` if they are safe to be exposed in the browser bundle (e.g., `VITE_GOOGLE_MAPS_API_KEY`, `VITE_RAZORPAY_KEY_ID`). Private secrets (e.g., `RAZORPAY_KEY_SECRET`, `JWT_SECRET`) must never touch client code.
4. **Git Protection:** Ensure `.gitignore` explicitly blocks:
   - `.env`
   - `.env.local`
   - `.env.*.local`
   - `firebase-adminsdk-*.json`
   - `*.pem` / `*.key`

---

## 5. Input Validation & Error Handling

1. **Server-Side Validation is Mandatory:**
   - Every incoming `req.body`, `req.query`, and `req.params` must be validated using **Zod** or **Joi** schemas before reaching controller logic.
   - Malformed requests must return `400 Bad Request` with structured error messages:
     ```json
     {
       "success": false,
       "message": "Validation failed",
       "errors": [
         { "field": "pricing.basePriceMonthly", "message": "Must be a positive number" }
       ]
     }
     ```
2. **Standardized API Response Envelope:**
   - **Success (2xx):**
     ```json
     {
       "success": true,
       "data": { ... },
       "message": "Optional descriptive status message"
     }
     ```
   - **Failure (4xx, 5xx):**
     ```json
     {
       "success": false,
       "error": {
         "code": "RESOURCE_NOT_FOUND",
         "message": "The requested listing could not be found."
       }
     }
     ```
3. **No Uncaught Exceptions:** Always wrap asynchronous route handlers in an `asyncHandler` utility or structured `try-catch` blocks that forward errors to the central Express error middleware.

---

## 6. Code Quality, Comments & Documentation

1. **Clean Code & Self-Documentation:**
   - Use meaningful function and variable names that reveal intent (e.g., `calculateCommissionFee(amount)` rather than `calc(x)`).
   - Functions should focus on a single responsibility and remain under 50 lines whenever feasible.
2. **Docstrings & Comments:**
   - Every controller, service method, and complex utility function must include a JSDoc block explaining purpose, parameters, and return types:
     ```javascript
     /**
      * Creates a Razorpay order for token advance payment.
      * @param {string} studentId - Authenticated student ID
      * @param {string} listingId - Targeted listing ID
      * @param {number} tokenAmount - Token deposit amount in INR
      * @returns {Promise<Object>} Created Razorpay order object
      */
     ```
3. **UI Code Conventions:**
   - Extract recurring UI patterns into `/components/common/`.
   - Never duplicate color hex values in styles; utilize the configured Tailwind design tokens:
     - Primary Blue: `#1D4ED8` (`blue-700`)
     - Accent Orange: `#F26A2A`
     - Alert Red: `#C00000`

---

## 7. Testing & Verification Requirements

1. **Unit Tests:**
   - Key business logic (commission calculations, date range validations, pricing calculations) must have dedicated unit tests.
2. **API Route Tests:**
   - Test authentication guards, validation rejections, and role-based permissions (`student` cannot access `/admin` or provider listings).
3. **Run Tests Before Marking Done:**
   - Any feature checked off in `/docs/PROGRESS.md` must pass its test suite cleanly.

---

## 8. Role-Based Security & Permissions Protocol

RentEasy strictly enforces three roles: `student`, `provider`, and `admin`.

| Resource / Action | Student | Provider | Admin |
| :--- | :---: | :---: | :---: |
| Browse & Search Listings | Allowed | Allowed | Allowed |
| Save to Wishlist | Allowed | Prohibited | Allowed |
| Book a Room / Token Payment | Allowed | Prohibited | Prohibited |
| Create / Edit Listings | Prohibited | Allowed (Own listings) | Allowed (All) |
| Approve / Reject Bookings | Prohibited | Allowed (Own listings) | Allowed (All) |
| Post Verified Review | Allowed (Only after verified stay) | Prohibited | Prohibited |
| Reply to Review | Prohibited | Allowed (Own listing reviews) | Allowed |
| Verify Listings & Issue Badges | Prohibited | Prohibited | Allowed |
| Moderate Reviews & Ban Users | Prohibited | Prohibited | Allowed |
| View Platform Financial KPIs | Prohibited | Prohibited | Allowed |

---

## 9. Workflow & Progress Tracking Protocol

Every developer or AI agent working on RentEasy must follow this exact sequence:

1. **Pre-Task Check:** Read [`/docs/PROGRESS.md`](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROGRESS.md) to identify the next sequential task and verify its dependencies.
2. **Execution:** Implement the requested feature adhering to all conventions in this document.
3. **Verification:** Test the feature, check console logs for errors, and verify responsive design (desktop and mobile viewports).
4. **Post-Task Update:**
   - Update [`/docs/PROGRESS.md`](file:///c:/Users/ishat/OneDrive/Documents/Projects/Easy%20Rent/docs/PROGRESS.md).
   - Mark the item from `[ ]` to `[x]`.
   - Add a brief entry in the "Changelog & Activity Log" section with the timestamp, files created/modified, and verification status.
