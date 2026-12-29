# RentEasy Hybrid Recommendation Engine

> **Service:** `server/src/services/recommendation.service.js`  
> **Endpoint:** `GET /api/v1/recommendations` (optional auth; personalized when signed in, cold-start fallback otherwise)  
> **Recently Viewed Endpoint:** `GET /api/v1/recommendations/recently-viewed` (authenticated)

---

## 1. Overview

RentEasy uses a **hybrid scoring engine** that blends explicit student preferences, listing quality/trust signals, and implicit behavioral history (views, saves, and bookings). Every returned listing includes:

- `recommendationScore` (0–100)
- `scoreBreakdown` (per-signal normalized scores, 0–100)
- `whyRecommended` (array of up to 3 human-readable reasons)
- `primaryReason` (displayed as the **"Why recommended"** chip on every recommended card)

For new or unauthenticated users with no preferences or activity history, the engine seamlessly switches to a **Cold Start** fallback ranking popular verified listings near the MITAOE campus in Alandi, Pune.

---

## 2. Hard Compatibility Filtering

Before scoring, when personalization is active (`!isColdStart`), candidates are filtered for strict gender compatibility against `user.preferences.genderPref`:

| User `genderPref` | Excluded Listing `genderType` | Allowed |
| :--- | :--- | :--- |
| `male` | `girls` | `boys`, `co-ed`, `all` |
| `female` | `boys` | `girls`, `co-ed`, `all` |
| `any` / unset | *(none)* | All listings |

Only listings with `status: 'active'` are considered. Optional query parameter `?category=` narrows candidates to a single category.

---

## 3. Hybrid Scoring Formula

When a student has saved preferences or activity history, each compatible candidate receives a weighted score in $[0, 100]$:

$$S_{\text{base}} = 100 \times \sum_{i} w_i \cdot s_i$$

| Signal | Weight ($w_i$) | Range ($s_i$) | Logic |
| :--- | :---: | :---: | :--- |
| **Budget Fit** | `0.20` | $[0, 1]$ | `1.0` when `price` is within `[budgetMin, budgetMax]`. Below `budgetMin` decays gently (floor `0.5`). Above `budgetMax` decays linearly: $\max(0,\ 1 - 1.6 \times \frac{p - \text{max}}{\text{max}})$. |
| **Distance & Location** | `0.15` | $[0, 1]$ | Linear decay over `MAX_DISTANCE_KM = 5 km` from MITAOE: $\max(0,\ 1 - \frac{d}{5})$. Adds `+0.25` (capped at `1.0`) if the listing's `area`, `address`, or `city` matches `preferredLocation` (supports slash/comma-separated areas). |
| **Facility Match** | `0.15` | $[0, 1]$ | Normalizes aliases (e.g. `wi_fi`/`internet` → `wifi`, `food`/`mess` → `meals`, `geyser` → `hot_water`, `attached_bath` → `attached_bathroom`). Score is `matchedCount / preferredFacilities.size` with substring fallback for compound labels. If the user has no facility preferences, scores `0.4 + 0.6 * min(1, len / 6)`. |
| **Bayesian Rating** | `0.15` | $[0, 1]$ | Smooths ratings toward global prior mean $m = 3.8$ with minimum vote weight $C = 5$: $R_b = \frac{v}{v+C}r + \frac{C}{v+C}m$, normalized by dividing by `5`. Prevents a 1-review 5.0★ listing from outranking a 20-review 4.8★ stay. |
| **Verification** | `0.10` | $[0, 1]$ | `verified` = `1.0`, `pending` = `0.35`, `rejected` = `0.0`. |
| **Availability** | `0.10` | $[0, 1]$ | If `availableUnits <= 0` → `0.0`. Otherwise `0.65 + 0.35 * min(1, availableUnits / totalUnits)`. |
| **User History Affinity** | `0.15` | $[0, 1]$ | Combines weighted affinity vectors built from `ActivityLog` (`view_listing`), `savedListings`, and `Booking` history: `0.40 * categoryAffinity + 0.25 * areaAffinity + 0.20 * priceAffinity + 0.15 * facilityAffinity`. Defaults to neutral `0.5` when there is no history. |

**Weights sum:** $0.20 + 0.15 + 0.15 + 0.15 + 0.10 + 0.10 + 0.15 = 1.00$.

### Adjustments After Base Score
1. **Preferred Type Bonus:** If `listing.category` is in `user.preferences.preferredTypes`, add `+6` points (capped at `100`).
2. **Active Booking Downrank:** Listings where the student already has a `requested`, `approved`, or `paid` booking are multiplied by `0.6` so fresh options appear first.
3. **Sold-Out Penalty:** Listings with `availableUnits <= 0` are multiplied by `0.5`.

---

## 4. User History Signals

The engine aggregates up to 30 recent view logs, all saved listings, and up to 20 recent bookings:

| Action | Signal Weight | Decay |
| :--- | :---: | :--- |
| `view_listing` (`ActivityLog`) | `1.0` | Recency decay $0.92^{\text{rank}}$ (newest = rank 0) |
| `savedListings` (`User`) | `2.5` (area `2.0`, facility `1.2`) | None |
| `Booking` | `4.0` (area `3.0`, facility `1.5`) | None |

Each affinity map (`categoryAffinity`, `areaAffinity`, `facilityAffinity`) is max-normalized to $[0, 1]$. `avgObservedPrice` is the weighted average price across all interacted listings.

View telemetry is recorded on `GET /api/v1/listings/:id` using `optionalAuth` middleware so authenticated student views populate `ActivityLog` automatically.

---

## 5. Cold Start Fallback

When the user is unauthenticated **or** has neither a saved preference profile nor any view/save/booking history (`isColdStart: true`), the engine switches to a campus popularity ranking:

$$S_{\text{cold}} = 100 \times \left(0.28 \cdot \text{distance} + 0.22 \cdot \text{rating} + 0.20 \cdot \text{verification} + 0.18 \cdot \text{popularity} + 0.12 \cdot \text{availability}\right)$$

where $\text{popularity} = \min\!\left(1,\ \frac{\text{listing.views}}{\max\limits_{c \in C} c.\text{views}}\right)$.

Cold-start reason chips highlight `"Verified near campus"`, `"<d> km to MITAOE"`, `"Top rated (X★)"`, or `"Popular near MITAOE"`.

---

## 6. "Because you viewed..." Section

If the student has at least one recently viewed active listing, the most recent one becomes the **seed listing**. Every other gender-compatible active listing is scored using content-based similarity (0–100):

| Similarity Component | Weight | Rule |
| :--- | :---: | :--- |
| Same Category | `0.35` | Exact category match |
| Price Proximity | `0.25` | $\max(0,\ 1 - \frac{|p_c - p_s|}{p_s})$ |
| Shared Facilities | `0.20` | Jaccard overlap $\frac{|F_s \cap F_c|}{|F_s \cup F_c|}$ on canonicalized facility sets |
| Area / Distance Closeness | `0.10` | Exact area match (`1.0`) or linear decay over `3 km` difference |
| Gender Compatibility | `0.05` | Same `genderType` or `all` |
| Rating Quality | `0.05` | Bayesian rating score |

The top 4 results are returned under `becauseYouViewed: { seedListing, listings }`, each carrying `similarityScore` and a primary reason chip of `"Similar to <seed listing title>"`.

---

## 7. API Contract

### `GET /api/v1/recommendations`
- **Auth:** Optional (`Authorization: Bearer <token>` enables personalization)
- **Query Params:**
  - `limit` (optional, default `8`, max `24`)
  - `category` (optional, e.g. `pg`, `hostel`, `mess`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Personalized recommendations retrieved.",
  "data": {
    "recommendations": [
      {
        "_id": "...",
        "title": "Sai Krupa Boys Deluxe PG",
        "category": "pg",
        "price": 6500,
        "recommendationScore": 91.4,
        "scoreBreakdown": {
          "budget": 100,
          "distance": 94,
          "facilities": 100,
          "rating": 90,
          "verification": 100,
          "availability": 88,
          "history": 82
        },
        "whyRecommended": [
          "Fits your budget",
          "Preferred type: PG",
          "Only 0.3 km to MITAOE"
        ],
        "primaryReason": "Fits your budget"
      }
    ],
    "becauseYouViewed": {
      "seedListing": {
        "_id": "...",
        "title": "Green Villa PG",
        "category": "pg",
        "area": "Alandi",
        "price": 6000
      },
      "listings": [
        {
          "_id": "...",
          "title": "Sai Krupa Boys Deluxe PG",
          "similarityScore": 84,
          "primaryReason": "Similar to Green Villa PG",
          "whyRecommended": ["Similar to Green Villa PG", "Verified stay", "Similar budget"]
        }
      ]
    },
    "isColdStart": false,
    "meta": {
      "totalCandidates": 31,
      "evaluatedCount": 24,
      "hasPreferenceProfile": true,
      "hasHistorySignals": true,
      "viewedCount": 4,
      "savedCount": 3,
      "bookingCount": 1,
      "weights": {
        "budget": 0.2,
        "distance": 0.15,
        "facilities": 0.15,
        "rating": 0.15,
        "verification": 0.1,
        "availability": 0.1,
        "history": 0.15
      }
    }
  }
}
```

### `GET /api/v1/recommendations/recently-viewed`
- **Auth:** Required (`Authorization: Bearer <token>`)
- **Query Params:** `limit` (optional, default `8`, max `20`)
- **Response (`200 OK`):** `{ success: true, data: { listings: [ ...with viewedAt ] } }`
