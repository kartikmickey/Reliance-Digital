# VoltKart - interview notes

Personal prep notes. Read this, then open the code and follow each flow once. Don't recite it.

## 1. The 60-second pitch

"VoltKart is a full-stack electronics store I built to practise owning a product end to end. The frontend is React with
Chakra UI. The backend is serverless: Firebase Auth and Firestore for accounts and data, and a Netlify Function that
powers an AI shopping assistant using Gemini. Users have accounts, and their cart, wishlist, addresses and orders sync
to the cloud. There's an admin dashboard for products, orders and coupons, protected by Firestore security rules. It
runs entirely on free tiers, has tests and CI, and I documented the trade-offs I made."

If asked about AI tooling: "I used AI assistance to build it faster. I can walk through and defend every part, and the
design decisions and trade-offs are the part I focused on."

## 2. Resume bullets (pick 3-4)

- Built and deployed **VoltKart**, a full-stack e-commerce app (React, Chakra UI, Firebase Auth, Firestore, Netlify
  Functions) with live demo at `<your-netlify-url>`.
- Designed a **retrieval-grounded AI shopping assistant**: a client-side intent parser (category, budget, brand, use
  case) retrieves matching products, and a serverless function sends only those candidates to Gemini, preventing invented
  products or prices; keeps the API key server-side and degrades to a rule-based answer if the model is unavailable.
- Implemented **per-user cloud sync** of cart, wishlist, saved addresses and orders in Firestore, with guest-cart merge
  on login, debounced writes, and full local data wipe on logout.
- Secured data with **Firestore security rules** (owner-only user data, admin-only catalogue writes, order creation by
  owner and status updates by admins only) and built a role-protected **admin dashboard** (product CRUD, order status,
  coupons, revenue and stock stats).
- Refactored a ~7,000-line copy-pasted codebase into reusable components (4 category pages to 1; 12 home sections to 1
  rail), lazy-loaded routes, responsive layouts, dark mode.
- Added Jest / React Testing Library tests (cart maths, coupon rules, route guards, NLP parser) and a GitHub Actions
  pipeline that runs tests and a production build on every push.

## 3. How the AI assistant works (end to end)

**Goal:** answer "best laptop under 50000 for students" with real products, never invented ones.

```
User types question
   |
   v
[Browser] parseIntent()      rule-based NLU: category, max/min price, brand, use case, "cheapest"/"best"
   |
   v
[Browser] retrieve()         filter the cached catalogue by intent, score and keep the top 5 candidates
   |
   v
[Browser] POST /api/chat     sends { last 8 messages, candidates }
   |
   v
[Netlify Function] chat.mjs  validates input, builds a system prompt + candidate JSON, calls Gemini with the server-side key
   |
   v
[Gemini]                     writes a short recommendation using ONLY the candidates
   |
   v
[Browser]                    shows the reply + clickable product cards; badge "Powered by Gemini"
```

If the function or Gemini fails, `askAssistant()` catches the error and builds a rule-based answer from the same
candidates (badge "Smart search (offline mode)"). The feature never hard-fails.

**Key design decisions**

1. **Retrieve first, then generate** (this is RAG in spirit). The model can only talk about products I pass in, so it
   can't hallucinate items or prices. The system prompt says "recommend ONLY from CANDIDATE PRODUCTS".
2. **Serverless proxy.** The Gemini key is an env var on the server and never reaches the browser. The function also
   limits what goes upstream: last 8 messages, 1,000 chars each, candidates capped at 8 KB.
3. **Graceful degradation.** Two layers: model list fallback in the function (Google retires free models, so it tries
   several), and a local answer in the browser if the whole endpoint fails.
4. **Multi-turn context.** "What about Dell?" inherits category and budget from the previous question.
5. **Low temperature (0.4) and a ~90-word limit** for consistent, short answers.

**Honest limitations (say these before they ask)**

- Retrieval is **keyword and rule based**, not semantic. "Something good for video editing" has no category word, so it
  searches everything. A better version would use embeddings and a vector search.
- The server **trusts the candidates the browser sends**. A user could tamper with their own request. It's harmless
  here, but production should retrieve on the server from Firestore.
