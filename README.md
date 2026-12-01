# HouseNest — Real Estate Website & Management Dashboard

HouseNest combines a JavaScript **Next.js 15 frontend** with a **CodeIgniter 4 / MySQL** API. All property listings, agents, contact details and submitted enquiries are read from or saved to MySQL. The frontend includes an admin area at `http://localhost:3000/admin/login`.

## Important framework version note

This package targets **CodeIgniter 4.6.x** (PHP 8.3 compatible) rather than 4.2. Your local WAMP installation uses PHP 8.3.28; CodeIgniter 4.2.x does **not** support PHP 8.3. The official minimum CI version for PHP 8.3 is **4.4.4**. Pinning 4.2 would create a project that could fail in your environment. If exact CodeIgniter 4.2 is mandatory, use PHP 8.1 in a separate environment and request the 4.2-specific configuration.

## Requirements

- Windows 10/11 with PHP 8.3+ (PHP 8.3 recommended for this project), WAMP/XAMPP MySQL or MariaDB and **Composer 2**.
- Enable PHP extensions: `intl`, `mbstring`, `mysqli`, `fileinfo` and `curl` (the framework needs `intl` and `mbstring`).
- Node.js 20+ and npm. MySQL 8 / compatible MariaDB.

## Everyday startup

Start MySQL in WAMP, then run `npm run dev` from the HouseNest folder. On Windows this starts the backend automatically, checks its database health, and starts Next.js only when the API is ready. Keep the terminal open. Ctrl+C stops the services started by this command; an already running backend is reused and left running. Backend startup errors are displayed in the same terminal.

`npm run dev:frontend` starts only Next.js when you deliberately manage the backend separately. A custom `CODEIGNITER_URL` must point to a running backend; the launcher checks it before starting the frontend.

## 1. Import the database

Start MySQL in WAMP. Open phpMyAdmin, select **Import**, and choose:

`backend/database/housenest.sql`

The script creates database `housenest`, 7 tables, the administrator, one agency contact, site settings, and the **eight property listings from the uploaded frontend** (with their original prices, locations, images and features). It creates no artificial enquiries. The original frontend content may have included example UK properties; verify every listing, location, agent and price before making this site public.

Alternatively, from CMD with a configured `mysql` binary:

```bat
mysql -u root -p < backend\database\housenest.sql
```

## 2. Set up CodeIgniter backend

The dashboard includes public website traffic, agents, listing mix, enquiry trends, popular pages and recent messages. Traffic tracking starts when this version is installed; historical traffic is not estimated. A random first-party browser ID is hashed in the database, alongside page paths, dates and aggregated view counts. Query strings, raw IP addresses and admin page visits are not stored. Browsers with Do Not Track enabled are excluded. Run `php spark migrate` from `backend` when upgrading; the Windows launcher also applies migrations automatically. The overview has a refresh button for up-to-date figures.

For everyday use, double-click `start-backend.cmd` in the project root (or `backend/start.cmd`). Keep that window open while using the website. Both launchers select a compatible PHP CLI, prepare missing runtime folders, check MySQL, and serve the API at exactly `http://127.0.0.1:8080`. Start WAMP MySQL first. An existing healthy API is reused; an occupied port or failed prerequisite is reported without silently moving the API to another port. Set `HOUSENEST_PHP` to the full path of a PHP executable if needed.

Open a **first CMD** inside `backend`:

```bat
copy .env.example .env
composer install
php spark serve --host 127.0.0.1 --port 8080
```

Edit `backend/.env` before starting. Change `database.default.username`, `database.default.password`, `database.default.database` to match the database you imported. Set `CI_ENVIRONMENT = development` locally when debugging, then use `production` when deploying.

Confirm the backend connects by visiting `http://127.0.0.1:8080/api/v1/health`. It should return `{"ok":true}`.

**If Composer complains:** check `php -v`, `php -m` and `composer --version`. Ensure CMD uses the PHP 8.3 executable and has `intl`, `mbstring` and `mysqli` enabled. The `vendor/` directory is deliberately not zipped, because Composer installs the exact framework dependencies.

## 3. Set up Next.js frontend

Open a **second CMD** inside the top-level HouseNest folder:

```bat
copy .env.example .env.local
npm ci
npm run dev
```

The `.env.local` file must contain:

```ini
CODEIGNITER_URL=http://127.0.0.1:8080
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

The website opens at `http://localhost:3000` and its admin login at `http://localhost:3000/admin/login`.

## 4. Administrator

Admin sessions expire after **3 hours of inactivity**. Clicking, typing, scrolling and navigating in the dashboard keep the session active; activity is shared between tabs. An idle open tab does not keep the session alive. The backend enforces the timeout, the browser cookie renews with activity, and session IDs rotate at sign-in and password changes. Temporary connection failures show a retry option instead of signing you out.

Run `npm run check:sessions` to check the timeout with simulated clocks, activity tracking, multiple tabs and connection failures. With both servers running and `HOUSENEST_ADMIN_EMAIL` / `HOUSENEST_ADMIN_PASSWORD` set, run `npm run check:session-http` to verify real cookies, concurrent requests, manual logout and simulated three-hour expiry through the frontend proxy. This check adjusts only its own newly created test sessions and signs them out afterward.

