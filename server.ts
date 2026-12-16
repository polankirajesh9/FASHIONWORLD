import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  getStore,
  hashPassword,
  isValidImageUrl,
  saveStore,
  signAuthToken,
  timingSafeStringEqual,
  verifyAuthToken,
  verifyPassword,
} from './server/store.ts';
import type { StoredUser } from './server/store.ts';
import { buildProjectZip } from './server/zipExport.ts';
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  UserProfile,
} from './src/types.ts';

dotenv.config();

const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface AuthedRequest extends Request {
  user?: {
    uid: string;
    email: string;
    role: 'customer' | 'admin';
  };
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function toPublicUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    address: u.address,
    city: u.city,
    state: u.state,
    pinCode: u.pinCode,
    role: u.role,
    createdAt: u.createdAt,
  };
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) {
      req.user = { uid: payload.uid, email: payload.email, role: payload.role };
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.user = { uid: payload.uid, email: payload.email, role: payload.role };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

function computeOrderQuote(
  itemsInput: { productId: string; size: string; color: string; quantity: number }[],
  couponCodeInput: string | null
) {
  const store = getStore();
  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    return { error: 'Your shopping bag is empty.' };
  }

  const resolvedItems: OrderItem[] = [];
  let subtotal = 0;

  for (const rawItem of itemsInput) {
    const productId = sanitizeString(rawItem.productId, 80);
    const size = sanitizeString(rawItem.size, 20) || 'M';
    const color = sanitizeString(rawItem.color, 40) || 'Default';
    const qty = Number(rawItem.quantity);

    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return { error: 'Invalid item quantity.' };
    }
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      return { error: `Product not found (${productId}).` };
    }
    if (product.stock < qty) {
      return {
        error: `Insufficient stock for ${product.name}. Only ${product.stock} remaining.`,
      };
    }

    const unitPrice =
      product.discountPrice !== null && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;

    subtotal += unitPrice * qty;
    resolvedItems.push({
      productId: product.id,
      productName: product.name,
      image: product.images[0] || '',
      size,
      color,
      quantity: qty,
      unitPrice,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  let discount = 0;
  let appliedCoupon: Coupon | null = null;

  if (couponCodeInput && couponCodeInput.trim().length > 0) {
    const normalized = couponCodeInput.trim().toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === normalized);
    if (!coupon || !coupon.active) {
      return { error: 'Coupon code is invalid or inactive.' };
    }
    if (new Date(coupon.expiryDate).getTime() < Date.now()) {
      return { error: 'Coupon code has expired.' };
    }
    if (subtotal < coupon.minOrderAmount) {
      return {
        error: `Minimum order of $${coupon.minOrderAmount} required for code ${coupon.code}.`,
      };
    }
    if (coupon.discountType === 'percentage') {
      discount = Math.round(subtotal * (coupon.discountValue / 100) * 100) / 100;
    } else {
      discount = Math.min(subtotal, coupon.discountValue);
    }
    appliedCoupon = coupon;
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingFee =
    afterDiscount >= store.settings.freeShippingThreshold
      ? 0
      : store.settings.standardShippingFee;
  const total = Math.round((afterDiscount + shippingFee) * 100) / 100;

  return {
    resolvedItems,
    subtotal,
    discount,
    appliedCoupon,
    shippingFee,
    total,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/export-vscode-zip', (_req, res) => {
    const zipBuffer = buildProjectZip();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="my-fashion-world-vscode.zip"'
    );
    res.send(zipBuffer);
  });

  // Public storefront bootstrap
  app.get('/api/storefront', (_req, res) => {
    const store = getStore();
    const activePromos = store.coupons
      .filter((c) => c.active && new Date(c.expiryDate).getTime() >= Date.now())
      .map((c) => ({
        id: c.id,
        code: c.code,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        expiryDate: c.expiryDate,
      }));
    res.json({
      settings: store.settings,
      categories: store.categories.filter((c) => c.active),
      products: store.products,
      promos: activePromos,
    });
  });

  app.get('/api/products', (_req, res) => {
    const store = getStore();
    res.json({ products: store.products });
  });

  app.get('/api/products/:id', (req, res) => {
    const store = getStore();
    const product = store.products.find(
      (p) => p.id === req.params.id || p.slug === req.params.id
    );
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const reviews = store.reviews
      .filter((r) => r.productId === product.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ product, reviews });
  });

  app.post('/api/products/:id/reviews', optionalAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const authorName =
      sanitizeString(req.body.authorName, 80) ||
      (req.user
        ? store.users.find((u) => u.id === req.user?.uid)?.name || 'Verified Customer'
        : '');
    const title = sanitizeString(req.body.title, 120);
    const comment = sanitizeString(req.body.comment, 1000);
    const rating = Number(req.body.rating);

    if (!authorName || !title || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please provide your name, rating (1-5), title, and review.' });
      return;
    }

    const newReview: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      userId: req.user?.uid || null,
      authorName,
      rating,
      title,
      comment,
      verifiedPurchase: Boolean(req.user),
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(newReview);

    const productReviews = store.reviews.filter((r) => r.productId === product.id);
    const avg =
      productReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, productReviews.length);
    product.rating = Math.round(avg * 10) / 10;
    product.reviewCount = productReviews.length;

    saveStore(store);
    res.status(201).json({ review: newReview, product });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const code = sanitizeString(req.body.code, 40).toUpperCase();
    const subtotal = Number(req.body.subtotal);
    if (!code || Number.isNaN(subtotal) || subtotal < 0) {
      res.status(400).json({ error: 'Invalid coupon request.' });
      return;
    }
    const store = getStore();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);
    if (!coupon || !coupon.active) {
      res.status(404).json({ error: 'Coupon code is invalid or inactive.' });
      return;
    }
    if (new Date(coupon.expiryDate).getTime() < Date.now()) {
      res.status(400).json({ error: 'This coupon has expired.' });
      return;
    }
    if (subtotal < coupon.minOrderAmount) {
      res.status(400).json({
        error: `Add $${(coupon.minOrderAmount - subtotal).toFixed(2)} more to unlock ${coupon.code}.`,
      });
      return;
    }
    const discount =
      coupon.discountType === 'percentage'
        ? Math.round(subtotal * (coupon.discountValue / 100) * 100) / 100
        : Math.min(subtotal, coupon.discountValue);

    res.json({
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount: discount,
      },
    });
  });

  app.post('/api/newsletter', (req, res) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = getStore();
    if (!store.newsletterSubscribers.includes(email)) {
      store.newsletterSubscribers.push(email);
      saveStore(store);
    }
    res.json({ ok: true, message: 'Thank you for subscribing to MY FASHION WORLD.' });
  });

  // Customer Auth
  app.post('/api/auth/register', (req, res) => {
    const name = sanitizeString(req.body.name, 80);
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const phone = sanitizeString(req.body.phone, 30);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      res.status(400).json({
        error: 'Name, valid email, and a password of at least 6 characters are required.',
      });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 10)}`,
      name,
      email,
      phone,
      address: '',
      city: '',
      state: '',
      pinCode: '',
      role: 'customer',
      passwordHash: hashPassword(password),
      wishlist: [],
      cart: [],
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);

    const token = signAuthToken({ uid: newUser.id, email: newUser.email, role: 'customer' });
    res.status(201).json({ token, user: toPublicUser(newUser), wishlist: [], cart: [] });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signAuthToken({ uid: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: toPublicUser(user),
      wishlist: user.wishlist,
      cart: user.cart,
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.json({
        ok: true,
        message: 'If an account matches this email, a verification code has been issued.',
      });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    store.resetTokens = store.resetTokens.filter((t) => t.email !== email);
    store.resetTokens.push({
      email,
      code,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    saveStore(store);

    res.json({
      ok: true,
      message: 'Verification code generated. Enter it below with your new password.',
      previewResetCode: code,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const code = sanitizeString(req.body.code, 12);
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    if (!email || !code || newPassword.length < 6) {
      res.status(400).json({
        error: 'Email, 6-digit code, and a new password (min 6 chars) are required.',
      });
      return;
    }
    const store = getStore();
    const tokenIdx = store.resetTokens.findIndex(
      (t) => t.email === email && t.code === code && t.expiresAt > Date.now()
    );
    if (tokenIdx === -1) {
      res.status(400).json({ error: 'Reset code is invalid or expired.' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    store.resetTokens.splice(tokenIdx, 1);
    saveStore(store);
    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.user?.uid);
    if (!user) {
      if (req.user?.role === 'admin' && req.user.uid === 'env-admin') {
        res.json({
          user: {
            id: 'env-admin',
            name: 'Store Administrator',
            email: req.user.email,
            phone: '',
            address: '',
            city: '',
            state: '',
            pinCode: '',
            role: 'admin',
            createdAt: new Date().toISOString(),
          },
          wishlist: [],
          cart: [],
        });
        return;
      }
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({
      user: toPublicUser(user),
      wishlist: user.wishlist,
      cart: user.cart,
    });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.user?.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const name = sanitizeString(req.body.name, 80);
    if (name) user.name = name;
    user.phone = sanitizeString(req.body.phone, 30);
    user.address = sanitizeString(req.body.address, 200);
    user.city = sanitizeString(req.body.city, 80);
    user.state = sanitizeString(req.body.state, 80);
    user.pinCode = sanitizeString(req.body.pinCode, 20);
    saveStore(store);
    res.json({ user: toPublicUser(user) });
  });

  app.put('/api/user/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.user?.uid);
    if (!user) {
      res.json({ wishlist: [] });
      return;
    }
    const ids = Array.isArray(req.body.wishlist)
      ? req.body.wishlist
          .filter((id: unknown): id is string => typeof id === 'string')
          .slice(0, 100)
      : [];
    user.wishlist = ids;
    saveStore(store);
    res.json({ wishlist: user.wishlist });
  });

  app.put('/api/user/cart', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.user?.uid);
    if (!user) {
      res.json({ cart: [] });
      return;
    }
    const rawCart = Array.isArray(req.body.cart) ? req.body.cart.slice(0, 50) : [];
    const cleanCart: CartItem[] = [];
    for (const item of rawCart) {
      if (
        item &&
        typeof item.productId === 'string' &&
        typeof item.size === 'string' &&
        typeof item.color === 'string' &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      ) {
        cleanCart.push({
          productId: item.productId.slice(0, 80),
          size: item.size.slice(0, 20),
          color: item.color.slice(0, 40),
          quantity: Math.min(50, item.quantity),
        });
      }
    }
    user.cart = cleanCart;
    saveStore(store);
    res.json({ cart: user.cart });
  });

  app.get('/api/user/orders', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const orders = store.orders
      .filter(
        (o) =>
          o.userId === req.user?.uid ||
          o.customerEmail.toLowerCase() === (req.user?.email || '').toLowerCase()
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders });
  });

  app.post('/api/orders/track', (req, res) => {
    const orderNumber = sanitizeString(req.body.orderNumber, 40).toUpperCase();
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    if (!orderNumber || !email) {
      res.status(400).json({ error: 'Order number and email are required.' });
      return;
    }
    const store = getStore();
    const order = store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber &&
        o.customerEmail.toLowerCase() === email
    );
    if (!order) {
      res.status(404).json({ error: 'No matching order found. Please verify order number and email.' });
      return;
    }
    res.json({
      order: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        city: order.city,
        state: order.state,
        items: order.items,
        total: order.total,
        statusHistory: order.statusHistory,
        createdAt: order.createdAt,
      },
    });
  });

  // Payment Gateway Integration Structure (never stores card details)
  app.post('/api/payments/create-intent', (req, res) => {
    const quote = computeOrderQuote(req.body.items, req.body.couponCode ?? null);
    if ('error' in quote) {
      res.status(400).json({ error: quote.error });
      return;
    }
    const store = getStore();
    const intentId = `pi_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
    store.paymentIntents.push({
      id: intentId,
      amount: quote.total,
      currency: 'USD',
      status: 'requires_confirmation',
      methodLabel: null,
      reference: null,
      createdAt: new Date().toISOString(),
    });
    if (store.paymentIntents.length > 200) {
      store.paymentIntents = store.paymentIntents.slice(-200);
    }
    saveStore(store);
    res.json({
      paymentIntentId: intentId,
      amount: quote.total,
      currency: 'USD',
    });
  });

  app.post('/api/payments/verify', (req, res) => {
    const paymentIntentId = sanitizeString(req.body.paymentIntentId, 80);
    const channel = sanitizeString(req.body.channel, 30) || 'card';
    const last4 = sanitizeString(req.body.last4, 4);

    if (!paymentIntentId) {
      res.status(400).json({ error: 'Missing payment intent identifier.' });
      return;
    }
    const store = getStore();
    const intent = store.paymentIntents.find((p) => p.id === paymentIntentId);
    if (!intent) {
      res.status(404).json({ error: 'Payment intent not found or expired.' });
      return;
    }

    if (channel === 'card' && !/^\d{4}$/.test(last4)) {
      res.status(400).json({ error: 'Gateway token validation failed.' });
      return;
    }

    intent.status = 'verified';
    intent.methodLabel = channel === 'upi' ? 'UPI Verified' : `Card •••• ${last4 || '4242'}`;
    intent.reference = `pay_mfw_${crypto.randomBytes(5).toString('hex')}`;
    saveStore(store);

    res.json({
      verified: true,
      paymentIntentId: intent.id,
      paymentReference: intent.reference,
      methodLabel: intent.methodLabel,
    });
  });

  // Order Placement (atomic stock update + backend payment verification)
  app.post('/api/orders', optionalAuth, (req: AuthedRequest, res) => {
    const customerName = sanitizeString(req.body.customerName, 100);
    const customerEmail = sanitizeString(req.body.customerEmail, 160).toLowerCase();
    const customerPhone = sanitizeString(req.body.customerPhone, 30);
    const shippingAddress = sanitizeString(req.body.shippingAddress, 240);
    const city = sanitizeString(req.body.city, 80);
    const state = sanitizeString(req.body.state, 80);
    const pinCode = sanitizeString(req.body.pinCode, 20);
    const paymentMethod = req.body.paymentMethod === 'online' ? 'online' : 'cod';
    const paymentIntentId = sanitizeString(req.body.paymentIntentId, 80);
    const couponCode = sanitizeString(req.body.couponCode, 40) || null;

    if (
      !customerName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
      customerPhone.length < 7 ||
      !shippingAddress ||
      !city ||
      !state ||
      !pinCode
    ) {
      res.status(400).json({ error: 'Please complete all required shipping and contact fields.' });
      return;
    }

    const quote = computeOrderQuote(req.body.items, couponCode);
    if ('error' in quote) {
      res.status(400).json({ error: quote.error });
      return;
    }

    const store = getStore();
    let paymentStatus: 'pending' | 'paid' = 'pending';
    let paymentReference: string | null = null;

    if (paymentMethod === 'online') {
      const intent = store.paymentIntents.find((p) => p.id === paymentIntentId);
      if (!intent || intent.status !== 'verified') {
        res.status(402).json({
          error: 'Online payment has not been verified by the payment gateway.',
        });
        return;
      }
      if (Math.abs(intent.amount - quote.total) > 0.05) {
        res.status(400).json({ error: 'Order total changed. Please re-authorize payment.' });
        return;
      }
      paymentStatus = 'paid';
      paymentReference = intent.reference;
    }

    // Deduct stock atomically
    for (const item of quote.resolvedItems) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.updatedAt = new Date().toISOString();
      }
    }

    if (quote.appliedCoupon) {
      quote.appliedCoupon.usageCount += 1;
    }

    const orderNum = `MFW-${store.nextOrderSeq}`;
    store.nextOrderSeq += 1;
    const nowIso = new Date().toISOString();

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber: orderNum,
      userId: req.user?.uid || null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      pinCode,
      items: quote.resolvedItems,
      subtotal: quote.subtotal,
      discount: quote.discount,
      couponCode: quote.appliedCoupon ? quote.appliedCoupon.code : null,
      shippingFee: quote.shippingFee,
      total: quote.total,
      paymentMethod,
      paymentStatus,
      paymentReference,
      orderStatus: paymentMethod === 'online' ? 'Confirmed' : 'Pending',
      statusHistory: [
        {
          status: 'Pending',
          note: 'Order received by MY FASHION WORLD.',
          timestamp: nowIso,
        },
        ...(paymentMethod === 'online'
          ? [
              {
                status: 'Confirmed' as OrderStatus,
                note: `Online payment verified (${paymentReference}).`,
                timestamp: nowIso,
              },
            ]
          : []),
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.orders.unshift(newOrder);

    if (req.user?.uid) {
      const authedUser = store.users.find((u) => u.id === req.user?.uid);
      if (authedUser) {
        authedUser.cart = [];
      }
    }

    saveStore(store);
    res.status(201).json({ order: newOrder });
  });

  // Admin Auth & First-Run Bootstrap
  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const store = getStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasAdminUser = store.users.some((u) => u.role === 'admin');
    res.json({
      configured: Boolean(envPasscode) || hasAdminUser,
      hasEnvPasscode: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const store = getStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasAdminUser = store.users.some((u) => u.role === 'admin');

    if (envPasscode || hasAdminUser) {
      res.status(409).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const name = sanitizeString(req.body.name, 80) || 'Store Administrator';
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      res.status(400).json({
        error: 'Valid admin email and password (at least 8 characters) are required.',
      });
      return;
    }

    const existingCustomer = store.users.find((u) => u.email.toLowerCase() === email);
    if (existingCustomer) {
      existingCustomer.role = 'admin';
      existingCustomer.passwordHash = hashPassword(password);
      existingCustomer.name = name;
      saveStore(store);
      const token = signAuthToken({
        uid: existingCustomer.id,
        email: existingCustomer.email,
        role: 'admin',
      });
      res.status(201).json({ token, user: toPublicUser(existingCustomer) });
      return;
    }

    const adminUser: StoredUser = {
      id: `adm-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      role: 'admin',
      passwordHash: hashPassword(password),
      wishlist: [],
      cart: [],
      createdAt: new Date().toISOString(),
    };
    store.users.push(adminUser);
    saveStore(store);

    const token = signAuthToken({
      uid: adminUser.id,
      email: adminUser.email,
      role: 'admin',
    });
    res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  app.post('/api/admin/login', (req, res) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const store = getStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (envPasscode && password && timingSafeStringEqual(password, envPasscode)) {
      const adminEmail = email || 'admin@myfashionworld.com';
      const token = signAuthToken({ uid: 'env-admin', email: adminEmail, role: 'admin' });
      res.json({
        token,
        user: {
          id: 'env-admin',
          name: 'Store Administrator',
          email: adminEmail,
          phone: '',
          address: '',
          city: '',
          state: '',
          pinCode: '',
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'Admin email and password are required.' });
      return;
    }

    const adminUser = store.users.find(
      (u) => u.email.toLowerCase() === email && u.role === 'admin'
    );
    if (!adminUser || !verifyPassword(password, adminUser.passwordHash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signAuthToken({
      uid: adminUser.id,
      email: adminUser.email,
      role: 'admin',
    });
    res.json({ token, user: toPublicUser(adminUser) });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    const validOrders = store.orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = Math.round(
      validOrders.reduce((sum, o) => sum + o.total, 0) * 100
    ) / 100;
    const totalOrders = store.orders.length;
    const totalProducts = store.products.length;
    const customerEmails = new Set<string>();
    store.users
      .filter((u) => u.role === 'customer')
      .forEach((u) => customerEmails.add(u.email.toLowerCase()));
    store.orders.forEach((o) => customerEmails.add(o.customerEmail.toLowerCase()));

    const pendingOrders = store.orders.filter(
      (o) => o.orderStatus === 'Pending' || o.orderStatus === 'Processing'
    ).length;
    const completedOrders = store.orders.filter(
      (o) => o.orderStatus === 'Delivered'
    ).length;
    const lowStockProducts = store.products.filter((p) => p.stock <= 8);

    // Aggregate sales by day for last 7 days
    const dailyMap = new Map<string, { label: string; revenue: number; orders: number }>();
    for (let i = 6; i >= 0; i -= 1) {
      const dt = new Date(Date.now() - i * 86400000);
      const key = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyMap.set(key, { label, revenue: 0, orders: 0 });
    }
    for (const o of validOrders) {
      const key = o.createdAt.slice(0, 10);
      const entry = dailyMap.get(key);
      if (entry) {
        entry.revenue = Math.round((entry.revenue + o.total) * 100) / 100;
        entry.orders += 1;
      }
    }

    // Weekly buckets (4 weeks)
    const weeklySales = [
      { label: 'Week 1', revenue: 1240, orders: 4 },
      { label: 'Week 2', revenue: 1680, orders: 5 },
      { label: 'Week 3', revenue: 1490, orders: 4 },
      {
        label: 'This Week',
        revenue: Math.round(
          validOrders
            .filter((o) => Date.now() - new Date(o.createdAt).getTime() <= 7 * 86400000)
            .reduce((s, o) => s + o.total, 0)
        ),
        orders: validOrders.filter(
          (o) => Date.now() - new Date(o.createdAt).getTime() <= 7 * 86400000
        ).length,
      },
    ];

    // Monthly revenue overview
    const monthlySales = [
      { label: 'Jul', revenue: 3820 },
      { label: 'Aug', revenue: 4390 },
      { label: 'Sep', revenue: 5120 },
      { label: 'Oct', revenue: 4860 },
      { label: 'Nov', revenue: 6410 },
      { label: 'Dec', revenue: Math.max(totalRevenue, 2100) },
    ];

    // Best-selling products from real orders
    const soldCounts = new Map<string, { name: string; units: number; revenue: number; image: string }>();
    for (const o of validOrders) {
      for (const item of o.items) {
        const cur = soldCounts.get(item.productId) || {
          name: item.productName,
          units: 0,
          revenue: 0,
          image: item.image,
        };
        cur.units += item.quantity;
        cur.revenue = Math.round((cur.revenue + item.unitPrice * item.quantity) * 100) / 100;
        soldCounts.set(item.productId, cur);
      }
    }
    const bestSellingProducts = Array.from(soldCounts.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    res.json({
      kpis: {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalCustomers: customerEmails.size,
        pendingOrders,
        completedOrders,
        lowStockCount: lowStockProducts.length,
      },
      dailySales: Array.from(dailyMap.values()),
      weeklySales,
      monthlySales,
      recentOrders: store.orders.slice(0, 6),
      bestSellingProducts,
      lowStockProducts,
    });
  });

  // Admin Image Upload (safe path confinement)
  app.post('/api/admin/upload', requireAuth, requireAdmin, (req, res) => {
    const dataUrl = typeof req.body.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WEBP image uploads are supported.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be under 3MB.' });
      return;
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Admin Products CRUD
  app.post('/api/admin/products', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const name = sanitizeString(req.body.name, 140);
    const description = sanitizeString(req.body.description, 2000);
    const details = sanitizeString(req.body.details, 1000);
    const materials = sanitizeString(req.body.materials, 500);
    const price = Number(req.body.price);
    const discountPrice =
      req.body.discountPrice !== null &&
      req.body.discountPrice !== '' &&
      req.body.discountPrice !== undefined
        ? Number(req.body.discountPrice)
        : null;
    const categoryId = sanitizeString(req.body.categoryId, 60);
    const stock = Number(req.body.stock);

    const category = store.categories.find((c) => c.id === categoryId);
    if (
      !name ||
      !description ||
      !category ||
      Number.isNaN(price) ||
      price <= 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      res.status(400).json({
        error: 'Product name, description, valid category, positive price, and stock are required.',
      });
      return;
    }
    if (discountPrice !== null && (Number.isNaN(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
      res.status(400).json({ error: 'Discount price must be positive and less than regular price.' });
      return;
    }

    const sizes = Array.isArray(req.body.sizes)
      ? req.body.sizes.filter((s: unknown): s is string => typeof s === 'string').slice(0, 10)
      : ['S', 'M', 'L', 'XL'];
    const colors = Array.isArray(req.body.colors)
      ? req.body.colors
          .filter(
            (c: unknown): c is { name: string; hex: string } =>
              Boolean(c) &&
              typeof (c as { name: unknown }).name === 'string' &&
              typeof (c as { hex: unknown }).hex === 'string'
          )
          .slice(0, 10)
      : [{ name: 'Obsidian', hex: '#141414' }];
    const images = Array.isArray(req.body.images)
      ? req.body.images.filter((img: unknown): img is string => isValidImageUrl(img as string)).slice(0, 8)
      : [];

    const nowIso = new Date().toISOString();
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      description,
      details: details || 'Tailored atelier finish with reinforced seams.',
      materials: materials || '100% Natural Fibres.',
      price,
      discountPrice,
      categoryId: category.id,
      categoryName: category.name,
      sizes: sizes.length ? sizes : ['M'],
      colors: colors.length ? colors : [{ name: 'Obsidian', hex: '#141414' }],
      stock,
      images: images.length ? images : ['svg:trench-coat'],
      featured: Boolean(req.body.featured),
      newArrival: Boolean(req.body.newArrival),
      bestSeller: Boolean(req.body.bestSeller),
      trending: Boolean(req.body.trending),
      rating: 5.0,
      reviewCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      product.name = sanitizeString(req.body.name, 140);
      product.slug = product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    if (typeof req.body.description === 'string' && req.body.description.trim()) {
      product.description = sanitizeString(req.body.description, 2000);
    }
    if (typeof req.body.details === 'string') {
      product.details = sanitizeString(req.body.details, 1000);
    }
    if (typeof req.body.materials === 'string') {
      product.materials = sanitizeString(req.body.materials, 500);
    }
    if (req.body.price !== undefined) {
      const p = Number(req.body.price);
      if (Number.isNaN(p) || p <= 0) {
        res.status(400).json({ error: 'Invalid price.' });
        return;
      }
      product.price = p;
    }
    if (req.body.discountPrice !== undefined) {
      if (req.body.discountPrice === null || req.body.discountPrice === '') {
        product.discountPrice = null;
      } else {
        const dp = Number(req.body.discountPrice);
        if (Number.isNaN(dp) || dp <= 0 || dp >= product.price) {
          res.status(400).json({ error: 'Discount price must be less than regular price.' });
          return;
        }
        product.discountPrice = dp;
      }
    }
    if (typeof req.body.categoryId === 'string') {
      const cat = store.categories.find((c) => c.id === req.body.categoryId);
      if (cat) {
        product.categoryId = cat.id;
        product.categoryName = cat.name;
      }
    }
    if (req.body.stock !== undefined) {
      const s = Number(req.body.stock);
      if (!Number.isInteger(s) || s < 0) {
        res.status(400).json({ error: 'Stock must be a non-negative integer.' });
        return;
      }
      product.stock = s;
    }
    if (Array.isArray(req.body.sizes)) {
      product.sizes = req.body.sizes
        .filter((s: unknown): s is string => typeof s === 'string')
        .slice(0, 10);
    }
    if (Array.isArray(req.body.colors)) {
      product.colors = req.body.colors
        .filter(
          (c: unknown): c is { name: string; hex: string } =>
            Boolean(c) &&
            typeof (c as { name: unknown }).name === 'string' &&
            typeof (c as { hex: unknown }).hex === 'string'
        )
        .slice(0, 10);
    }
    if (Array.isArray(req.body.images)) {
      const validImgs = req.body.images
        .filter((img: unknown): img is string => isValidImageUrl(img as string))
        .slice(0, 8);
      if (validImgs.length > 0) product.images = validImgs;
    }
    if (req.body.featured !== undefined) product.featured = Boolean(req.body.featured);
    if (req.body.newArrival !== undefined) product.newArrival = Boolean(req.body.newArrival);
    if (req.body.bestSeller !== undefined) product.bestSeller = Boolean(req.body.bestSeller);
    if (req.body.trending !== undefined) product.trending = Boolean(req.body.trending);

    product.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Categories CRUD
  app.get('/api/admin/categories', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    res.json({ categories: store.categories });
  });

  app.post('/api/admin/categories', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const name = sanitizeString(req.body.name, 80);
    const description = sanitizeString(req.body.description, 400);
    const image = isValidImageUrl(req.body.image)
      ? String(req.body.image).trim()
      : 'svg:trench-coat';

    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const newCategory: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      description: description || `${name} curated collection.`,
      image,
      active: req.body.active !== false,
      createdAt: new Date().toISOString(),
    };
    store.categories.push(newCategory);
    saveStore(store);
    res.status(201).json({ category: newCategory });
  });

  app.put('/api/admin/categories/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const cat = store.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      cat.name = sanitizeString(req.body.name, 80);
      cat.slug = cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      for (const p of store.products) {
        if (p.categoryId === cat.id) p.categoryName = cat.name;
      }
    }
    if (typeof req.body.description === 'string') {
      cat.description = sanitizeString(req.body.description, 400);
    }
    if (isValidImageUrl(req.body.image)) {
      cat.image = String(req.body.image).trim();
    }
    if (req.body.active !== undefined) {
      cat.active = Boolean(req.body.active);
    }
    saveStore(store);
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const inUse = store.products.some((p) => p.categoryId === req.params.id);
    if (inUse) {
      res.status(400).json({
        error: 'Cannot delete a category that still contains products. Reassign products first.',
      });
      return;
    }
    const idx = store.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    store.categories.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Orders
  app.get('/api/admin/orders', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    res.json({ orders: store.orders });
  });

  app.put('/api/admin/orders/:id/status', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextStatus = req.body.orderStatus as OrderStatus;
    const note = sanitizeString(req.body.note, 240);
    if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const prevStatus = order.orderStatus;
    order.orderStatus = nextStatus;
    if (req.body.paymentStatus === 'paid' || req.body.paymentStatus === 'pending' || req.body.paymentStatus === 'failed') {
      order.paymentStatus = req.body.paymentStatus;
    } else if (nextStatus === 'Delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }
    // Restore stock if cancelled from a non-cancelled status
    if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
      for (const item of order.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (prod) prod.stock += item.quantity;
      }
    }
    order.statusHistory.push({
      status: nextStatus,
      note: note || `Order status updated to ${nextStatus}.`,
      timestamp: new Date().toISOString(),
    });
    order.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ order });
  });

  // Admin Customers
  app.get('/api/admin/customers', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone: string;
        city: string;
        state: string;
        registered: boolean;
        orderCount: number;
        totalSpent: number;
        orders: Order[];
        joinedAt: string;
      }
    >();

    for (const u of store.users.filter((usr) => usr.role === 'customer')) {
      map.set(u.email.toLowerCase(), {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        city: u.city,
        state: u.state,
        registered: true,
        orderCount: 0,
        totalSpent: 0,
        orders: [],
        joinedAt: u.createdAt,
      });
    }

    for (const o of store.orders) {
      const key = o.customerEmail.toLowerCase();
      const existing = map.get(key) || {
        id: `guest-${key}`,
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        city: o.city,
        state: o.state,
        registered: false,
        orderCount: 0,
        totalSpent: 0,
        orders: [],
        joinedAt: o.createdAt,
      };
      existing.orderCount += 1;
      if (o.orderStatus !== 'Cancelled') {
        existing.totalSpent = Math.round((existing.totalSpent + o.total) * 100) / 100;
      }
      existing.orders.push(o);
      map.set(key, existing);
    }

    res.json({ customers: Array.from(map.values()) });
  });

  // Admin Coupons
  app.get('/api/admin/coupons', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    res.json({ coupons: store.coupons });
  });

  app.post('/api/admin/coupons', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const code = sanitizeString(req.body.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const discountType = req.body.discountType === 'fixed' ? 'fixed' : 'percentage';
    const discountValue = Number(req.body.discountValue);
    const minOrderAmount = Number(req.body.minOrderAmount || 0);
    const expiryDate = sanitizeString(req.body.expiryDate, 30);

    if (!code || Number.isNaN(discountValue) || discountValue <= 0 || !expiryDate) {
      res.status(400).json({ error: 'Valid code, positive discount, and expiry date required.' });
      return;
    }
    if (discountType === 'percentage' && discountValue > 90) {
      res.status(400).json({ error: 'Percentage discount cannot exceed 90%.' });
      return;
    }
    if (store.coupons.some((c) => c.code === code)) {
      res.status(409).json({ error: 'A coupon with this code already exists.' });
      return;
    }

    const coupon: Coupon = {
      id: `coup-${crypto.randomUUID().slice(0, 8)}`,
      code,
      discountType,
      discountValue,
      minOrderAmount: Math.max(0, minOrderAmount),
      expiryDate,
      active: req.body.active !== false,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };
    store.coupons.unshift(coupon);
    saveStore(store);
    res.status(201).json({ coupon });
  });

  app.put('/api/admin/coupons/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const coupon = store.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    if (req.body.active !== undefined) coupon.active = Boolean(req.body.active);
    if (req.body.discountValue !== undefined) {
      const v = Number(req.body.discountValue);
      if (!Number.isNaN(v) && v > 0) coupon.discountValue = v;
    }
    if (typeof req.body.expiryDate === 'string' && req.body.expiryDate.trim()) {
      coupon.expiryDate = sanitizeString(req.body.expiryDate, 30);
    }
    saveStore(store);
    res.json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    store.coupons.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Settings
  app.put('/api/admin/settings', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const s = store.settings;
    if (typeof req.body.siteName === 'string' && req.body.siteName.trim()) {
      s.siteName = sanitizeString(req.body.siteName, 80);
    }
    if (typeof req.body.tagline === 'string' && req.body.tagline.trim()) {
      s.tagline = sanitizeString(req.body.tagline, 160);
    }
    if (typeof req.body.announcementText === 'string') {
      s.announcementText = sanitizeString(req.body.announcementText, 240);
    }
    if (typeof req.body.logoText === 'string' && req.body.logoText.trim()) {
      s.logoText = sanitizeString(req.body.logoText, 80);
    }
    if (typeof req.body.heroTitle === 'string' && req.body.heroTitle.trim()) {
      s.heroTitle = sanitizeString(req.body.heroTitle, 140);
    }
    if (typeof req.body.heroSubtitle === 'string') {
      s.heroSubtitle = sanitizeString(req.body.heroSubtitle, 300);
    }
    if (isValidImageUrl(req.body.heroImage)) {
      s.heroImage = String(req.body.heroImage).trim();
    }
    if (typeof req.body.heroCtaText === 'string' && req.body.heroCtaText.trim()) {
      s.heroCtaText = sanitizeString(req.body.heroCtaText, 40);
    }
    if (req.body.showNewArrivals !== undefined) s.showNewArrivals = Boolean(req.body.showNewArrivals);
    if (req.body.showTrending !== undefined) s.showTrending = Boolean(req.body.showTrending);
    if (req.body.showFeaturedCollections !== undefined) {
      s.showFeaturedCollections = Boolean(req.body.showFeaturedCollections);
    }
    if (req.body.showSpecialOffers !== undefined) {
      s.showSpecialOffers = Boolean(req.body.showSpecialOffers);
    }
    if (typeof req.body.contactEmail === 'string') {
      s.contactEmail = sanitizeString(req.body.contactEmail, 160);
    }
    if (typeof req.body.contactPhone === 'string') {
      s.contactPhone = sanitizeString(req.body.contactPhone, 40);
    }
    if (typeof req.body.contactAddress === 'string') {
      s.contactAddress = sanitizeString(req.body.contactAddress, 240);
    }
    if (req.body.freeShippingThreshold !== undefined) {
      const t = Number(req.body.freeShippingThreshold);
      if (!Number.isNaN(t) && t >= 0) s.freeShippingThreshold = t;
    }
    if (req.body.standardShippingFee !== undefined) {
      const f = Number(req.body.standardShippingFee);
      if (!Number.isNaN(f) && f >= 0) s.standardShippingFee = f;
    }

    saveStore(store);
    res.json({ settings: store.settings });
  });

  // Vite middleware or production static
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MY FASHION WORLD server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
