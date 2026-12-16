# MV-Store — Bilingual Multi-Vendor E-Commerce Marketplace

[![PHP](https://img.shields.io/badge/PHP-8.3+-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net)
[![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Inertia.js](https://img.shields.io/badge/Inertia.js-v3-9553E9?style=for-the-badge&logo=inertia&logoColor=white)](https://inertiajs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://stripe.com)
[![PHPUnit](https://img.shields.io/badge/PHPUnit-12-3C9CD7?style=for-the-badge&logo=php&logoColor=white)](https://phpunit.de)

**MV-Store** is an enterprise-grade, bilingual (**English / Arabic RTL**) multi-vendor marketplace built with **PHP 8.3+, Laravel 13, Inertia.js v3, React 19, TypeScript 5.7, and Tailwind CSS v4**.

> **Built with AI / Vibe Coding:** This project was designed, architected, implemented, audited, and test-verified using AI-assisted ("vibe coding") software engineering workflows — combining rapid iteration with full-stack static analysis (`tsc`, Larastan, Laravel Pint) and an automated **334-test** PHPUnit suite.

---

## Architecture & Engineering Highlights

- **Four Role-Isolated Operational Portals**:
  1. **Admin Control Center** (`app/Http/Controllers/Admin/*` — 18 controllers)
  2. **Vendor Merchant Portal** (`app/Http/Controllers/Vendor/*` — 11 controllers)
  3. **Customer Service (CS) Desk** (`app/Http/Controllers/CustomerService/*` — 6 controllers)
  4. **Public Storefront & Customer Account Ecosystem** (`app/Http/Controllers/Storefront/*` & `Customer/*` — 21 controllers)
- **Full Bilingual (EN / AR) & Native RTL Support**:
  - Translatable JSON attributes across products, categories, brands, stores, promotional banners, coupons, and flash deals.
  - RTL-aware UI components, mirrored directional controls, bidirectional inputs (`dir="ltr"` for phone numbers/emails/tracking IDs), and centralized enum/status localization (`resources/js/lib/labels.ts`).
  - Dynamic client-side multi-currency formatting with consistent USD base settlement.
- **Event-Driven Order, Product & Return Workflows**:
  - Domain events (`OrderCreated`, `OrderStatusUpdated`, `ProductStatusUpdated`, `ReturnRequestCreated`, `ReturnRequestStatusUpdated`) dispatch notification listeners and customer/vendor mailers alongside database alerts (`AdminAlertNotification`, `CSAlertNotification`, `VendorAlertNotification`, `VendorOrderCreatedNotification`, `VendorReturnRequestNotification`).
  - Automated abandoned cart recovery command (`SendAbandonedCartReminders`).
- **Automated Cascading Media Cleanup Engine**:
  - `ImageCleanupService` + `CleansUpOldImages` trait automatically delete superseded images on update and clean up local storage files on delete.
  - Eloquent deletion cascades ensure deleting parent entities (`Store`, `Product`, `User`, `Order`, `SupportChat`) deletes child media (`ProductImage` gallery photos, `variants.colors.*.image`, store logos/banners, avatars, `ReturnRequest` `proof_images`, `OrderDispute` `evidence_images`, and `SupportMessage` `attachments`) before database foreign-key cascades run.
- **Payments, Wallets & Marketplace Monetization**:
  - `StripePaymentService` & `StripeWebhookController` handle order checkout sessions and instant digital wallet top-ups with idempotent webhook verification.
  - Multi-layer commission overrides (`Platform -> Category -> Store -> VendorTier::effectiveCommissionRate()`), vendor subscription plans, withdrawal payout workflows, and CPC sponsored product ads (`AdCampaign` + `AdTrackingController`).
- **Courier Logistics & Realtime Chat**:
  - `CourierManager` & `ShippingWebhookController` integrate shipping label/AWB generation, carrier milestone simulation, and webhook updates (Aramex, DHL, FedEx, SMSA).
  - `ChatRealtimeController` + `useRealtimeChat` hook provide interactive multi-participant messaging (customer <-> CS / customer <-> vendor) with image/file attachments, lightbox previews, and internal CS notes.
- **Modern Security & Developer Experience**:
  - Laravel Fortify authentication, Two-Factor Authentication (2FA) with recovery codes, WebAuthn **Passkeys** (`@laravel/passkeys`), Social OAuth 2.0 via Laravel Socialite (Google, Facebook, X), and immutable `AuditLog` tracking.
  - Typed backend route bindings via `@laravel/vite-plugin-wayfinder`, React Compiler (`babel-plugin-react-compiler`), Vite+ (`vp`), Larastan/PHPStan, Laravel Pint, and PHPUnit 12.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | PHP 8.3+, Laravel 13, Eloquent ORM, Laravel Fortify, Laravel Socialite, Laravel Wayfinder, Laravel Chisel |
| **Frontend** | React 19, Inertia.js v3, TypeScript 5.7, Vite+ (`vp`), React Compiler |
| **UI & Styling** | Tailwind CSS v4, Radix UI Primitives, Lucide Icons, Sonner Toasts, CVA, `tw-animate-css` |
| **Payments & Security** | Stripe PHP SDK (`stripe/stripe-php` v23), Stripe Webhooks, WebAuthn Passkeys (`@laravel/passkeys`), TOTP 2FA |
| **Database** | SQLite (default dev/test) / MySQL 8+ / MariaDB / PostgreSQL compatible |
| **Testing & QA** | PHPUnit 12 (`334` tests / `2251` assertions), PHPStan / Larastan v3, Laravel Pint, TypeScript `tsc --noEmit` |

---

## Complete Features Breakdown

### 1. Admin Control Center
- **Executive Operations Dashboard**: Platform-wide GMV, sales volume, store/product moderation queues, and recent order tracking.
- **Catalog & Moderation**:
  - Hierarchical categories with bilingual metadata and category-level commission overrides.
  - Brands catalog and inspection views.
  - Product approval/decline workflow (with email rejection notices), featured product toggling, and soft-delete catalog access.
- **Vendor Governance & Monetization**:
  - Vendor onboarding and store approval, suspension, blocking, and restoration (including cascading restore of soft-deleted products).
  - Vendor membership tiers (monthly/yearly billing, product limits, verified badges, priority placement, custom commissions) with subscriber & invoice analytics.
  - Sponsored PPC ad campaigns oversight and toggle/delete controls.
- **Finance, Disputes & Loyalty**:
  - Vendor payout processing (`pending` -> `processing` -> `completed` / `rejected` with automatic balance refund on rejection).
  - Goodwill wallet credit request review modal with full embedded CS chat transcript inspection.
  - Escalated order dispute mediation (`Refund Wallet`, `Reject Claim`, `Close Case`) and return request auditing.
- **Promotions, Logistics & Governance**:
  - Promotional banner CMS (`hero`, `promo_strip`, `sidebar`), flash deals manager with per-product quantity quotas and live countdowns, platform/storewide coupon builder, global courier shipments monitor, review moderation, and searchable immutable audit logs.

### 2. Vendor Merchant Portal
- **Analytics & Dashboard**: Revenue charts, fulfillment status breakdowns, top-selling products, and inventory health KPIs.
- **Multi-Storefront Management**: Create and customize stores (logo, banner, shipping rates, free-shipping threshold) or archive stores cleanly.
- **Advanced Product Studio**:
  - Bilingual details, pricing, stock alerts, multi-image gallery manager (`ProductVariantsManager`), color-to-image binding, hardware/storage configurations, and size modifiers.
  - Bulk CSV catalog export and template-driven CSV import.
- **Order Fulfillment & Shipping**:
  - Multi-vendor order splitting (`OrderItem` fulfillment), item-level and bulk fulfillment actions, printable bilingual packing slips, courier waybill creation, and simulated carrier progression.
- **Returns, Inbox, Reviews, Payouts & Ads**:
  - Return claim review with customer proof photos, inbound receipt confirmation, and refund triggering.
  - Direct buyer messaging inbox, buyer dispute responses, merchant review replies, subscription tier upgrades, payout withdrawals, and self-serve sponsored ad campaigns.

### 3. Customer Service (CS) Desk
- **Ticket Queue & Availability**: Online/Away presence toggle, auto-assign and manual ticket claiming, category/priority queues (`low`, `medium`, `high`, `urgent`), and unassigned/all/mine views.
- **Live Support Chat & Customer 360**: Embedded Customer 360 panel displaying lifetime spend, order history, returns, disputes, wallet balance, and loyalty tier; internal agent notes; canned response templates; file attachments; and post-chat CSAT scores.
- **Customer Interventions**: Submit goodwill credit requests for admin approval, edit shipping addresses on unfulfilled orders, initiate returns on behalf of customers, mediate open disputes, and track FRT/CSAT analytics.

### 4. Customer Storefront & Account Portal
- **Discovery & Merchandising**: Unified storefront layout, autocomplete live search, faceted category/brand/price/rating filtering, flash deals showcase, merchant store directories, and responsive mobile bottom navigation.
- **Interactive Product Pages**: Image gallery with color-variant switching, configuration/size price calculators, wishlist toggle, restock alerts, product Q&A, verified-buyer reviews, and "Frequently Bought Together" bundles with direct vendor messaging.
- **Cart, Checkout & Digital Wallet**:
  - Persistent slide-out cart drawer, coupon validation, multi-payment checkout (Stripe Checkout, Store Wallet, Cash on Delivery).
  - Wallet ledger with Stripe top-ups, gift card redemption, loyalty points accrual & conversion into wallet credit.
  - Order tracking portal, printable bilingual invoices, saved addresses, saved payment methods, returns with tracking & printable return slips, dispute filing/escalation, and Help Center support chat.

---

## Project Structure

```text
app/
├── Console/Commands/       # Scheduled tasks (e.g., SendAbandonedCartReminders)
├── Events/ & Listeners/    # Order, Product, and Return lifecycle events
├── Http/Controllers/
│   ├── Admin/              # 18 Admin governance controllers
│   ├── Api/                # Carrier shipping webhooks
│   ├── Auth/               # Social OAuth callbacks
│   ├── Customer/           # Orders, returns, disputes, wallet, loyalty, addresses, cards
│   ├── CustomerService/    # CS dashboard, chats, orders, returns, disputes, analytics
│   ├── Payment/            # Stripe webhook handler
│   ├── Settings/           # Profile, security, 2FA, passkeys
│   ├── Storefront/         # Catalog, search, checkout, invoices, tracking, Q&A, reviews
│   └── Vendor/             # Storefronts, products, orders, payouts, ads, tiers, returns
├── Models/                 # Eloquent models with casts, scopes & cascading cleanup
├── Notifications/          # Multi-role real-time database notifications
├── Services/               # StripePaymentService, CourierManager, ImageCleanupService, AdminNotificationService
└── Traits/                 # CleansUpOldImages
resources/js/
├── components/             # Shared UI, Radix dialogs, PaginationBar, ProductVariantsManager, ImageUploadField
├── hooks/                  # useLocale, useCurrency, useWishlist, useRealtimeChat, useFlashToast, useTableSort
├── layouts/                # StorefrontLayout, PanelLayout, AuthLayout
├── lib/                    # Bilingual enum formatters (labels.ts) & utilities
└── pages/                  # Inertia pages across admin/, vendor/, cs/, customer/, storefront/, products/, stores/, auth/, settings/
routes/
├── web.php                 # Storefront, Auth, Customer, Vendor, CS & Admin routes
├── settings.php            # Profile, Password, 2FA & Passkey routes
└── console.php             # Scheduled commands
```

---

## Getting Started

### Prerequisites
- **PHP** >= 8.3
- **Composer** >= 2.x
- **Node.js** >= 20.x & **npm**
- **SQLite** (enabled by default) or **MySQL >= 8.0 / MariaDB / PostgreSQL**

### Quick Setup

```bash
git clone https://github.com/your-username/mv-store.git
cd mv-store

# Install PHP & JS dependencies, copy .env, generate key, run migrations, and build assets
composer run setup

# Optional: Seed demo marketplace catalog, stores, and multi-role accounts
php artisan db:seed

# Link public storage for uploaded media
php artisan storage:link
```

### Running Locally

Using Laravel's unified dev script:
```bash
composer run dev
```

Or in separate terminals:
```bash
php artisan serve
npm run dev
```

Then visit **[http://localhost:8000](http://localhost:8000)**.

### Environment Configuration (Optional Integrations)

```env
# Stripe Checkout & Wallet Top-Ups
STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Social OAuth (Google, Facebook, X)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI="${APP_URL}/auth/google/callback"

FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=
FACEBOOK_REDIRECT_URI="${APP_URL}/auth/facebook/callback"

X_CLIENT_ID=
X_CLIENT_SECRET=
X_REDIRECT_URI="${APP_URL}/auth/x/callback"
```

---

## Testing & Code Quality

```bash
# Run full PHPUnit test suite
php artisan test

# TypeScript type checking
npm run types:check

# Frontend production build (Wayfinder + Vite+)
npm run build

# PHP static analysis (Larastan / PHPStan)
composer run types:check

# Code style check (Laravel Pint)
composer run lint:check

# Full CI verification pipeline
composer run ci:check
```

---

## License

This project is open-sourced software licensed under the [MIT license](LICENSE).
