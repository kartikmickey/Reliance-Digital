# VoltKart - full-stack electronics store with an AI shopping assistant

![CI](https://github.com/kartikmickey/Reliance-Digital/actions/workflows/ci.yml/badge.svg)

A responsive e-commerce app (React 18, Chakra UI, Firebase, Netlify Functions, Gemini) with per-user cloud data,
an admin dashboard and a retrieval-grounded AI assistant. Everything runs on **free tiers** (no card needed).

> Portfolio project: a demo store. Payments are simulated; product images belong to their owners.

## Highlights

- **AI shopping assistant** - ask "best laptop under ₹50,000 for students". A local intent parser (category, budget, brand,
  use-case) retrieves candidate products; a Netlify Function sends **only those candidates** to Google Gemini, which explains the
  best pick. Grounded in the catalogue (no invented products or prices), key stays server-side, and it degrades to a rule-based
  answer if the API is unavailable.
- **Firebase Auth + Firestore** - email/password accounts. Cart, wishlist, saved addresses and orders are stored per user,
  loaded on login (guest cart is merged in) and wiped from the device on logout.
- **Admin dashboard (`/admin`)** - product CRUD with multiple images, specs and stock; order status management;
  coupons; revenue / best-seller / low-stock stats. Access = a document in `admins/{uid}`, enforced by security rules.
- **Reviews** - one review per user per product (edit / delete own).
- **Security rules** (`firestore.rules`) - users only read their own data; products are public-read / admin-write; orders can be
  created by their owner and only have `status` changed by admins.
- **Fully responsive**, dark mode, skeleton loaders, error/retry states, lazy-loaded routes, shareable filter URLs.
- **Tests + CI** - Jest/React Testing Library for cart maths, coupon rules, route guards and the assistant parser; GitHub Actions runs tests and a production build.

## Design decisions and trade-offs

| Decision | Why |
| --- | --- |
| Firestore (NoSQL) with per-user documents | Free without a card; reads are always "my data" or "the catalogue"; rules are simple to reason about |
| Catalogue fetched once, filtered client-side | ~tens of products: instant UI, no request per click |
| Gemini behind a serverless function, candidates only | Keeps the key private, limits cost, prevents hallucinated products |
| Admin = `admins` collection, not custom claims | Custom claims need Cloud Functions (paid plan) |
| Stock and coupons are **not** server-validated | Doing this securely needs Cloud Functions; a production store would decrement stock and verify coupons in a transaction on the server |
| Payments simulated | No real card data is collected |

## Architecture

```
src/
  api/        catalogue client (Firestore -> hosted API -> bundled JSON fallback; client-side filter/sort/paginate)
  services/   auth (Firebase | demo), userData, orders, reviews, coupons, admin, assistant (intent parser + Gemini call)
  context/    ShopContext (cart/wishlist/compare/recent + cloud sync), AuthContext (user + admin flag)
  components/ Navbar, ProductCard, ProductRail, AssistantWidget, ProtectedRoute, ...
  pages/      Home, CategoryPage, ProductDetails, Cart, Checkout, Orders, Wishlist, Compare, Admin, ...
netlify/functions/chat.mjs   serverless Gemini proxy
firestore.rules              security rules
```

## Run locally

```bash
npm install
cp .env.example .env     # optional - see below
npm start
```

| Variable | Purpose |
| --- | --- |
| `REACT_APP_API_URL` | json-server compatible product API (defaults to the hosted one) |
| `REACT_APP_FIREBASE_*` | Firebase web config. Omit to use local demo auth |
| `GEMINI_API_KEY` | Free key from aistudio.google.com/apikey. Server-side only. Enables AI replies |

## Deploy (Netlify, free)

Import the repo into Netlify. Publish `firestore.rules` in the Firebase console. Build settings come from `netlify.toml`. Set `GEMINI_API_KEY` and the four
`REACT_APP_FIREBASE_*` variables (Site configuration -> Environment variables), then add the site's domain to Firebase
Authentication -> Settings -> Authorized domains. To run the AI function locally use `npx netlify dev`.

## Becoming an admin

Sign up, copy your UID from Firebase Authentication, then create a document in the `admins` collection whose ID is that UID.
Open `/admin` and use **Products -> Import starter catalogue** to seed Firestore.

## Ideas to extend

Cloud Functions for stock decrement and server-side coupon checks, streaming AI responses, vector search over product specs,
Stripe test-mode checkout, Cypress end-to-end tests, TypeScript.
