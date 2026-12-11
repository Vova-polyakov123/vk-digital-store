/** Категория приходит из таблицы products в Supabase. */
export type Category = string;

export interface Product {
  id: string;
  title: string;
  category: Category;
  description: string;
  shortDescription: string;
  highlights: string[];
  price: number;
  oldPrice?: number;
  format: string;
  size: string;
  coverUrl: string;
  previewPages?: string[];
  fileUrl?: string;
  freePreviewUrl?: string;
  badge?: string;
  isActive: boolean;
  createdAt: number;
  sales: number;
  rating?: number;
  stockLeft?: number;
}

export interface Promo {
  code: string;
  discountPercent: number;
}

export interface Purchase {
  orderId: string;
  productId: string;
  title: string;
  format: string;
  coverUrl: string;
  amount: number;
  date: string;
  status: 'pending' | 'paid';
  downloadUrl?: string;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  text: string;
  rating: number;
  date: string;
}

export interface Viewer {
  id: number;
  isAdmin: boolean;
  demo: boolean;
  verified: boolean;
  invalid?: boolean;
}

export interface AdminStats {
  sales: number;
  revenue: number;
  averageCheck: number;
  pending: number;
  products: number;
  reviews: number;
  customers: number;
}

export interface AdminOrder extends Purchase {
  userId: number;
  token: string;
  transactionId?: string;
  promoCode?: string;
  createdAt: number;
  paidAt?: number;
}

export interface NotificationLogEntry {
  receivedAt: number;
  orderId?: string;
  transactionId?: string;
  amount?: number;
  status: string;
  message?: string;
}

export interface AdminData {
  stats: AdminStats;
  orders: AdminOrder[];
  referrals: Record<string, number>;
  notifications: NotificationLogEntry[];
  storage: 'kv' | 'file' | 'memory';
  persistent: boolean;
}

export interface SupportConfig {
  link: string;
  email: string;
  seller: string;
}

export interface StorePayload {
  mode: 'demo' | 'live';
  viewer: Viewer;
  appId: number;
  groupId: number;
  support: SupportConfig;
  products: Product[];
  promos: Promo[];
  reviews: Review[];
  purchases: Purchase[];
  referralCount: number;
  admin?: AdminData;
  serverTime: number;
}

export interface PaymentParams {
  amount: number;
  description: string;
  merchant_id: number;
  version: number;
  sign: string;
  data: {
    currency: 'RUB';
    merchant_data: string;
    merchant_sign: string;
    order_id: string;
    ts: number;
  };
}

export interface PaymentResponse {
  mode: 'demo' | 'live';
  orderId: string;
  amount: number;
  discountPercent: number;
  productTitle: string;
  description?: string;
  appId?: number;
  params?: PaymentParams;
}

export interface DemoPayResponse {
  ok: boolean;
  orderId: string;
  alreadyPaid: boolean;
  downloadUrl?: string;
}

export interface VkUser {
  id: number;
  name: string;
  photo: string;
}

export type ThemeMode = 'dark' | 'light';
