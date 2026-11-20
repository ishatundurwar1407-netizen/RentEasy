# RentEasy — Comprehensive Product Specification

> **Tagline:** *"Affordable student housing and local services in one place."*  
> **Initial Launch Area:** Alandi, Pune (near MIT Academy of Engineering – MITAOE), expanding city-wide across Pune.  
> **Document Version:** 1.0.0  
> **Status:** Approved Specification  

---

## 1. Executive Summary & Problem Statement

### 1.1 The Problem
Every academic year, thousands of students and young professionals relocate to educational hubs such as Alandi and greater Pune. Finding safe, affordable, and verified accommodation alongside essential everyday services is an overwhelming, fragmented, and vulnerable process:
- **Brokerage Exploitation & Hidden Costs:** Unregulated brokers charge exorbitant fees for substandard accommodation with deceptive photos and terms.
- **Unverified & Misleading Listings:** Students often arrive only to find out amenities (Wi-Fi, potable water, food, security) were misrepresented or non-existent.
- **Fragmented Local Services:** Finding a trustworthy mess, reliable laundry vendor, pocket-friendly tiffin/catering, or daily transit requires word-of-mouth guesswork.
- **Lack of Genuine Feedback:** Existing portals host fake reviews or prevent tenants from posting honest experiences without owner retaliation.
- **Cumbersome Booking & Deposit Security:** Advance deposits are exchanged informally via UPI with zero booking confirmation, refund guarantees, or dispute arbitration.

### 1.2 The Solution: RentEasy
**RentEasy** is an all-in-one web platform engineered specifically for students and newcomers. It unifies verified PGs, hostels, flats, and essential local amenities (messes, laundry, healthcare, transport) under a single trusted digital roof. Featuring strict physical/document verification, locked verified reviews, real-time bed/room availability, transparent token booking with Razorpay escrow-style token confirmation, direct messaging, and tailored student-centric recommendations.

---

## 2. Target Audience & User Personas

RentEasy operates on a strictly segmented **3-Role Access Model**:

```
               ┌────────────────────────────────────────────────────────┐
               │                       RENTEASY                         │
               └───────────┬────────────────┬─────────────────┬──────────┘
                           │                │                 │
                           ▼                ▼                 ▼
                 ┌──────────────────┐ ┌───────────┐ ┌───────────────────┐
                 │ Student/Newcomer │ │ Provider  │ │ Platform Admin    │
                 │ (Primary User)   │ │ (Partner) │ │ (Super & Support) │
                 └──────────────────┘ └───────────┘ └───────────────────┘
```

### 2.1 Role 1: Student / Newcomer (Primary Consumer)
- **Profile:** College students (e.g., MITAOE students in Alandi), interns, and fresh graduates moving on modest monthly budgets (₹3,000 – ₹12,000/month).
- **Core Needs:** Proximity to campus, verified facilities, budget transparency, safety/security, peer reviews, effortless comparison.
- **Primary Actions:**
  - Search and filter accommodation and services by distance, price, facilities, and gender.
  - Explore interactive Google Map view with nearby colleges and bus stops.
  - Save favorites to wishlist and share comparisons with roommates or parents.
  - Chat directly with owners or initiate WhatsApp chats.
  - Reserve room/bed with a refundable/token advance payment.
  - Submit genuine verified reviews, rate services, post tips, and earn referral perks.

### 2.2 Role 2: Provider / Owner (Secondary Partner)
- **Profile:** PG owners, hostel wardens, flat landlords, mess caterers, laundry operators, and local transport/cab providers.
- **Core Needs:** Direct reach to incoming student batches, zero broker commissions, occupancy maximization, timely advance tokens, transparent reputation management.
- **Primary Actions:**
  - Onboard and manage multiple service listings (PG, Hostel, Flat, Mess, Laundry, Transport, etc.).
  - Upload photos, KYC documents, electricity bills, and property ownership proofs for the "Verified Badge".
  - Manage real-time inventory (total beds, vacant beds, room types, mess meal slots).
  - Review, accept, or decline booking requests with customizable occupancy rules.
  - Communicate with interested students through built-in chat.
  - Upgrade to subscription plans (Free, Basic, Premium) for featured search placement and analytics.

