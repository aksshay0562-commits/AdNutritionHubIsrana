import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import { evaluateCoupon } from './src/utils/coupons.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID?.trim() || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
const isRazorpayConfigured = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

const app = express();
app.disable('x-powered-by');

// Basic security headers for production storefront
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Preserve raw body for Razorpay webhook HMAC verification
interface RawBodyRequest extends Request {
  rawBody?: string;
}

app.use(
  express.json({
    limit: '1mb',
    verify: (req: RawBodyRequest, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  }),
);

// Lightweight in-memory rate limiter for API endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function apiRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 300;
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (bucket.count >= maxRequests) {
    res.status(429).json({ error: 'Too many requests. Please try again in a minute.' });
    return;
  }
  bucket.count += 1;
  next();
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'ad-nutrition-hub-store',
    location: 'Israna, Haryana, India',
    razorpayConfigured: isRazorpayConfigured,
    timestamp: new Date().toISOString(),
  });
});

// Public payment configuration (NEVER expose secret keys)
app.get('/api/payments/config', apiRateLimit, (_req: Request, res: Response) => {
  res.json({
    razorpayConfigured: isRazorpayConfigured,
    keyId: isRazorpayConfigured ? RAZORPAY_KEY_ID : null,
    currency: 'INR',
    merchantName: 'AD NUTRITION HUB',
    upiSupported: true,
    cardsSupported: true,
    netBankingSupported: true,
  });
});

// Coupon validation endpoint
app.post('/api/coupons/validate', apiRateLimit, (req: Request, res: Response) => {
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const subtotal = Number(req.body?.subtotal) || 0;
  const result = evaluateCoupon(code, Math.max(0, Math.round(subtotal)));
  res.status(result.valid ? 200 : 400).json(result);
});

// Create Razorpay order (live Indian PG integration: UPI, Cards, NetBanking)
app.post('/api/payments/razorpay/order', apiRateLimit, async (req: Request, res: Response) => {
  if (!isRazorpayConfigured) {
    res.status(503).json({
      mode: 'unconfigured',
      error:
        'Razorpay live keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server yet.',
    });
    return;
  }

  const amountInr = Number(req.body?.amountInr);
  if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 500000) {
    res.status(400).json({ error: 'Invalid order amount.' });
    return;
  }

  const receipt =
    typeof req.body?.receipt === 'string'
      ? req.body.receipt.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
      : `ADH_${Date.now()}`;

  const notes: Record<string, string> = {};
  if (req.body?.notes && typeof req.body.notes === 'object') {
    for (const [k, v] of Object.entries(req.body.notes).slice(0, 8)) {
      notes[String(k).slice(0, 32)] = String(v ?? '').slice(0, 120);
    }
  }

  try {
    const basicAuth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amountInr * 100), // convert ₹ to paise
        currency: 'INR',
        receipt,
        notes,
      }),
    });

    const data = (await rzpRes.json()) as Record<string, unknown>;
    if (!rzpRes.ok) {
      res.status(502).json({
        error: 'Unable to create Razorpay order.',
        details: (data?.error as Record<string, unknown>)?.description || 'Gateway error',
      });
      return;
    }

    res.json({
      mode: 'live',
      keyId: RAZORPAY_KEY_ID,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      receipt: data.receipt,
    });
  } catch (err) {
    console.error('Razorpay order error:', err);
    res.status(500).json({ error: 'Internal error while contacting Razorpay.' });
  }
});

// Verify Razorpay payment signature (HMAC-SHA256)
app.post('/api/payments/razorpay/verify', apiRateLimit, (req: Request, res: Response) => {
  if (!isRazorpayConfigured) {
    res.status(503).json({ verified: false, error: 'Razorpay is not configured on the server.' });
    return;
  }

  const orderId = typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id : '';
  const paymentId =
    typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id : '';
  const signature =
    typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature : '';

  if (!orderId || !paymentId || !signature) {
    res.status(400).json({ verified: false, error: 'Missing payment verification parameters.' });
    return;
  }

  const expectedHex = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(signature, 'hex');
  const valid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!valid) {
    res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    return;
  }

  res.json({
    verified: true,
    orderId,
    paymentId,
    verifiedAt: new Date().toISOString(),
  });
});

// Optional Razorpay webhook endpoint for asynchronous payment confirmation
app.post('/api/payments/razorpay/webhook', (req: RawBodyRequest, res: Response) => {
  if (!RAZORPAY_WEBHOOK_SECRET) {
    res.status(503).json({ error: 'Webhook secret not configured.' });
    return;
  }

  const signature = req.header('x-razorpay-signature') || '';
  const rawBody = req.rawBody || '';
  const expectedHex = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(signature, 'hex');
  const valid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!valid) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }

  const event = typeof req.body?.event === 'string' ? req.body.event : 'unknown';
  console.log(`[Razorpay Webhook] Verified event: ${event}`);
  res.json({ received: true, event });
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve built Vite frontend with SPA fallback for SEO-friendly routes
const distDir = path.resolve(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    '/assets',
    express.static(path.join(distDir, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }),
  );
  app.use(express.static(distDir, { maxAge: '1h' }));

  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req: Request, res: Response) => {
    res
      .status(200)
      .send(
        'AD NUTRITION HUB API server is running. Run "npm run build" to serve the storefront bundle.',
      );
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `AD NUTRITION HUB server listening on http://0.0.0.0:${PORT} (Razorpay: ${
      isRazorpayConfigured ? 'LIVE' : 'UPI/COD fallback — add RAZORPAY_* env vars to enable'
    })`,
  );
});
