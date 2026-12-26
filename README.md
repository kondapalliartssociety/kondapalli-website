# Kondapalli Bommalu

Single-store e-commerce foundation for traditional Kondapalli Bommalu.

## Project structure

```text
src/
  app/                  App Router pages and API routes
    api/health/db/      MongoDB connectivity check
  components/
    admin/              Admin interface components
    storefront/         Storefront components
    ui/                 Shared reusable components
  lib/                  Shared server-side infrastructure
  models/               Mongoose models
  types/                Shared TypeScript types
  utils/                General utilities
  validations/          Input validation
```

## Setup

Install dependencies and create a local environment file:

```powershell
npm install
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Set `MONGODB_URI` and `MONGODB_DB_NAME` in `.env.local`. Keep the development database name set to `development`; configure the production URI and database name separately in production deployment settings. For Atlas, use the URI from your cluster's **Connect** instructions. Keep credentials private and URL-encode special characters in usernames or passwords.

Start the development server:

```bash
npm run dev
```

Open <http://localhost:3000>. To verify database connectivity, request <http://localhost:3000/api/health/db> or run:

```powershell
Invoke-RestMethod http://localhost:3000/api/health/db
```

The endpoint returns a successful status only after connecting to MongoDB and completing a ping. If it fails, check `MONGODB_URI` and your Atlas network access settings.

## Admin product and category management

After signing in, manage products at `/admin/dashboard/products` and categories at `/admin/dashboard/categories`. Categories have a generated, unique slug, a case-insensitively unique name, description, optional HTTPS image URL, and active status. Categories with associated products cannot be deleted. Products have a generated unique slug, descriptions, price and optional original price, category, stock, featured and active status, and up to eight images. Drafts may be saved without images; publishing requires at least one image and an active category.

The admin API is protected independently of the dashboard pages:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/admin/categories` | List categories (`?all=true` includes inactive) and create a category |
| `GET`, `PATCH`, `DELETE` | `/api/admin/categories/[id]` | Read, edit/status-update, and delete an unreferenced category |
| `GET`, `POST` | `/api/admin/products` | Search/filter/paginate products and create a product |
| `GET`, `PATCH`, `DELETE` | `/api/admin/products/[id]` | Read/update a product; `DELETE` safely deactivates it to preserve possible order history |
| `GET` | `/api/admin/orders` | Search, filter by status/date, and paginate orders |
| `GET`, `PATCH` | `/api/admin/orders/[id]` | Read an order and update its status through allowed transitions |
| `POST`, `DELETE` | `/api/admin/uploads` | Upload a product image or remove its Cloudinary asset |

Product listing accepts `search`, `category`, `status` (`all`, `active`, or `inactive`), `page`, and `limit` query parameters. Category and product create/update requests use JSON. Product image upload/removal uses multipart form data/JSON respectively.

### Cloudinary setup

Product images are stored in Cloudinary; no production filesystem uploads are used. Configure these server-side environment variables in `.env.local` for development and in the deployment environment for production:

```text
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Keep the API secret private and do not prefix these variables with `NEXT_PUBLIC_`. If any value is missing, image-upload/removal requests return a setup error; drafts without images and other catalog operations remain available. Uploads accept JPEG, PNG, WebP, and AVIF images up to 5 MB each, with a maximum of eight images per product.

### Testing catalog operations

1. Start MongoDB using the configured development URI/database, start `npm run dev`, then sign in at `/admin/login`.
2. At `/admin/dashboard/categories`, create a category; edit its name and verify its slug follows the name; deactivate and reactivate it.
3. Create a product draft at `/admin/dashboard/products/new` without images, then edit it. Verify invalid/negative prices and stock are rejected.
4. Configure Cloudinary, select several supported images, verify previews, remove a selected image, and save the draft. Publish it with images and an active category; verify featured status and product details.
5. Use the product search, category/status filters, and page controls. Edit an image set and save to remove replaced Cloudinary assets.
6. Try to delete a category while a product references it and verify the displayed error; remove or reassign its products before deleting.
7. Use the product delete action to deactivate a product without removing its history. Sign out and verify catalog API requests return `401`.

## Customer storefront

The customer-facing storefront is available at `/`, `/products`,
`/products/[slug]`, `/categories`, and `/categories/[slug]`. It reads published
products and active categories directly from the existing Mongoose models on
the server; the admin-only APIs remain protected. Product listings support
name search, category filtering, price/newest sorting, and pagination.

Catalog reads use Next.js Cache Components with a five-minute revalidation
window. Successful admin product or category changes expire the shared
storefront catalog tag immediately, so the next storefront request reflects
the updated catalog. Product images use the Cloudinary URLs already stored on
each product.

### Customer accounts and shopping bags

Customer pages include `/login`, `/register`, `/account`,
`/account/profile`, `/complete-profile`, and `/cart`. Customer sessions use a
separate signed, HTTP-only cookie and a MongoDB customer record; admin
authentication remains independent. Passwords are hashed with bcrypt. Google
sign-in uses server-side authorization-code exchange, PKCE, state/nonce
verification, and verified Google ID tokens. A Google account is linked to an
existing customer only when Google confirms the matching email. New Google
customers complete their name/phone profile once; completion is stored in
MongoDB and follows the customer across devices.

Set `CUSTOMER_SESSION_SECRET` to a random value with at least 32 bytes. Google
sign-in is optional until configured; set `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`. Add the exact redirect URI
to the OAuth client's authorized redirect URIs:

```text
http://localhost:3000/api/customer/google/callback
```

Use the corresponding HTTPS callback URL in production. Generate the customer
session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Guests keep only product IDs and quantities in browser local storage. Signed-in
customers keep their cart in MongoDB. On sign-in, guest items are merged
idempotently; the server rechecks active products, active categories, stock,
and current prices. Cart totals are calculated on the server.

Authenticated customers with a complete profile can check out at `/checkout`.
Shipping addresses can be saved, edited, selected, and deleted from checkout.
Order totals and product snapshots are generated from MongoDB data, and stock
is checked and reserved when the order is placed. Orders begin with `Pending`
order and payment statuses; the payment method is `unselected`. Delivery is
currently free. No payment provider, payment details, or payment confirmation
is implemented; payment configuration remains a separate future module.
Customers can review orders at `/account/orders` and `/account/orders/[id]`;
successful submissions display `/order-confirmation/[id]`. Admins can manage
orders at `/admin/dashboard/orders` and `/admin/dashboard/orders/[id]`.

Customer APIs:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/customer/register` | Register with name, email, phone, and password |
| `POST` | `/api/customer/login` | Sign in with email/password |
| `POST` | `/api/customer/logout` | End the customer session |
| `GET` | `/api/customer/session` | Read the current customer session |
| `GET`, `PATCH` | `/api/customer/profile` | Read or update the signed-in customer's profile |
| `GET`, `POST` | `/api/customer/addresses` | List or save the signed-in customer's shipping addresses |
| `PATCH`, `DELETE` | `/api/customer/addresses/[id]` | Edit or delete one of the customer's saved addresses |
| `GET` | `/api/customer/cart` | Read the signed-in customer's current cart |
| `POST` | `/api/customer/cart/items` | Add a product to the signed-in customer's cart |
| `PATCH`, `DELETE` | `/api/customer/cart/items/[productId]` | Change quantity or remove a cart item |
| `POST` | `/api/customer/cart/validate` | Validate a guest cart against the current catalog |
| `POST` | `/api/customer/cart/merge` | Merge guest items into the signed-in customer's cart |
| `GET`, `POST` | `/api/customer/orders` | List the signed-in customer's orders or place an order from their saved cart |
| `GET` | `/api/customer/orders/[id]` | Read an order belonging to the signed-in customer |
| `GET` | `/api/customer/google/start` | Begin Google sign-in |
| `GET` | `/api/customer/google/callback` | Verify Google sign-in and create the session |

## Admin authentication

Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters), and `ADMIN_SESSION_SECRET` in your local environment. Generate a session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Initialize the single admin account:

```powershell
npm run admin:init
```

The script loads Next.js environment files, creates an account only if none exists, and never changes an existing password. Outside production it refuses to run unless `MONGODB_DB_NAME` is `development`; set production environment variables and `NODE_ENV=production` for production initialization. Dashboard pages under `/admin` (except `/admin/login`) require a valid signed session cookie.