### 2.3 Role 3: Platform Admin (System Operator & Moderator)
- **Profile:** RentEasy operations team, trust & safety managers, and campus community heads.
- **Core Needs:** Platform integrity, fraud prevention, dispute resolution, monetization tracking, community moderation.
- **Primary Actions:**
  - Audit and inspect listing submissions; approve/reject "Verified" status based on KYC and site inspections.
  - Moderate flagged reviews, comments, and reported abuse.
  - Track transactional commission splits (₹20 - ₹50/booking) and provider subscriptions.
  - Monitor live business analytics (active users, CAC, booking conversion rates, retention, revenue).
  - Manage support tickets and community ambassador programs.

---

## 3. Product Architecture & Technical Stack

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│                               FRONTEND (Client)                                   │
│  React.js (Vite) • Tailwind CSS • React Router • Lucide Icons • Socket.io Client  │
│  PWA Service Workers • Google Maps JS API & Places • Responsive & Dark/Light Mode │
└───────────────────────────┬───────────────────────────────────────────────────────┘
                            │ HTTPS / WSS / REST API
┌───────────────────────────▼───────────────────────────────────────────────────────┐
│                               BACKEND (Server)                                    │
│  Node.js • Express.js • Socket.io Engine • JWT & Firebase Admin Auth              │
│  Joi/Zod Input Validation • Razorpay SDK • Nodemailer • Winston Logger • Helmet   │
└───────────────────────────┬───────────────────────────────────────────────────────┘
                            │ Mongoose ODM / Cloud Storage
┌───────────────────────────▼───────────────────────────────────────────────────────┐
│                           DATA & THIRD-PARTY SERVICES                             │
│  MongoDB Atlas (GeoJSON & Schemas) • Firebase Storage (Media & KYC)               │
│  Google Maps Platform (Places, Distance Matrix) • Razorpay Payments (Test/Live)   │
│  AWS Cloud (EC2 / S3 / CloudFront) • SendGrid/SMTP Email Gateway                  │
└───────────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Technology Matrix
| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | React.js 18+ with Vite | Blazing-fast build times, modular component hierarchy, robust ecosystem. |
| **Styling & UI** | Tailwind CSS + Lucide React | High-velocity utility-first CSS, custom theme configuration, standard accessibility support. |
| **State & Routing** | Context API + React Router v6 | Lightweight, declarative client-side routing and clean authentication state handling. |
| **Backend Runtime** | Node.js (v20 LTS) & Express.js | Scalable asynchronous I/O, enterprise-grade middleware ecosystem, JSON-native operations. |
| **Database** | MongoDB with Mongoose ODM | Schema flexibility for diverse listing types (PG vs. Mess vs. Transport), native 2dsphere GeoJSON spatial queries. |
| **Authentication** | Firebase Auth & Custom JWT | Hybrid flexibility: Email/Password, Google OAuth 2.0, Phone OTP optional with custom claim role assignment. |
| **Real-time Communication** | Socket.io | Bi-directional WebSocket channels for live student-owner chats, instant booking status alerts, and live availability broadcasts. |
| **Payment Gateway** | Razorpay (Test & Production) | Standard payment gateway in India, supports UPI, Debit/Credit Cards, NetBanking, and automated webhook callbacks. |
| **Asset Storage** | Firebase Storage / AWS S3 | Secure, CDN-cached bucket storage for high-resolution property imagery, student inspection photos, and KYC documents. |
| **Maps & Geo-Services** | Google Maps JavaScript API + Places API | Accurate coordinate mapping, radius distance calculations relative to MITAOE campus, street-level wayfinding. |
| **Deployment Target** | AWS (EC2 / Elastic Beanstalk for API, S3 + CloudFront for SPA) | High availability, scalable traffic distribution, edge caching, and cost-effective hosting. |

---

## 4. Detailed Feature Specifications

### 4.1 Authentication, Authorization & User Profiles
- **Authentication Flows:**
  - Traditional Email + Password registration with email verification link.
  - One-tap Google Sign-In via Firebase Auth.
  - Optional Mobile OTP authentication via Firebase Phone Auth for fast Indian user onboarding.
- **Role-Based Access Control (RBAC):**
  - Roles: `student`, `provider`, `admin`.
  - Protected API routes verified via JWT middleware reading user role claims.
  - Automatic redirect based on role post-login (e.g., student to Explore/Home, provider to Provider Dashboard, admin to Admin Portal).
- **Profile Management:**
  - **Student:** College name, graduation year, gender, preferred roommate type, emergency contact, dietary preference.
  - **Provider:** Business name, physical office address, GST/Aadhaar/PAN verification details, contact phone, operating hours.

