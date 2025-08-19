## BharatPe UPI + Telegram Bot (Node.js)

This is a minimal demo that lets you:

- Create UPI payment requests for a BharatPe merchant VPA (static UPI intent/QR)
- Share QR and UPI URI via Telegram bot commands
- Record UTR manually to mark payments as successful

Note: This demo uses in-memory storage; use a database for production and proper reconciliation (webhooks/bank statements).

### Setup

1. Copy environment file and fill values:

```bash
cp .env.example .env
```

2. Edit `.env` and set:
   - `BHARATPE_VPA` like `yourshop@fbpe`
   - `MERCHANT_NAME`
   - `TELEGRAM_BOT_TOKEN`

3. Start server and bot:

```bash
npm run start
```

Server at `http://localhost:3000`.

### HTTP Endpoints

- `POST /create-order` { amount, note, customerId }
  - Returns: `{ orderId, upiUri, qrPngDataUrl, status }`
- `POST /verify-utr` { orderId, utr }
  - Sets order status to success with provided UTR
- `GET /status?orderId=...`
  - Returns payment status
- `GET /_dev/orders`
  - Lists in-memory orders (dev only)

### Telegram Bot Commands

- `/pay <amount> [note]` — Generates UPI QR and URI
- `/utr <orderId> <utr>` — Records UTR and marks success

If deploying with Telegram webhooks, set `TELEGRAM_WEBHOOK_URL` and `TELEGRAM_WEBHOOK_PATH` and ensure an HTTPS public URL.

### Important

- BharatPe does not expose public collection webhooks for all merchants; this demo assumes static UPI collections. For auto-verification, use exports from BharatPe dashboard or your bank statement APIs and match by `amount`, `tr/tn` reference, and `UTR/RRN`.
- Always keep unique `tr` reference per order (this code uses `orderId` without dashes) to aid reconciliation.

