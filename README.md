# MV-Store 🛒

**MV-Store** is a modern e-commerce web application built with **Laravel 12**, **Inertia.js v3**, **React 19**, and **Tailwind CSS**.

---

## 🌟 Key Features

- **Unified Auth Interface**: Sign In and Sign Up are unified on the **same page** (`/login`, `/register`). Seamlessly toggle between logging in and creating an account with instant client-side state switching and URL synchronization.
- **Multi-Provider Social Login**: Sign in and sign up with **Google**, **Facebook**, and **X (Twitter)** powered by Laravel Socialite.
- **Auto-Account Linking**: Signing in with a social account that matches an existing registered email securely links the account.
- **Developer-Friendly Mode**: In local development, if API credentials aren't configured in `.env` yet, friendly notices and instant 1-click test demo accounts are provided for rapid testing.
- **Modern Stack**:
  - Laravel 12 & Laravel Fortify
  - Inertia.js 3 with React 19 & TypeScript
  - Tailwind CSS v4 & Lucide Icons
  - Passkey & Two-Factor Authentication support

---

## 🚀 Getting Started

### 1. Install & Setup

Dependencies and database are already installed and migrated. To start development:

```bash
# Terminal 1: Run Laravel Backend
php artisan serve

# Terminal 2: Run Vite Frontend Dev Server
npm run dev
```

Visit [http://localhost:8000](http://localhost:8000) to view the storefront, or go straight to [http://localhost:8000/login](http://localhost:8000/login) for the unified authentication page.

---

## 🔑 Social OAuth Configuration

Add your OAuth client credentials to your `.env` file:

```env
# Google OAuth (https://console.cloud.google.com/apis/credentials)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI="${APP_URL}/auth/google/callback"

# Facebook OAuth (https://developers.facebook.com/apps)
FACEBOOK_CLIENT_ID=your-facebook-app-id
FACEBOOK_CLIENT_SECRET=your-facebook-app-secret
FACEBOOK_REDIRECT_URI="${APP_URL}/auth/facebook/callback"

# X / Twitter OAuth 2.0 (https://developer.x.com/en/portal/dashboard)
X_CLIENT_ID=your-x-client-id
X_CLIENT_SECRET=your-x-client-secret
X_REDIRECT_URI="${APP_URL}/auth/x/callback"
```

### Callback URLs to whitelist in provider developer consoles:
- **Google**: `http://localhost:8000/auth/google/callback`
- **Facebook**: `http://localhost:8000/auth/facebook/callback`
- **X (Twitter)**: `http://localhost:8000/auth/x/callback`

---

## 🧪 Testing

Run PHPUnit / Pest tests:

```bash
php artisan test
```

Run TypeScript type checking:

```bash
npm run types:check
```

Build production assets:

```bash
npm run build
```