### 4.2 Home Page & Discovery Experience
- **Hero Search Engine:**
  - Multi-parameter search bar: Location autocomplete (Alandi, Dighi, Moshi, Pune), Category selector, and Budget range.
  - College landmark quick-filter: "Near MIT Academy of Engineering (MITAOE)", "Near Alandi Bus Stand", "Near Vishwa Vishwani".
- **Primary Category Grid:**
  1. **PGs (Paying Guests):** Single, double, triple sharing with food/non-food options.
  2. **Hostels:** Registered private and institutional boy/girl hostels.
  3. **Rooms & Independent Flats:** 1RK, 1BHK, 2BHK rental flats for flatmates.
  4. **Messes & Tiffins:** Daily, weekly, monthly subscription meal services with daily menu previews.
  5. **Laundry Services:** Per-kilo and monthly package laundromats with doorstep pickup.
  6. **Transport & Commute:** Shared autos, daily shuttles to Pune station, bike rentals.
  7. **Healthcare & Clinics:** Pharmacies with delivery, nearby doctors, emergency numbers.
  8. **Other Daily Needs:** Stationery, print shops, water can delivery, repairmen.
- **Curated Sections:**
  - "Top Verified Listings Near MITAOE"
  - "Budget-Friendly PGs Under ₹5,000/month"
  - "Recently Added Student Rooms"
  - "Community Recommended Messes"

### 4.3 Search, Filtering, Sorting & Interactive Map View
- **Search & Filter Pipeline:**
  - **Category & Sub-Type:** Boy, Girl, Co-ed, 1RK, 1BHK, Private, Shared.
  - **Budget Slider:** Dynamic slider ranging from ₹1,000 to ₹30,000+ with minimum-maximum constraints.
  - **Facilities Checklist:** Wi-Fi, 3 Meals Included, Air Conditioning (AC), Attached Bathroom, 24/7 Hot Water (Geyser), Power Backup, Washing Machine, CCTV & Security Guard, Biometric Entry, Bike Parking, Refrigerator.
  - **Proximity Slider:** Radius search from college campus (0.5 km, 1 km, 2 km, 5 km, 10 km).
  - **Verification Filter:** Toggle for "Verified Only" properties.
- **Sorting Mechanisms:**
  - Distance: Closest to College first.
  - Price: Low to High & High to Low.
  - Rating: Highest Customer Reviews first.
  - Freshness: Most Recently Listed.
- **Split List & Map View:**
  - Seamless toggle between Responsive Grid List and Interactive Google Map.
  - Map displays custom color-coded category markers with price labels.
  - Hovering or tapping a pin brings up an interactive listing preview card (title, photo, distance from MITAOE, price, verified badge).

### 4.4 Listing Details & Virtual Tour Experience
- **Media Gallery:** Responsive masonry/carousel image gallery with full-screen zoom and 360°/video tour support.
- **Core Property Data:** Room configurations, deposit terms, notice period, lock-in duration, maintenance fees.
- **Amenity Badges:** Clear visual icons differentiating complimentary vs. chargeable amenities.
- **Real-Time Bed/Room Availability:** Live tracker displaying "Only 2 Beds Left in 3-Sharing Room" or "Fully Booked".
- **House & Living Rules:** Curfew timings, visitors allowed/prohibited, smoking/alcohol policies, pet friendliness.
- **Location & Neighborhood Matrix:** Interactive map pinpointing the exact address, distance to MITAOE, closest bus stops, medical stores, and partner messes.
- **Owner Card & Contact Triggers:**
  - "Book Now" (Opens token booking drawer).
  - "In-App Chat" (Launches Socket.io messenger).
  - "WhatsApp Chat" (Launches pre-filled `https://wa.me/` direct inquiry link).

### 4.5 The Trust Engine: Verified Badge System
To eliminate scams, RentEasy implements an uncompromising 2-tier verification pipeline:
1. **Document Verification (Level 1):** Provider submits property deed / lease agreement, electricity utility bill, government photo ID (Aadhaar/PAN), and police verification certificate.
2. **Physical / Video Inspection (Level 2):** RentEasy field agent or campus ambassador visits the premises to audit hygiene, security cameras, Wi-Fi speed, and bed count.
3. **Admin Verification Dashboard:** Admins review checklist, approve the listing, and activate the blue **"RentEasy Verified"** seal on the card and detail page.

