# HouseNest backend — Windows WAMP installation

This repaired backend is built for CodeIgniter 4.7.6 or newer compatible 4.x and PHP 8.3. It keeps the Next.js frontend unchanged. Use the existing HouseNest database with the original seeded listings.

## Replace your existing backend

1. Back up `C:\wamp64\www\personal project\HouseNest\backend\.env` if it exists.
2. Close the old server terminal.
3. Replace the `backend` folder with the `backend` folder from this archive. Do not copy the old `app/Config` files or the old `spark` file back over the new ones.
4. Copy your existing database credentials into `backend\.env`. If you never created one, use the included `.env.example`.
5. Ensure WAMP **MySQL** is running. Import `backend\database\housenest.sql` through phpMyAdmin if you have not imported it already.

## CMD commands

```bat
cd /d "C:\wamp64\www\personal project\HouseNest\backend"
copy .env.example .env
composer update --with-all-dependencies
php scripts\prepare.php
php doctor.php --db
php spark serve --host 127.0.0.1 --port 8080
```

**Do not run `copy .env.example .env` if you already have an edited `.env` file**; keep your local database credentials.

The `composer update` step downloads a secure version of CodeIgniter 4.7.x and generates a lockfile. The prepare script copies any missing official framework configuration into the project from the installed package without overwriting HouseNest's settings.

Once started, visit `http://127.0.0.1:8080/api/v1/health` and confirm you see `{"ok":true}`. Check `http://127.0.0.1:8080/api/v1/properties` to confirm the imported property listings appear.

Launch Next.js separately from the **HouseNest root**, not from the backend directory:

```bat
cd /d "C:\wamp64\www\personal project\HouseNest"
copy .env.example .env.local
npm ci
npm run dev
```

In `.env.local`, set `CODEIGNITER_URL=http://127.0.0.1:8080`. Open `http://localhost:3000/admin/login`.

Initial admin account: `housenest@gmail.com` / `AAA123`. Change the password immediately after login.

If `php spark serve` exits, run `php doctor.php --db` and `php --ini`. CMD may be using a different php.ini from WAMP's Apache. Enable the `intl`, `mbstring`, `mysqli`, and `fileinfo` extensions for the PHP executable CMD uses, and verify the MySQL database credentials and port.

If MySQL uses port 3307, update `database.default.port = 3307` in `backend\.env`.

Do **not** disable Composer's security advisory checks or run the public-facing project with `CI_ENVIRONMENT = development` after deployment.
