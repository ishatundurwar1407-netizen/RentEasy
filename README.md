# RentEasy 🏠

**Affordable student housing and local services in one place.**
Launch area: Alandi, Pune (near MITAOE).

RentEasy is a web app for students, interns and newcomers to find PGs, hostels, flats and everyday local services such as messes, laundry and transport.

## Features
- Listings with a map view and comparison
- Separate dashboards for students, providers and admins
- Bookings with Razorpay payments (test mode)
- Real-time chat
- Reviews, community posts and support tickets

## Tech stack
| Part | Tools |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, TanStack Query, Leaflet |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB with Mongoose |
| Auth | JWT, bcrypt |
| Testing | Jest, Supertest |

## Run locally
You need Node.js 20+ and MongoDB (local or Atlas).

```bash
git clone https://github.com/ishatundurwar1407-netizen/RentEasy.git
cd RentEasy
cp server/.env.example server/.env
cp client/.env.example client/.env
npm run install:all
npm run dev
```

- Frontend: http://localhost:5173
- Backend health check: http://localhost:5005/api/v1/health

Sample data: `npm run seed`

## Documentation
- [Project specification](docs/PROJECT_SPEC.md)
- [Progress checklist](docs/PROGRESS.md)