### 4.6 Booking Engine, Token Payments & Razorpay
- **Reservation Workflow:**
  ```
  Student selects Room & Move-in Date 
         │
         ▼
  Clicks "Book Now" & Enters Guest Details
         │
         ▼
  Pays Token Amount (₹500 - ₹2,000 via Razorpay Test/Live)
         │
         ▼
  Booking Status set to "Pending_Owner_Approval"
         │
         ├────────────────────────────────────────┐
         ▼                                        ▼
  Owner Approves within 24h              Owner Rejects / Times Out
         │                                        │
         ▼                                        ▼
  Booking Confirmed                      Full Refund Triggered
  Platform Deducts ₹20 - ₹50 Commission  Token Returned to Student
  Remaining Token credited to Owner
  ```
- **Monetization Commission Mechanics:**
  - Platform retains a flat **₹20 to ₹50** fee per successful booking (average ₹35).
  - Payment gateway variable charge: ~₹8.
  - Net platform unit margin: ~₹27 per transaction.

### 4.7 Real-Time In-App Chat & WhatsApp Integration
- **Socket.io Messenger:**
  - Threaded real-time chat between students and listing owners.
  - Read receipts, typing indicators, and message timestamps.
  - Automatic system messages: "Booking #RE-8910 approved by owner".
- **WhatsApp Direct Access:**
  - Direct click-to-chat button with URL-encoded query: *"Hello, I found your listing 'Green Villa PG' on RentEasy and would like to know if a bed is available from August 1st."*

### 4.8 Genuine Review & Rating Integrity
- **Anti-Spam Review Lock:**
  - Reviews can **only** be authored by users who have a confirmed completed booking or an admin-verified physical visit pass.
  - Rating breakdown: Cleanliness, Food Quality, Safety, Wi-Fi Speed, Owner Behavior (1-5 stars) + overall composite score.
  - Photo attachments permitted to document true living conditions.
- **Owner Recourse & Community Moderation:**
  - Property owners receive an in-dashboard notification and are entitled to a single public reply to clarify or resolve complaints.
  - Report abuse button sends flags directly to the Admin Moderation Queue.

### 4.9 Dashboards & User Portals

#### 4.9.1 Student Dashboard
- **My Bookings:** Active reservations, move-in countdown, receipt download, cancellation requests.
- **Saved Wishlist:** One-click bookmarked properties and mess subscriptions.
- **Recently Viewed:** History carousel of recently browsed accommodations.
- **My Reviews:** List of published reviews with edit permissions within 7 days.
- **Preferences & Profile:** College year, dietary preferences, budget alerts.

#### 4.9.2 Provider Dashboard
- **Listing Management:** Create, edit, pause, and delete listings with high-res photo uploads.
- **Inventory Matrix:** Real-time toggles to increment/decrement available beds and rooms.
- **Booking Manager:** Real-time incoming booking requests with "Accept" or "Decline" buttons.
- **Earnings & Ledger:** Total tokens collected, platform commission deductions, pending bank payouts.
- **Subscription Center:** Manage Free, Basic, or Premium tier subscriptions.

#### 4.9.3 Admin Super-Dashboard
- **Verification Desk:** Review pending listings, inspect submitted KYC documents, approve/reject with notes.
- **Review Moderation Desk:** Review reported reviews, hide toxic or fraudulent posts.
- **User & Provider Management:** Ban abusive accounts, verify host identities.
- **Financial Analytics:** Total booking volume, gross merchandise value (GMV), net commission earnings, provider subscription MRR.
- **KPI Metrics:** Daily Active Users (DAU), Monthly Active Users (MAU), Customer Acquisition Cost (CAC), Booking Conversion Rates.

### 4.10 Provider Subscription Engine (SaaS Model)
| Tier | Pricing | Features & Visibility |
| :--- | :--- | :--- |
| **Free Tier** | ₹0/month | Up to 1 active listing, standard search rank, 5% booking commission, standard support. |
| **Basic Partner** | ₹499/month | Up to 3 listings, "Featured" badge on search results, 3x priority placement in category tiles, reduced ₹25 flat commission. |
| **Premium Partner** | ₹999/month | Unlimited listings, top-of-search pinned placement, WhatsApp direct leads unlocked, zero booking commission fee, dedicated account manager. |