- There's **no rate limiting** on `/api/chat`, so someone could burn the free quota. I'd add per-IP limits or require login.
- Retrieval doesn't yet **exclude out-of-stock products**.
- There's no automated evaluation of answer quality; I tested by hand.

## 4. Architecture in one picture

```
Browser (React)  --Firebase SDK-->  Firebase Auth      (who is the user)
      |           --Firebase SDK-->  Firestore          (users, products, orders, coupons, admins) + security rules
      |           --/api/chat---->  Netlify Function --> Gemini API (key stays server-side)
      v
  Netlify static hosting (built from GitHub; CI on every push)
```

- **Data model:** `users/{uid}` (cart, wishlist, addresses), `products/{id}` (+ `reviews/{uid}` subcollection),
  `orders/{id}`, `coupons/{CODE}`, `admins/{uid}`.
- **Why Firestore:** free without a card, data is always "my data" or "the catalogue", rules are simple to reason about.
- **Cart sync:** on login load `users/{uid}` and merge the guest cart; edits are debounced (500 ms) writes; logout clears
  state and localStorage. The cloud copy wins on session restore so devices stay consistent.
- **Admin:** a document at `admins/{uid}` (created by hand in the console). Rules check it with `exists()`. Custom claims
  would be better but need Cloud Functions (paid plan).

## 5. Likely questions

**Why Firestore, not SQL?** Free, no server needed, data fits documents, and security rules give per-user access control.
SQL would need a backend and hosted DB; I'd choose it for reporting-heavy or relational data.

**How do you stop a normal user from using admin features?** Firestore rules check the `admins` collection on the
server, so even a hand-crafted request fails. The UI hiding is only convenience.

**What's wrong with this project / what would you change?** Stock isn't decremented and coupons aren't validated on a
server (needs Cloud Functions). Payments are simulated. Retrieval isn't semantic. Product images were hotlinked from the
original site. Next: Cloud Functions, TypeScript, Playwright end-to-end tests, Vite instead of Create React App.

**Why not call Gemini directly from React?** The key would be public. The function lets me hide it and constrain input.

**What if Gemini is down or the free quota ends?** The function tries a list of models, and the browser falls back to a
rule-based answer built from the same candidates.

**How did you prevent hallucination?** Constrained generation: only retrieved candidates in context plus an explicit
instruction. I'd add output validation (check named products exist) in production.

**How is the app performant?** Lazy-loaded routes, catalogue fetched once and filtered client-side, skeleton loaders,
lazy images, debounced writes.

**How do you test it?** 15 Jest / RTL tests for cart maths, coupon logic, route guards and the intent parser; CI runs
them with a production build. Gap: no end-to-end tests yet.

**A bug you fixed?** (1) A React effect returned the result of `scrollTo`, so React treated it as a cleanup function and
crashed with "destroy is not a function". (2) A catch-all redirect served `index.html` for JS files, giving
"Unexpected token '<'". (3) Gemini model names retired mid-project, which led me to the model fallback list.

**Security?** Rules per collection with field and size checks, secrets only in server env vars, `.env` git-ignored,
Firebase web keys are public by design and protected by rules, secrets scanner configured for public vars only.

## 6. Demo script (3 minutes)

1. Home page and mobile view (resize the window). Toggle dark mode.
2. Open **Ask AI**: "best laptop under 50000 for students". Point out the "Powered by Gemini" badge, then the product cards.
3. Add two items as a guest, sign up, and show the cart survived (merge). Show the data in Firestore.
4. Check out with a saved address and a coupon. Show the order in **My orders**.
5. Open **/admin**: change the order status, edit a product's price and stock, show the dashboard.
6. Log out and show the cart is cleared. Log back in and show it returns.
7. Close with the GitHub Actions green check and the README trade-offs table.

## 7. Before an interview, read these files in order

1. `src/context/ShopContext.jsx` (cart sync, merge and wipe)
2. `firestore.rules`
3. `src/services/assistant.js` and `netlify/functions/chat.mjs`
4. `src/api/products.js` (data sources and fallback)
5. `src/pages/Admin.jsx`
6. `.github/workflows/ci.yml` and the tests
