import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import { buildUpiUri } from './upi/upi.js';

// In-memory stores for demo; replace with DB in production
const ordersById = new Map();

export function createServer() {
  const app = express();
  app.use(express.json());

  // Health
  app.get('/health', (_req, res) => res.json({ ok: true }));

  // Create a payment order (BharatPe static VPA/merchant)
  // Request body: { amount, note, customerId }
  app.post('/create-order', async (req, res) => {
    try {
      const { amount, note, customerId } = req.body || {};
      if (!amount || isNaN(Number(amount))) {
        return res.status(400).json({ error: 'Invalid amount' });
      }

      const merchantVpa = process.env.BHARATPE_VPA; // e.g., merchant@fbpe
      const merchantName = process.env.MERCHANT_NAME || 'Merchant';
      if (!merchantVpa) {
        return res.status(500).json({ error: 'BHARATPE_VPA not configured' });
      }

      const orderId = uuidv4();
      const transactionNote = note || `ORDER-${orderId.slice(0, 8)}`;
      const upiUri = buildUpiUri({
        payeeVpa: merchantVpa,
        payeeName: merchantName,
        amount: Number(amount),
        transactionRef: orderId.replace(/-/g, ''),
        transactionNote,
      });

      const qrPngDataUrl = await QRCode.toDataURL(upiUri);

      ordersById.set(orderId, {
        orderId,
        amount: Number(amount),
        status: 'pending',
        upiUri,
        transactionNote,
        customerId: customerId || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        utr: null,
      });

      return res.json({ orderId, upiUri, qrPngDataUrl, status: 'pending' });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to create order' });
    }
  });

  // Manual UTR verification endpoint
  // Request body: { orderId, utr }
  app.post('/verify-utr', (req, res) => {
    const { orderId, utr } = req.body || {};
    if (!orderId || !utr) {
      return res.status(400).json({ error: 'orderId and utr are required' });
    }

    const order = ordersById.get(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // In a real integration, you would verify the UTR with BharatPe portal/export
    // or merchant bank statement and ensure amount matches. Here we just record it.
    order.status = 'success';
    order.utr = String(utr);
    order.updatedAt = new Date().toISOString();

    return res.json({ ok: true, orderId, status: order.status, utr: order.utr });
  });

  // Check order/payment status
  app.get('/status', (req, res) => {
    const orderId = req.query.orderId;
    const order = ordersById.get(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ orderId, status: order.status, utr: order.utr, amount: order.amount });
  });

  // Expose simple in-memory listing (dev only)
  app.get('/_dev/orders', (_req, res) => {
    res.json({ orders: Array.from(ordersById.values()) });
  });

  return app;
}

export function getOrder(orderId) {
  return ordersById.get(orderId);
}

export function updateOrder(orderId, updater) {
  const current = ordersById.get(orderId);
  if (!current) return null;
  const updated = { ...current, ...updater, updatedAt: new Date().toISOString() };
  ordersById.set(orderId, updated);
  return updated;
}