### 4.11 Personalized Recommendation Engine
- **Heuristic & Algorithmic Suggestions:**
  - Evaluates user profile (e.g., student attends MITAOE, prefers Vegetarian mess, max budget ₹6,000).
  - Cross-references distance matrix and surfaces top 3 compatible PGs and closest 2 matching messes.
  - "Students from your college also booked..." collaborative filtering module.

### 4.12 Community & Student Ambassador Program
- **Community Forum / Campus Tips:**
  - Student-authored guides: "Best study cafes near MITAOE", "Alandi bus timing hacks", "Affordable tiffin services that deliver to hostels".
- **Referral & Ambassador Engine:**
  - Unique referral links for students. When a friend books through the link, both receive ₹100 food delivery vouchers or platform cashback.
  - Campus Ambassador badges for student influencers who conduct on-site physical audits.

### 4.13 Customer Support & Post-Booking Feedback
- **Help Center & Dynamic FAQ:** Searchable knowledge base addressing booking, refunds, security deposits, and landlord disputes.
- **Ticketing System:** Structured support form generating tracked ticket IDs for issues requiring human intervention.
- **CSAT Survey:** Triggered 48 hours post move-in asking: *"Did the PG match the photos on RentEasy?"* (Score 1-5 + feedback).

### 4.14 Notifications Engine
- **In-App Real-time Notifications:** Web push / bell icon alerts powered by Socket.io and DB persistence.
- **Transactional Emails:** Triggered via Nodemailer/SendGrid for account confirmation, booking receipts, payment invoices, and owner approval alerts.

---

## 5. Design System, Color Palette & UI/UX Standards

### 5.1 Color Scheme
| Semantic Token | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Primary Brand Blue** | `#1D4ED8` (Tailwind `blue-700`) | Core brand authority, primary buttons, active state, trust markers. |
| **Accent Orange** | `#F26A2A` | High-energy secondary accent, "Book Now" CTAs, special promotions, badges. |
| **Alert & Accent Red** | `#C00000` | Critical notifications, urgent availability alerts ("1 bed left"), cancellation actions. |
| **Background Light** | `#F8FAFC` (Tailwind `slate-50`) | Clean, non-distracting canvas for daylight reading. |
| **Surface Card Light** | `#FFFFFF` | Crisp white cards with soft boundary borders. |
| **Background Dark** | `#0F172A` (Tailwind `slate-900`) | High-contrast, battery-efficient dark mode. |
| **Surface Card Dark** | `#1E293B` (Tailwind `slate-800`) | Distinct card elements in dark mode. |
| **Success Green** | `#16A34A` | Verified badges, successful booking confirmations, active status. |

### 5.2 Typography & UI Aesthetics
- **Typeface:** Inter (`font-sans`) via Google Fonts with fallback to system UI fonts.
- **Card Styling:** `rounded-2xl`, subtle shadows (`shadow-sm` transitioning to `shadow-md` on hover), fine borders (`border border-slate-100 dark:border-slate-800`).
- **Responsive Standard:** Mobile-first architecture ensuring seamless 360px viewport experiences up to 4K desktop displays.
- **Accessibility:** WCAG 2.1 AA compliance, accessible color contrast ratios, screen reader labels, keyboard navigable modals and filters.

---

## 6. Database Schema Design (MongoDB / Mongoose)

```
   ┌──────────────┐          ┌────────────────┐          ┌─────────────┐
   │    User      │ 1      * │    Listing     │ 1      * │   Booking   │
   │──────────────│──────────│────────────────│──────────│─────────────│
   │ _id          │          │ _id            │          │ _id         │
   │ email, role  │          │ ownerId (User) │          │ studentId   │
   │ profileData  │          │ category, geo  │          │ listingId   │
   └──────┬───────┘          │ pricing, media │          │ tokenAmount │
          │                  └───────┬────────┘          │ status      │
          │                          │                   └─────────────┘
          │ 1                      1 │
          │                          │
          │ *                      * │
   ┌──────▼───────┐          ┌───────▼────────┐
   │ Conversation │          │     Review     │
   │ & Message    │          │────────────────│
   │──────────────│          │ _id, rating    │
   │ participants │          │ studentId      │
   │ body, time   │          │ listingId      │
   └──────────────┘          │ verifiedStay   │
                             └────────────────┘
```

