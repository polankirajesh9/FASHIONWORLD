import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  Product,
  Review,
  UserRole,
  WebsiteSettings,
} from '../src/types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  role: UserRole;
  passwordHash: string;
  wishlist: string[];
  cart: CartItem[];
  createdAt: string;
}

export interface PaymentIntentRecord {
  id: string;
  amount: number;
  currency: string;
  status: 'requires_confirmation' | 'verified';
  methodLabel: string | null;
  reference: string | null;
  createdAt: string;
}

export interface ResetTokenRecord {
  email: string;
  code: string;
  expiresAt: number;
}

export interface StoreDatabase {
  users: StoredUser[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  settings: WebsiteSettings;
  newsletterSubscribers: string[];
  paymentIntents: PaymentIntentRecord[];
  resetTokens: ResetTokenRecord[];
  nextOrderSeq: number;
  catalogVersion?: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface TokenPayload {
  uid: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function signAuthToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeStringEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.uid || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isValidImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1024) return false;
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('svg:')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function createInitialData(): StoreDatabase {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const categories: Category[] = [
    {
      id: 'cat-women',
      name: "Women's Fashion",
      slug: 'womens-fashion',
      description: 'Architectural tailoring, fluid silks, and refined everyday silhouettes.',
      image: '/src/assets/images/product_silk_dress_1797426262870.jpg',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      id: 'cat-men',
      name: "Men's Fashion",
      slug: 'mens-fashion',
      description: 'Structured suiting, fine merino knitwear, and precision outerwear.',
      image: '/src/assets/images/product_mens_blazer_1797426260922.jpg',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      id: 'cat-accessories',
      name: 'Accessories',
      slug: 'accessories',
      description: 'Full-grain Italian leather goods, sculpted belts, and minimalist carry.',
      image: '/src/assets/images/product_leather_tote_1797426263129.jpg',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      id: 'cat-footwear',
      name: 'Footwear',
      slug: 'footwear',
      description: 'Goodyear-welted boots and clean court silhouettes crafted in small runs.',
      image: '/src/assets/images/product_leather_chelsea_1797426262689.jpg',
      active: true,
      createdAt: daysAgo(45),
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-silk-slip',
      name: 'Champagne Bias-Cut Silk Midi Dress',
      slug: 'champagne-bias-cut-silk-midi-dress',
      description:
        'Cut on a true 45-degree bias from heavyweight 22-momme mulberry silk satin for a fluid drape that skims the silhouette with quiet luminosity.',
      details:
        'Relaxed draped cowl neckline, delicate adjustable rouleau straps, French seams throughout, unlined for weightless movement.',
      materials: '100% Grade-6A Mulberry Silk Satin (22 Momme). Dry clean only.',
      price: 340,
      discountPrice: 285,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Champagne Ivory', hex: '#EDE6D6' },
        { name: 'Obsidian Black', hex: '#141414' },
        { name: 'Slate Mist', hex: '#8A9199' },
      ],
      stock: 24,
      images: [
        '/src/assets/images/product_silk_dress_1797426262870.jpg',
        'svg:dress-detail',
        'svg:silk-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 4.9,
      reviewCount: 2,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(2),
    },
    {
      id: 'prod-wool-blazer',
      name: 'Charcoal Double-Faced Wool Blazer',
      slug: 'charcoal-double-faced-wool-blazer',
      description:
        'A sharply proportioned single-breasted jacket tailored from Italian virgin wool with soft natural shoulders and horn buttons.',
      details:
        'Half-canvas construction, notch lapel, dual welt pockets, internal passport pocket, breathable cupro sleeve lining.',
      materials: '100% Super 120s Virgin Merino Wool; Lining: 100% Bemberg Cupro.',
      price: 460,
      discountPrice: null,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Charcoal', hex: '#2B2D30' },
        { name: 'Midnight Navy', hex: '#1E2538' },
        { name: 'Warm Stone', hex: '#C7C1B7' },
      ],
      stock: 18,
      images: [
        '/src/assets/images/product_mens_blazer_1797426260922.jpg',
        'svg:blazer-detail',
        'svg:wool-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 4.8,
      reviewCount: 1,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-leather-tote',
      name: 'Atelier Structured Calfskin Tote',
      slug: 'atelier-structured-calfskin-tote',
      description:
        'Architectural everyday carry crafted from pebbled full-grain Italian calfskin with hand-painted edges and a detachable crossbody strap.',
      details:
        'Fits a 15-inch laptop, brushed brass buckles, internal zip pocket, reinforced base feet, cotton twill lining.',
      materials: '100% Vegetable-Tanned Full-Grain Italian Calfskin; Solid Brass Hardware.',
      price: 520,
      discountPrice: 445,
      categoryId: 'cat-accessories',
      categoryName: 'Accessories',
      sizes: ['S', 'M', 'L'],
      colors: [
        { name: 'Matte Black', hex: '#161616' },
        { name: 'Espresso', hex: '#3D2B22' },
        { name: 'Chalk', hex: '#EFECE6' },
      ],
      stock: 14,
      images: [
        '/src/assets/images/product_leather_tote_1797426263129.jpg',
        'svg:tote-interior',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: false,
      bestSeller: true,
      trending: true,
      rating: 5.0,
      reviewCount: 1,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(3),
    },
    {
      id: 'prod-chelsea-boot',
      name: 'Espresso Goodyear-Welted Chelsea Boot',
      slug: 'espresso-goodyear-welted-chelsea-boot',
      description:
        'Sleek almond-toe ankle boots hand-lasted from burnished espresso calfskin and set on a weather-resistant commando lug sole.',
      details:
        '360-degree Goodyear welt construction for lifetime resoling, reinforced elastic side gussets, vegetable-tanned leather footbed.',
      materials: 'Upper: Full-Grain French Box Calf; Outsole: Vibram Storm Commando Rubber.',
      price: 390,
      discountPrice: null,
      categoryId: 'cat-footwear',
      categoryName: 'Footwear',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Espresso', hex: '#38251E' },
        { name: 'Black', hex: '#121212' },
      ],
      stock: 6,
      images: [
        '/src/assets/images/product_leather_chelsea_1797426262689.jpg',
        'svg:boot-profile',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: false,
      rating: 4.9,
      reviewCount: 1,
      createdAt: daysAgo(8),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-cashmere-trench',
      name: 'Ivory Double-Breasted Wool Trench',
      slug: 'ivory-double-breasted-wool-trench',
      description:
        'Longline double-breasted overcoat sculpted in brushed wool-cashmere with storm welt lapels and a clean belted waist.',
      details:
        'Full-length silhouette, adjustable cuff tabs, deep welt handwarmer pockets, back walking vent.',
      materials: '85% Virgin Wool, 15% Inner Mongolian Cashmere.',
      price: 590,
      discountPrice: 495,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ivory Cream', hex: '#F2EFE9' },
        { name: 'Camel', hex: '#B9936C' },
        { name: 'Obsidian', hex: '#171717' },
      ],
      stock: 11,
      images: ['svg:trench-coat', 'svg:wool-swatch'],
      featured: true,
      newArrival: true,
      bestSeller: false,
      trending: true,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-merino-knit',
      name: 'Fine-Gauge Merino Crewneck Knit',
      slug: 'fine-gauge-merino-crewneck-knit',
      description:
        'Ultra-fine 18-gauge Italian merino sweater engineered to layer seamlessly beneath tailored suiting or wear solo.',
      details:
        'Linked collar ribbing that holds shape, saddle shoulder seam, breathable thermoregulating yarn.',
      materials: '100% Extra-Fine Zegna Baruffa Merino Wool. Hand wash cold.',
      price: 185,
      discountPrice: null,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Jet Black', hex: '#141414' },
        { name: 'Oatmeal', hex: '#D8D1C5' },
        { name: 'Ash Gray', hex: '#737579' },
      ],
      stock: 32,
      images: ['svg:merino-knit', 'svg:wool-swatch'],
      featured: false,
      newArrival: true,
      bestSeller: true,
      trending: false,
      rating: 4.7,
      reviewCount: 0,
      createdAt: daysAgo(14),
      updatedAt: daysAgo(4),
    },
    {
      id: 'prod-pleated-trouser',
      name: 'High-Rise Tailored Pleated Trouser',
      slug: 'high-rise-tailored-pleated-trouser',
      description:
        'Relaxed wide-taper leg trousers cut with double front pleats and crisp center creases in fluid wool gabardine.',
      details:
        'Extended waist tab with concealed hook-and-bar closure, side-seam pockets, horn button back welt pockets.',
      materials: '100% High-Twist Tropical Wool Gabardine.',
      price: 245,
      discountPrice: 210,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Slate Charcoal', hex: '#37393E' },
        { name: 'Alabaster', hex: '#EFECE6' },
      ],
      stock: 19,
      images: ['svg:pleated-trouser', 'svg:wool-swatch'],
      featured: false,
      newArrival: false,
      bestSeller: true,
      trending: true,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(18),
      updatedAt: daysAgo(5),
    },
    {
      id: 'prod-poplin-shirt',
      name: 'Architectural Crisp Cotton Poplin Shirt',
      slug: 'architectural-crisp-cotton-poplin-shirt',
      description:
        'Long-staple Egyptian cotton poplin shirt featuring a concealed placket, structured collar, and mother-of-pearl cuff buttons.',
      details:
        'Single-needle 22-stitches-per-inch tailoring, box-pleat back yoke, curved shirttail hem.',
      materials: '100% Two-Fold Egyptian Giza Cotton Poplin.',
      price: 165,
      discountPrice: null,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Optic White', hex: '#FAFAFA' },
        { name: 'Stone Blue', hex: '#7A8D9E' },
        { name: 'Obsidian', hex: '#141414' },
      ],
      stock: 4,
      images: ['svg:poplin-shirt', 'svg:cotton-swatch'],
      featured: false,
      newArrival: true,
      bestSeller: false,
      trending: false,
      rating: 4.6,
      reviewCount: 0,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    ...createExtraCatalogProducts(daysAgo),
  ];

