# AD NUTRITION HUB — Full-Stack E-Commerce Storefront

India-focused sports nutrition and supplement e-commerce platform for **AD NUTRITION HUB** (Israna, Panipat, Haryana, India). Built with a mobile-first shopping experience inspired by Amazon's convenience, original black/gold/white branding, Indian Rupee (₹) pricing, WhatsApp order assistance, Firebase Firestore & Auth, Razorpay payment gateway backend, and a full Admin Dashboard.

---

## Key Features

- **Original AD NUTRITION HUB Branding**: Obsidian black (`#0E0E10`), crisp white, warm gold (`#F5B700`), and emerald savings accents.
- **Amazon-Style Mobile & Desktop Shopping**:
  - Sticky header with instant live product search (desktop & mobile suggestions dropdown)
  - 3-slide promotional banner carousel + mobile category quick-scroll icon strip
  - Dedicated homepage sections for **Trending Products**, **Best Sellers**, **Featured Deals**, **New Arrivals**, and **Recommended For You**
  - Responsive product cards (horizontal split on mobile, vertical grid on desktop) with star ratings, reviews, current ₹ price, MRP, discount %, delivery info, wishlist heart, and inline cart quantity stepper
- **12 Complete Supplement Categories**: Whey Protein, Mass Gainer, Pre Workout, Creatine, Multivitamins, Shilajit, Herbal Supplements, Fat Burner, Fish Oil & Omega 3, Health & Wellness, Muscle Recovery, and Fitness Accessories.
- **13 Complete Storefront Pages**: Home, All Products (with search, category/price/rating/stock filters & sorting), Categories, Product Details (multi-image gallery, ingredients, nutritional table, benefits, usage, verified reviews, share button), Cart (free shipping meter + promo coupons `AD10`, `ISRANA100`, `FIRST200`), Checkout (UPI deep link, Razorpay live gateway, Cards, NetBanking, COD), My Account (Google Sign-In + saved address + wishlist), My Orders (live 5-stage tracking + cancellation + WhatsApp help), About Us, Contact Us, Privacy Policy, Terms & Conditions, and Return & Refund Policy.
- **WhatsApp Integration**: Floating contact widget on every page linking directly to `+91 70159 59517` and `+91 80532 26224` plus one-tap order confirmations.
- **Admin Dashboard (`/admin`)**:
  - Sales & inventory analytics charts (Recharts) + CSV order export
  - Add/edit/delete products with **Firebase Storage image upload**, preview thumbnails, Make Primary/Remove controls, studio presets, and custom URL input
  - Search & category filter in Products; quick stock `-5 / +5` controls
  - Manage categories, customers, enquiries, and store settings (COD toggle, free delivery threshold, UPI ID, promo bar)
  - Order fulfillment updates, AWB courier tracking numbers, status filters, and one-click **Print Invoice / Packing Slip**
- **Express Backend (`server.ts`)**:
  - `/api/health` — service status & gateway readiness
  - `/api/payments/config` — safe public payment config (never exposes secrets)
  - `/api/coupons/validate` — server-side promo coupon validation
  - `/api/payments/razorpay/order` — creates live Razorpay order (paise conversion)
  - `/api/payments/razorpay/verify` — HMAC-SHA256 signature verification (`crypto.timingSafeEqual`)
  - `/api/payments/razorpay/webhook` — asynchronous Razorpay webhook verification
  - SPA fallback serving built `dist/` files for SEO-friendly URLs

---

## Project Structure

```
AdNutritionHubIsrana/
├── server.ts                    # Express backend & Razorpay API
├── Dockerfile                   # Production multi-stage container build
├── firebase-applet-config.json  # Firebase Web App & Firestore DB config
├── firestore.rules              # Strict security rules (RBAC, PII isolation, state machine)
├── security_spec.md             # Security invariants & adversarial test matrix
├── src/
│   ├── App.tsx                  # Route switch + dynamic SEO titles
│   ├── firebase.ts              # Firebase Auth, Firestore & Storage initialization
│   ├── types.ts                 # Shared TypeScript interfaces
│   ├── context/StoreContext.tsx # Cart, wishlist, coupon, auth & catalog state
│   ├── data/catalog.ts          # 12 starter categories & 14 products
│   ├── services/
│   │   ├── firestoreService.ts  # Firestore CRUD operations
│   │   └── paymentService.ts    # Razorpay Checkout loader, verify & UPI deep links
│   ├── utils/
│   │   ├── coupons.ts           # Store promo codes (AD10, ISRANA100, FIRST200)
│   │   ├── format.ts            # INR formatting, assetUrl, WhatsApp URLs, slugify
│   │   └── seo.ts               # Dynamic document title & meta description updates
│   ├── components/              # Header, Footer, MobileBottomNav, ProductCard, WhatsAppWidget, SafeImage, StarRating
│   └── pages/                   # Home, Products, Categories, ProductDetail, Cart, Checkout, Account, Orders, Admin, InfoPages
└── .github/workflows/static.yml # Automated Vite build & GitHub Pages deployment
```

---

## Local Development Setup

### Prerequisites
- Node.js 22+
- npm 10+

### 1. Install dependencies & configure `.env`
```bash
npm install
cp .env.example .env
```