### 6.1 User Schema (`users`)
```typescript
{
  _id: ObjectId,
  email: { type: String, unique: true, required: true },
  passwordHash: { type: String, select: false },
  firebaseUid: { type: String, unique: true, sparse: true },
  role: { type: String, enum: ['student', 'provider', 'admin'], default: 'student' },
  name: { type: String, required: true },
  phone: { type: String },
  avatarUrl: { type: String },
  isVerified: { type: Boolean, default: false },
  studentProfile: {
    college: { type: String, default: 'MITAOE' },
    courseYear: { type: String },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    preferences: {
      budgetMax: Number,
      diet: { type: String, enum: ['veg', 'non-veg', 'any'] },
      sharingPreference: [String]
    }
  },
  providerProfile: {
    businessName: { type: String },
    idDocumentUrl: { type: String },
    subscriptionTier: { type: String, enum: ['free', 'basic', 'premium'], default: 'free' },
    subscriptionExpiresAt: Date
  },
  savedListings: [{ type: ObjectId, ref: 'Listing' }],
  createdAt: Date,
  updatedAt: Date
}
```

### 6.2 Listing Schema (`listings`)
```typescript
{
  _id: ObjectId,
  ownerId: { type: ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  slug: { type: String, unique: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['pg', 'hostel', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other'],
    required: true 
  },
  genderSuitability: { type: String, enum: ['boys', 'girls', 'co-ed', 'family', 'all'], default: 'all' },
  address: {
    street: String,
    landmark: { type: String, default: 'Near MITAOE' },
    area: { type: String, default: 'Alandi' },
    city: { type: String, default: 'Pune' },
    pincode: String,
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: [Number] // [longitude, latitude] for 2dsphere indexing
    }
  },
  distanceFromCollegeKm: { type: Number },
  pricing: {
    basePriceMonthly: { type: Number, required: true },
    securityDeposit: { type: Number, default: 0 },
    tokenAmount: { type: Number, default: 500 },
    pricingUnit: { type: String, default: 'month' } // 'month', 'meal', 'item', 'trip'
  },
  inventory: {
    totalUnits: { type: Number, default: 1 },
    availableUnits: { type: Number, default: 1 },
    unitType: { type: String, default: 'bed' } // 'bed', 'room', 'flat', 'slot'
  },
  facilities: [{ type: String }], // 'wifi', 'food', 'ac', 'attached_bath', 'parking', 'security', 'cctv'
  rules: [{ type: String }], // 'gate_closes_10pm', 'no_smoking', 'visitors_allowed'
  photos: [{ url: String, caption: String }],
  verificationStatus: { 
    type: String, 
    enum: ['unverified', 'pending_audit', 'verified', 'rejected'], 
    default: 'unverified' 
  },
  verificationNotes: String,
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  createdAt: Date,
  updatedAt: Date
}
```

### 6.3 Booking Schema (`bookings`)
```typescript
{
  _id: ObjectId,
  bookingCode: { type: String, unique: true }, // e.g. RE-2026-9041
  studentId: { type: ObjectId, ref: 'User', required: true },
  listingId: { type: ObjectId, ref: 'Listing', required: true },
  ownerId: { type: ObjectId, ref: 'User', required: true },
  moveInDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed'], 
    default: 'pending' 
  },
  pricingBreakdown: {
    tokenPaid: Number,
    platformCommission: { type: Number, default: 35 },
    ownerReceivable: Number,
    currency: { type: String, default: 'INR' }
  },
  paymentDetails: {
    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,
    paymentStatus: { type: String, enum: ['created', 'authorized', 'captured', 'refunded', 'failed'] }
  },
  cancellationReason: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 6.4 Review Schema (`reviews`)
```typescript
{
  _id: ObjectId,
  listingId: { type: ObjectId, ref: 'Listing', required: true },
  studentId: { type: ObjectId, ref: 'User', required: true },
  bookingId: { type: ObjectId, ref: 'Booking', required: true, unique: true },
  ratings: {
    cleanliness: { type: Number, min: 1, max: 5 },
    food: { type: Number, min: 1, max: 5 },
    safety: { type: Number, min: 1, max: 5 },
    amenities: { type: Number, min: 1, max: 5 },
    overall: { type: Number, min: 1, max: 5, required: true }
  },
  comment: { type: String, required: true },
  photos: [String],
  ownerResponse: {
    message: String,
    respondedAt: Date
  },
  isFlagged: { type: Boolean, default: false },
  createdAt: Date
}
```

### 6.5 Conversation & Message Schemas (`conversations`, `messages`)
```typescript
// Conversation
{
  _id: ObjectId,
  participants: [{ type: ObjectId, ref: 'User' }],
  listingId: { type: ObjectId, ref: 'Listing' },
  lastMessage: {
    text: String,
    senderId: { type: ObjectId, ref: 'User' },
    sentAt: Date
  },
  updatedAt: Date
}