- **Email:** `housenest@gmail.com`
- **Initial password:** `AAA123`

The password is stored as a one-way `password_hash` hash in MySQL, not as plain text. **Immediately change the default password** on the Admin → Website settings page (minimum 12 characters).

The admin can:

- View live dashboard totals, published properties and enquiry counts.
- Create, edit, publish and unpublish property listings, upload photos and edit amenities.
- Maintain agents and assign them to listings.
- View contact, viewing, valuation and purchase enquiries; update each status.
- Update public contact details and change the admin password.

Rental and purchase enquiries get a reference and are inserted into MySQL before a receipt is shown. Sale listings support a proposed offer and cash/mortgage funding. Rental listings support a preferred move-in date, tenancy length and number of occupants. Both appear in **Admin → Enquiries**, including a rental filter and structured rental details. The visitor can revisit submission receipts at `/orders`; WhatsApp is an optional follow-up from the receipt.

This is an enquiry workflow: no payment, property transfer or tenancy agreement is completed online. The agent confirms availability and arranges the remaining checks and agreements. Submitting an enquiry does not unpublish or reserve the listing. Unchanged submissions retried after a lost response reuse the original reference instead of creating duplicates. Receipt history stays available if a listing is later unpublished, but remains specific to the visitor's browser.

When upgrading, run `php spark migrate` from `backend` to add the rental fields and retry protection to the existing database. The backend Windows launcher also runs migrations; it preserves existing enquiries.

## Folder structure

```
HouseNest/
  backend/
    app/Config, Controllers, Filters, Models
    database/housenest.sql
    public/index.php, uploads/
    writable/
    composer.json
  public/images/
  src/app/                 Next.js pages and server-side API proxy
  src/app/admin/           Admin login and dashboard pages
  src/components/          UI and management components
  src/lib/                 Catalog and client storage utilities
  package.json
```

## What is stored where

**MySQL:** properties, property images, features, agents, enquiries and website settings, admin login. **Browser only:** guest favourites, compare shortlist, basket, recent homes and the visitor's submitted purchase-reference history (not fake listings). These browser lists require no buyer login and can be cleared by the visitor.

## Deployment and security

- Serve **only** `backend/public` from the PHP web server; never expose the framework source, `.env` or database SQL.
- Run `npm run build && npm start` for the production frontend after configuring the public URL and backend environment.
- Protect both applications with HTTPS and use strong production DB credentials. Keep the backend `.env` private.
- Do not keep the starter password. Restrict administrator access, enable backups, and verify ownership, availability and pricing of the imported listings.
- Use the same frontend origin for admin requests. Next.js forwards admin session cookies to CodeIgniter and rejects cross-origin form submissions. Avoid configuring the PHP API to allow credentialed cross-origin access.
- The footer and brand mark preserve the supplied HouseNest artwork, recolored in white/black/website green `#168467`.

## Verify the frontend/backend connection

With both servers running, open `http://localhost:3000/api/health`. A response of `{"ok":true}` confirms the full Next.js → CodeIgniter → MySQL connection.

Run the repeatable connection checks from the project root:

```bat
npm run check:connection
```

The check verifies database health through the frontend proxy, listing data, website settings, admin access protection, enquiry validation and cross-origin rejection. To include login, session cookies, all admin dashboard endpoints and logout, set `HOUSENEST_ADMIN_EMAIL` and `HOUSENEST_ADMIN_PASSWORD` in your terminal before running it. The check does not create listings or enquiries or modify website settings.

If Windows denies access to port 3000, use `npm run dev -- --port 3100`, open `http://localhost:3100`, and run `npm run check:connection -- http://localhost:3100`.

Use space-separated Spark options: `--host 127.0.0.1 --port 8080`. With the installed framework, equals-style options are ignored, which can bind the backend to a different loopback address from the one the frontend uses.

## Rental and purchase regression checks

Run `npm run check:analytics` to verify overview totals, daily visitor counting, date windows, rental categories, chart scales and single-day/empty chart data. Database fixtures are rolled back. Traffic charts use the recorded dates within the selected 7- or 30-day window; monthly enquiry charts include all five enquiry types.

Run `npm run check:enquiries` with PHP available on PATH and WAMP MySQL running. This exercises the real controllers and database inside a transaction that is always rolled back: purchase/rental persistence, admin inbox data, duplicate retries, invalid dates and amounts, mismatched listing types, unpublished homes and malformed JSON.

For browser checks, start the website and use a dedicated Edge/Chromium profile with remote debugging on port 9224 and a blank tab, then run `npm run check:flows -- http://localhost:3000`. An optional second argument changes the browser debugging endpoint. These checks reset the test browser's HouseNest saved data, submit two temporary enquiries using `flow-check@example.invalid`, remove only those exact test references afterward, and verify rental entry, basket-to-purchase navigation, receipts, refresh, lost responses, double clicks, catalogue outages and mobile layouts. They leave receipt data in the dedicated test browser only. Set `HOUSENEST_PHP` if the PHP executable is not on PATH.