### 2. Run frontend and backend together (two terminals)
```bash
# Terminal 1 — Express API server (http://localhost:3001)
npm run server

# Terminal 2 — Vite React dev server (http://localhost:3000, proxies /api -> 3001)
npm run dev
```

### 3. Production build & run locally
```bash
npm run lint
npm run build
npm run build:server
npm start
# Serves full storefront + API at http://localhost:3001
```

---

## Database Setup (Firebase Firestore & Storage)

This app uses the Firebase project configured in `firebase-applet-config.json`:
- **Collections**: `products`, `categories`, `reviews`, `users`, `orders`, `enquiries`, `storeMeta`, `admins`
- **Security Rules**: Deploy `firestore.rules` to your Firestore database (verified email, admin allowlist, per-user PII isolation, order cancellation state machine, and server timestamp integrity).
- **One-Click Seed**: Sign into `/admin` with your administrator Google account and click **Publish Starter Catalog** to populate all 12 categories and 14 starter products into Firestore.
- **Image Uploads (Firebase Storage)**: Ensure Firebase Storage is enabled in your Firebase Console with rules allowing public read on `/products/{allPaths=**}` and write restricted to verified admins. If Storage rules are not yet enabled, the Admin modal still lets you paste direct image URLs or pick studio presets.

---

## Admin Login Instructions

1. Open `/admin` in your browser (or click **Admin** in the header/footer).
2. Click **Sign In with Admin Google Account**.
3. Sign in with the verified administrator email configured in `src/firebase.ts` and `firestore.rules`:
   - `malikakshay075@gmail.com`
4. To grant admin access to additional staff accounts, add a document under Firestore collection `/admins/{userUid}` containing:
   ```json
   {
     "uid": "<firebase-auth-uid>",
     "email": "staff@example.com",
     "grantedAt": "<server timestamp>"
   }
   ```
5. Inside **Settings & Gateway**, verify your Store UPI ID, Cash on Delivery toggle, free delivery threshold, and promo announcement bar.

---

## Payment Integration Guide (Razorpay India — UPI, Cards, Net Banking)

The checkout automatically adapts depending on whether live backend keys are present:

- **Without Razorpay keys (Default Safe Mode)**:
  - Customers can pay via **Cash on Delivery (COD)** or direct **UPI deep link** (`upi://pay?pa=...&am=...&cu=INR`) opening PhonePe, GPay, Paytm, or BHIM.
  - Non-COD orders are saved with `paymentStatus: "Pending"` (never marked `Paid` without verification) until your team confirms receipt and updates the status in `/admin`.
- **With Razorpay Live Keys (Automatic Verified Mode)**:
  1. Create a merchant account at [Razorpay India](https://razorpay.com) and complete KYC.
  2. Go to **Settings → API Keys** and generate your **Key ID** and **Key Secret**.
  3. Set environment variables on your backend host (**never** commit secrets to Git):
     ```env
     RAZORPAY_KEY_ID="rzp_live_xxxxxxxxxxxx"
     RAZORPAY_KEY_SECRET="your_secret_here"
     RAZORPAY_WEBHOOK_SECRET="your_webhook_secret_here"
     ```
  4. Optional: Configure a Razorpay Webhook pointing to `https://your-domain.com/api/payments/razorpay/webhook` for `payment.captured` and `order.paid` events.
  5. Restart the Express server. Checkout will immediately show **Razorpay Live Gateway**, launch the official modal for UPI/Cards/NetBanking, verify HMAC-SHA256 signatures server-side, and mark verified orders `Paid`.

---

## Deployment Guide

### Option A: Full-Stack Deployment on Google Cloud Run (Recommended for Live Razorpay Sales)
```bash
gcloud run deploy ad-nutrition-hub \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars "RAZORPAY_KEY_ID=rzp_live_xxx,RAZORPAY_KEY_SECRET=xxx"
```
(Add your Cloud Run domain to **Firebase Console → Authentication → Settings → Authorized Domains** so Google Sign-In works seamlessly.)

### Option B: Docker / VPS
```bash
docker build -t ad-nutrition-hub .
docker run -p 8080:8080 \
  -e RAZORPAY_KEY_ID="rzp_live_xxx" \
  -e RAZORPAY_KEY_SECRET="xxx" \
  ad-nutrition-hub
```

### Option C: Static Storefront on GitHub Pages
The included `.github/workflows/static.yml` automatically builds the Vite bundle on every push to `main`, copies `index.html` to `404.html` for SPA routing, sets `VITE_BASE_PATH`, and deploys `./dist`. Note that static hosting alone does not run `server.ts`, so prepaid orders use direct UPI deep-link + manual pending verification mode. For live server-verified Razorpay checkout, deploy Option A or B.

---

## Active Store Coupons

| Code | Discount | Minimum Cart |
| --- | --- | --- |
| `AD10` | 10% off (max ₹500) | ₹999 |
| `ISRANA100` | Flat ₹100 off | ₹999 |
| `FIRST200` | Flat ₹200 off | ₹1,999 |

---

## Support & Store Details

- **Brand**: AD NUTRITION HUB
- **Address**: Main Market Road, Israna, Panipat, Haryana 132107, India
- **WhatsApp**: `+91 70159 59517` · `+91 80532 26224`
- **Hours**: Mon – Sun, 9:00 AM – 9:00 PM IST