// Message
{
  _id: ObjectId,
  conversationId: { type: ObjectId, ref: 'Conversation', required: true },
  senderId: { type: ObjectId, ref: 'User', required: true },
  recipientId: { type: ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: Date
}
```

---

## 7. REST API Endpoints Specification

### 7.1 Auth Routes (`/api/v1/auth`)
- `POST /register`: Register user with email, password, role.
- `POST /login`: Authenticate and issue JWT.
- `POST /google`: Verify Firebase Google token and link session.
- `POST /refresh-token`: Refresh expired access token.
- `GET /me`: Fetch authenticated user profile.

### 7.2 Listing Routes (`/api/v1/listings`)
- `GET /`: Search and query listings with filters, geo-radius, pagination.
- `GET /nearby`: Geo-queries for listings around coordinate lat/lng.
- `GET /:id`: Fetch detailed listing record.
- `POST /`: Create listing (Provider/Admin only).
- `PUT /:id`: Update listing attributes or availability.
- `DELETE /:id`: Deactivate listing.
- `PATCH /:id/verify`: Admin verification action (Approve/Reject).

### 7.3 Booking Routes (`/api/v1/bookings`)
- `POST /create-order`: Initialize Razorpay token payment order.
- `POST /confirm`: Verify Razorpay signature and create booking record.
- `GET /my-bookings`: Retrieve student's booking history.
- `GET /owner-requests`: Retrieve provider's incoming bookings.
- `PATCH /:id/status`: Provider approves or rejects booking request.

### 7.4 Review Routes (`/api/v1/reviews`)
- `GET /listing/:listingId`: Get verified reviews for a listing.
- `POST /`: Submit new review (requires validated booking ID).
- `POST /:id/reply`: Provider reply to review.
- `POST /:id/flag`: Flag review for moderation.

### 7.5 Chat & Communication Routes (`/api/v1/chats`)
- `GET /conversations`: Retrieve user's conversation list.
- `GET /conversations/:id/messages`: Retrieve chat history.
- `POST /conversations/:id/messages`: Send message (also triggers Socket.io).

### 7.6 Dashboard & Admin Routes (`/api/v1/admin`)
- `GET /analytics/kpis`: Active users, bookings, GMV, commission metrics.
- `GET /verifications/pending`: Queue of unverified listings.
- `GET /reviews/flagged`: Moderation queue.
- `PATCH /users/:id/ban`: Toggle user account lock.

---

## 8. Financial Model & Economics

### 8.1 Unit Economics per Booking
- **Average Token Collected:** ₹1,000 (Refundable if owner declines).
- **Platform Commission:** ₹20 to ₹50 (Average modeled at **₹35**).
- **Payment Processing Fee (Razorpay):** ~₹8 (0.8% average for UPI transactions).
- **Net Profit per Booking:** **₹27** (77.1% gross margin on transaction fee).

### 8.2 Monthly Recurring Revenue (MRR) Projections (Alandi Campus Pilot)
- 500 Students Booked / Month = **₹17,500** in transaction fees.
- 25 Basic Provider Subscriptions (@ ₹499) = **₹12,475**.
- 10 Premium Provider Subscriptions (@ ₹999) = **₹9,990**.
- **Projected Alandi Pilot MRR:** **~₹40,000/month** at sub-10% local market penetration.

---

## 9. Non-Functional Requirements & Security Guidelines
- **Performance:** Sub-200ms API response time, Google Lighthouse score > 90 across Mobile & Desktop.
- **Security:**
  - Strict HTTPS with TLS 1.3.
  - OWASP Top 10 mitigation: XSS sanitization, CORS protection, SQL/NoSQL injection guards via Mongoose casting.
  - Helmet.js security headers and Express rate-limiting (100 requests / 15 minutes / IP).
  - Razorpay webhook signature validation.
- **PWA Capabilities:** Installable to mobile home screen, offline cached skeleton loaders, background sync.
- **SEO & Social Sharing:** Dynamic OpenGraph tags, SSR/Prerendering or JSON-LD structured data for accommodation listings.