  const coupons: Coupon[] = [
    {
      id: 'coup-welcome',
      code: 'WELCOME15',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 100,
      expiryDate: '2027-12-31',
      active: true,
      usageCount: 18,
      createdAt: daysAgo(30),
    },
    {
      id: 'coup-atelier',
      code: 'ATELIER50',
      discountType: 'fixed',
      discountValue: 50,
      minOrderAmount: 250,
      expiryDate: '2027-12-31',
      active: true,
      usageCount: 9,
      createdAt: daysAgo(20),
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      productId: 'prod-silk-slip',
      userId: null,
      authorName: 'Claire Moreau',
      rating: 5,
      title: 'Effortless drape and heavyweight silk',
      comment:
        'The 22-momme satin hangs beautifully without clinging. True to size and the French seams feel genuinely couture.',
      verifiedPurchase: true,
      createdAt: daysAgo(6),
    },
    {
      id: 'rev-2',
      productId: 'prod-silk-slip',
      userId: null,
      authorName: 'Ananya Rao',
      rating: 5,
      title: 'Luminous finish for evening wear',
      comment:
        'Champagne Ivory has the subtlest warm sheen in daylight and candlelight alike.',
      verifiedPurchase: true,
      createdAt: daysAgo(3),
    },
    {
      id: 'rev-3',
      productId: 'prod-wool-blazer',
      userId: null,
      authorName: 'Marcus Vance',
      rating: 5,
      title: 'Sharp shoulders without stiffness',
      comment:
        'Wears comfortably over a fine merino knit all day. The charcoal weave has great depth.',
      verifiedPurchase: true,
      createdAt: daysAgo(5),
    },
    {
      id: 'rev-4',
      productId: 'prod-leather-tote',
      userId: null,
      authorName: 'Elena Rossi',
      rating: 5,
      title: 'Architectural structure that holds',
      comment:
        'Stands upright on its own even when carrying a 15-inch laptop and notebook. Leather grain is rich and matte.',
      verifiedPurchase: true,
      createdAt: daysAgo(7),
    },
    {
      id: 'rev-5',
      productId: 'prod-chelsea-boot',
      userId: null,
      authorName: 'Daniel Park',
      rating: 5,
      title: 'Zero break-in needed',
      comment:
        'Goodyear welt and Vibram sole feel solid on wet pavement while keeping a sleek tailored profile.',
      verifiedPurchase: true,
      createdAt: daysAgo(4),
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1001',
      orderNumber: 'MFW-1001',
      userId: null,
      customerName: 'Claire Moreau',
      customerEmail: 'claire.moreau@example.com',
      customerPhone: '+1 555-0142',
      shippingAddress: '412 Mercer Street, Suite 4B',
      city: 'New York',
      state: 'NY',
      pinCode: '10013',
      items: [
        {
          productId: 'prod-silk-slip',
          productName: 'Champagne Bias-Cut Silk Midi Dress',
          image: '/src/assets/images/product_silk_dress_1797426262870.jpg',
          size: 'M',
          color: 'Champagne Ivory',
          quantity: 1,
          unitPrice: 285,
        },
      ],
      subtotal: 285,
      discount: 42.75,
      couponCode: 'WELCOME15',
      shippingFee: 0,
      total: 242.25,
      paymentMethod: 'online',
      paymentStatus: 'paid',
      paymentReference: 'pay_mfw_918273',
      orderStatus: 'Delivered',
      statusHistory: [
        { status: 'Pending', note: 'Order placed online.', timestamp: daysAgo(9) },
        { status: 'Confirmed', note: 'Payment verified.', timestamp: daysAgo(9) },
        { status: 'Shipped', note: 'Dispatched from flagship atelier.', timestamp: daysAgo(7) },
        { status: 'Delivered', note: 'Signed at front desk.', timestamp: daysAgo(5) },
      ],
      createdAt: daysAgo(9),
      updatedAt: daysAgo(5),
    },
    {
      id: 'ord-1002',
      orderNumber: 'MFW-1002',
      userId: null,
      customerName: 'Marcus Vance',
      customerEmail: 'marcus.vance@example.com',
      customerPhone: '+1 555-0188',
      shippingAddress: '880 Abbot Kinney Blvd',
      city: 'Los Angeles',
      state: 'CA',
      pinCode: '90291',
      items: [
        {
          productId: 'prod-wool-blazer',
          productName: 'Charcoal Double-Faced Wool Blazer',
          image: '/src/assets/images/product_mens_blazer_1797426260922.jpg',
          size: 'L',
          color: 'Charcoal',
          quantity: 1,
          unitPrice: 460,
        },
        {
          productId: 'prod-chelsea-boot',
          productName: 'Espresso Goodyear-Welted Chelsea Boot',
          image: '/src/assets/images/product_leather_chelsea_1797426262689.jpg',
          size: 'L',
          color: 'Espresso',
          quantity: 1,
          unitPrice: 390,
        },
      ],
      subtotal: 850,
      discount: 50,
      couponCode: 'ATELIER50',
      shippingFee: 0,
      total: 800,
      paymentMethod: 'online',
      paymentStatus: 'paid',
      paymentReference: 'pay_mfw_847261',
      orderStatus: 'Shipped',
      statusHistory: [
        { status: 'Pending', note: 'Order received.', timestamp: daysAgo(4) },
        { status: 'Processing', note: 'Garment steamed and packed.', timestamp: daysAgo(3) },
        { status: 'Shipped', note: 'In transit with express courier.', timestamp: daysAgo(2) },
      ],
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      id: 'ord-1003',
      orderNumber: 'MFW-1003',
      userId: null,
      customerName: 'Elena Rossi',
      customerEmail: 'elena.rossi@example.com',
      customerPhone: '+1 555-0193',
      shippingAddress: '215 Oak Street',
      city: 'Chicago',
      state: 'IL',
      pinCode: '60611',
      items: [
        {
          productId: 'prod-leather-tote',
          productName: 'Atelier Structured Calfskin Tote',
          image: '/src/assets/images/product_leather_tote_1797426263129.jpg',
          size: 'M',
          color: 'Matte Black',
          quantity: 1,
          unitPrice: 445,
        },
      ],
      subtotal: 445,
      discount: 0,
      couponCode: null,
      shippingFee: 0,
      total: 445,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      paymentReference: null,
      orderStatus: 'Processing',
      statusHistory: [
        { status: 'Pending', note: 'Cash on Delivery order placed.', timestamp: daysAgo(2) },
        { status: 'Processing', note: 'Quality inspection complete.', timestamp: daysAgo(1) },
      ],
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ord-1004',
      orderNumber: 'MFW-1004',
      userId: null,
      customerName: 'Sophia Lin',
      customerEmail: 'sophia.lin@example.com',
      customerPhone: '+1 555-0117',
      shippingAddress: '902 Pine Avenue',
      city: 'Seattle',
      state: 'WA',
      pinCode: '98101',
      items: [
        {
          productId: 'prod-cashmere-trench',
          productName: 'Ivory Double-Breasted Wool Trench',
          image: 'svg:trench-coat',
          size: 'S',
          color: 'Ivory Cream',
          quantity: 1,
          unitPrice: 495,
        },
      ],
      subtotal: 495,
      discount: 0,
      couponCode: null,
      shippingFee: 0,
      total: 495,
      paymentMethod: 'online',
      paymentStatus: 'paid',
      paymentReference: 'pay_mfw_662910',
      orderStatus: 'Pending',
      statusHistory: [
        { status: 'Pending', note: 'Order confirmed awaiting dispatch.', timestamp: daysAgo(0) },
      ],
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];

  const settings: WebsiteSettings = {
    siteName: 'MY FASHION WORLD',
    tagline: 'Discover Your Style. Define Your World.',
    announcementText: 'Complimentary express shipping on orders over $250 — Use WELCOME15 for 15% off your first order.',
    logoText: 'MY FASHION WORLD',
    heroTitle: 'Sculpted Tailoring for the Modern Wardrobe',
    heroSubtitle:
      'Discover Your Style. Define Your World. Architectural silhouettes crafted in mulberry silk, virgin wool, and full-grain Italian leather.',
    heroImage: '/src/assets/images/product_silk_dress_1797426262870.jpg',
    heroCtaText: 'Explore Collection',
    showNewArrivals: true,
    showTrending: true,
    showFeaturedCollections: true,
    showSpecialOffers: true,
    contactEmail: 'concierge@myfashionworld.com',
    contactPhone: '+1 (800) 555-0199',
    contactAddress: '450 Mercer Street, SoHo, New York, NY 10013',
    freeShippingThreshold: 250,
    standardShippingFee: 18,
  };

  return {
    users: [],
    categories,
    products,
    orders,
    coupons,
    reviews,
    settings,
    newsletterSubscribers: [],
    paymentIntents: [],
    resetTokens: [],
    nextOrderSeq: 1005,
    catalogVersion: 3,
  };
}

function createExtraCatalogProducts(daysAgo: (d: number) => string): Product[] {
  return [
    {
      id: 'prod-cashmere-turtleneck',
      name: 'Ivory Ribbed Cashmere Turtleneck',
      slug: 'ivory-ribbed-cashmere-turtleneck',
      description:
        'Plush two-ply Inner Mongolian cashmere knitted in an architectural fisherman rib with a sculpted fold-over collar.',
      details:
        'Dropped shoulder seam, deep ribbed cuffs and hem, breathable mid-weight winter gauge.',
      materials: '100% Grade-A Inner Mongolian Cashmere (7-Gauge). Hand wash cold or dry clean.',
      price: 295,
      discountPrice: 245,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ivory', hex: '#F3EFE6' },
        { name: 'Heather Oat', hex: '#D8D1C5' },
        { name: 'Obsidian', hex: '#141414' },
      ],
      stock: 22,
      images: [
        '/src/assets/images/product_cashmere_turtleneck_1797426806963.jpg',
        'svg:wool-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-camel-overcoat',
      name: 'Camel Double-Breasted Wool Overcoat',
      slug: 'camel-double-breasted-wool-overcoat',
      description:
        'Full-length tailored overcoat in brushed Italian virgin wool with structured peak lapels and horn button closure.',
      details:
        'Six-button double-breasted front, flapped welt pockets, center back vent, full Bemberg cupro lining.',
      materials: '90% Virgin Merino Wool, 10% Cashmere; Lining: 100% Cupro.',
      price: 640,
      discountPrice: 545,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Warm Camel', hex: '#BA9263' },
        { name: 'Charcoal', hex: '#2B2D30' },
      ],
      stock: 14,
      images: [
        '/src/assets/images/product_camel_overcoat_1797426806911.jpg',
        'svg:wool-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: false,
      trending: true,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-silk-skirt',
      name: 'Obsidian Bias-Cut Silk Midi Skirt',
      slug: 'obsidian-bias-cut-silk-midi-skirt',
      description:
        'Fluid A-line midi skirt cut on the bias from lustrous heavyweight mulberry silk satin with an invisible elasticated waist.',
      details:
        'Pull-on tailored waistband, French-seamed side panels, graceful ankle-skimming flare.',
      materials: '100% Grade-6A Mulberry Silk Satin (22 Momme). Dry clean only.',
      price: 230,
      discountPrice: null,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Obsidian Black', hex: '#141414' },
        { name: 'Champagne Ivory', hex: '#EDE6D6' },
      ],
      stock: 17,
      images: [
        '/src/assets/images/product_silk_skirt_1797426806896.jpg',
        'svg:silk-swatch',
      ],
      featured: false,
      newArrival: true,
      bestSeller: false,
      trending: true,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-leather-belt',
      name: 'Italian Bridle Leather Dress Belt',
      slug: 'italian-bridle-leather-dress-belt',
      description:
        'Hand-burnished full-grain Italian bridle leather belt finished with a solid brushed palladium rectangular buckle.',
      details:
        '30mm tailored width designed for suiting and high-rise trousers, five beveled sizing holes, tonal edge stitching.',
      materials: '100% Vegetable-Tanned Tuscan Bridle Leather; Brushed Brass Buckle.',
      price: 145,
      discountPrice: null,
      categoryId: 'cat-accessories',
      categoryName: 'Accessories',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Matte Black', hex: '#161616' },
        { name: 'Espresso', hex: '#3D2B22' },
      ],
      stock: 28,
      images: [
        '/src/assets/images/product_leather_belt_1797426805642.jpg',
        'svg:leather-swatch',
      ],
      featured: false,
      newArrival: true,
      bestSeller: true,
      trending: false,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-court-sneaker',
      name: 'Nappa Leather Minimalist Court Sneaker',
      slug: 'nappa-leather-minimalist-court-sneaker',
      description:
        'Low-top architectural court sneakers handcrafted in Marche, Italy from supple optic white nappa leather with tonal suede heel tab.',
      details:
        'Calfskin-lined interior, removable cushioned anatomical footbed, sidewall-stitched Margom rubber cup sole.',
      materials: 'Upper: Full-Grain Italian Nappa Calfskin; Outsole: Natural Margom Rubber.',
      price: 280,
      discountPrice: 240,
      categoryId: 'cat-footwear',
      categoryName: 'Footwear',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Optic White', hex: '#FAFAFA' },
        { name: 'Chalk / Suede', hex: '#E8E3D9' },
      ],
      stock: 16,
      images: [
        '/src/assets/images/product_court_sneaker_1797426807314.jpg',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-wool-scarf',
      name: 'Oversized Oatmeal Cashmere-Wool Scarf',
      slug: 'oversized-oatmeal-cashmere-wool-scarf',
      description:
        'Generously proportioned brushed twill wrap woven in Scotland from fine merino wool and cashmere with hand-twisted fringe.',
      details:
        'Dimensions: 200cm × 70cm, soft brushed nap, raw twisted eyelash fringe edges.',
      materials: '70% Extra-Fine Merino Wool, 30% Cashmere.',
      price: 160,
      discountPrice: null,
      categoryId: 'cat-accessories',
      categoryName: 'Accessories',
      sizes: ['M'],
      colors: [
        { name: 'Heather Oatmeal', hex: '#DDD5C7' },
        { name: 'Slate Gray', hex: '#6E7278' },
      ],
      stock: 25,
      images: [
        '/src/assets/images/product_wool_scarf_1797426807351.jpg',
        'svg:wool-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: false,
      trending: false,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-suede-loafer',
      name: 'Sand Suede Hand-Stitched Penny Loafer',
      slug: 'sand-suede-hand-stitched-penny-loafer',
      description:
        'Unlined Italian calf suede penny loafers featuring a hand-sewn apron toe and supple Blake-stitched leather sole.',
      details:
        'Soft collapsible heel counter, full vegetable-tanned leather insole, stacked heel with rubber dovetail tip.',
      materials: 'Upper: Water-Repellent Tuscan Calf Suede; Outsole: Oak-Bark Tanned Leather.',
      price: 330,
      discountPrice: 275,
      categoryId: 'cat-footwear',
      categoryName: 'Footwear',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Warm Sand', hex: '#D1C2AA' },
        { name: 'Espresso Suede', hex: '#4B362C' },
      ],
      stock: 15,
      images: [
        '/src/assets/images/product_suede_loafer_1797427036044.jpg',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-leather-slingback',
      name: 'Nappa Leather Pointed Slingback Heel',
      slug: 'nappa-leather-pointed-slingback-heel',
      description:
        'Architectural pointed-toe slingback pumps crafted from buttery black Italian nappa leather atop a sculpted 45mm kitten heel.',
      details:
        'Adjustable micro-buckle heel strap, cushioned kidskin footbed, sleek leather outsole.',
      materials: 'Upper: 100% Italian Lamb Nappa; Lining & Footbed: Kidskin Leather.',
      price: 310,
      discountPrice: null,
      categoryId: 'cat-footwear',
      categoryName: 'Footwear',
      sizes: ['S', 'M', 'L'],
      colors: [
        { name: 'Matte Black', hex: '#141414' },
        { name: 'Champagne', hex: '#E6DCC8' },
      ],
      stock: 12,
      images: [
        '/src/assets/images/product_leather_slingback_1797427032640.jpg',
        'svg:leather-swatch',
      ],
      featured: false,
      newArrival: true,
      bestSeller: false,
      trending: true,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-combat-boot',
      name: 'Pebbled Calfskin Storm-Welt Lace Boot',
      slug: 'pebbled-calfskin-storm-welt-lace-boot',
      description:
        'All-weather lace-up ankle boots built from textured matte black pebbled calfskin with speed-hook lacing and Vibram lug sole.',
      details:
        '360-degree storm-welt construction, gusseted tongue, pull tab, shock-absorbing Vibram outsole.',
      materials: 'Upper: Full-Grain Pebbled Calfskin; Outsole: Vibram Commando Lug.',
      price: 425,
      discountPrice: 365,
      categoryId: 'cat-footwear',
      categoryName: 'Footwear',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [{ name: 'Matte Black', hex: '#141414' }],
      stock: 10,
      images: [
        '/src/assets/images/product_combat_boot_1797427034378.jpg',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: false,
      rating: 5.0,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-linen-suit',
      name: 'Oatmeal Belgian Linen Relaxed Suit',
      slug: 'oatmeal-belgian-linen-relaxed-suit',
      description:
        'Unstructured two-piece tailored suit woven from breathable Belgian flax linen with soft natural shoulders and pleated trousers.',
      details:
        'Two-button single-breasted jacket, patch pockets, corozo nut buttons, tapered mid-rise trousers.',
      materials: '100% Belgian Flax Linen; Partial Cotton Buggy Lining.',
      price: 540,
      discountPrice: 460,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Warm Oatmeal', hex: '#D4CBBC' },
        { name: 'Stone Gray', hex: '#7D8085' },
      ],
      stock: 13,
      images: [
        '/src/assets/images/product_linen_suit_1797427035509.jpg',
        'svg:cotton-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: false,
      trending: true,
      rating: 4.9,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-wool-cardigan',
      name: 'Charcoal Fine Merino Knit Cardigan',
      slug: 'charcoal-fine-merino-knit-cardigan',
      description:
        'Clean-lined V-neck cardigan knitted from extra-fine Italian merino wool with tonal horn buttons and ribbed trim.',
      details:
        'Tailored boxy silhouette, genuine horn buttons, double-knit placket for crisp drape.',
      materials: '100% Extra-Fine Italian Merino Wool.',
      price: 225,
      discountPrice: null,
      categoryId: 'cat-women',
      categoryName: "Women's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Charcoal', hex: '#34363A' },
        { name: 'Ivory', hex: '#F3EFE6' },
      ],
      stock: 20,
      images: [
        '/src/assets/images/product_wool_cardigan_1797427035896.jpg',
        'svg:wool-swatch',
      ],
      featured: false,
      newArrival: true,
      bestSeller: true,
      trending: false,
      rating: 4.8,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      id: 'prod-leather-jacket',
      name: 'Italian Lambskin Minimalist Zip Blouson',
      slug: 'italian-lambskin-minimalist-zip-blouson',
      description:
        'Cropped architectural blouson jacket crafted from drum-dyed matte black Italian lambskin with a brushed two-way Riri zipper.',
      details:
        'Pointed shirt collar, concealed welt side pockets, buttoned cuffs, satin-twill lining with internal pocket.',
      materials: '100% Full-Grain Italian Lambskin; Lining: 100% Viscose Twill.',
      price: 790,
      discountPrice: 685,
      categoryId: 'cat-men',
      categoryName: "Men's Fashion",
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [{ name: 'Matte Black', hex: '#141414' }],
      stock: 7,
      images: [
        '/src/assets/images/product_leather_jacket_1797427036096.jpg',
        'svg:leather-swatch',
      ],
      featured: true,
      newArrival: true,
      bestSeller: true,
      trending: true,
      rating: 5.0,
      reviewCount: 0,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];
}

let cachedStore: StoreDatabase | null = null;

export function getStore(): StoreDatabase {
  if (cachedStore) return cachedStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      cachedStore = JSON.parse(raw) as StoreDatabase;
      if ((cachedStore.catalogVersion ?? 1) < 3) {
        const now = new Date();
        const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
        const existingIds = new Set(cachedStore.products.map((p) => p.id));
        const additions = createExtraCatalogProducts(daysAgo).filter(
          (p) => !existingIds.has(p.id)
        );
        cachedStore.products = [...additions, ...cachedStore.products];
        cachedStore.catalogVersion = 3;
        saveStore(cachedStore);
      }
      return cachedStore;
    } catch {
      // Fallback to fresh initial store if corrupted
    }
  }
  cachedStore = createInitialData();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedStore = store;
}
