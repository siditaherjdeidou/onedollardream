# One Dollar Dream — Public Site + Live Counter

This package contains:
- `index.html` — your public site (no Admin)
- `favicon.svg`, `apple-touch-icon.png` — icons
- `og-image.png` — social share image
- `server.js` — minimal Express backend for Stripe webhooks + totals API
- `.env.example` — environment variables template

## 1) Deploy the static site
Upload `index.html`, `favicon.svg`, `apple-touch-icon.png`, and `og-image.png` to your host.
The Stripe button already points to your $1 Payment Link.

## 2) Run the backend (Node.js)
```bash
cd /path/to/site
npm init -y
npm i express cors stripe dotenv
cp .env.example .env  # then edit .env
node server.js
```
> The backend exposes:
> - `GET /api/totals` -> `{ count }`
> - `POST /webhooks/stripe` -> Stripe webhook endpoint

## 3) Create Stripe webhook
In your Stripe Dashboard, add an endpoint:
- URL: `https://YOUR_DOMAIN/webhooks/stripe`
- Events to send: `checkout.session.completed` (and optionally `payment_intent.succeeded`)
- Copy the **Signing secret** (starts with `whsec_...`) into `.env` as `STRIPE_WEBHOOK_SECRET`.

### Counting logic
The server currently counts a payment when it sees **$1** (100 cents). You can refine to a specific `payment_link` ID in `server.js`.

## 4) Make the front-end use the backend totals
Host `index.html` and the backend on the **same domain** (or adjust the `fetch('/api/totals')` path).
When available, the page auto-loads `/api/totals`; if it fails, it falls back to local demo mode.

## 5) Security notes
- Never publish your Stripe backup codes or API keys.
- Keep the `.env` file private.
- Consider using HTTPS and restricting CORS to your domain.
