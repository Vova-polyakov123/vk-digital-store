// Общие типы данных магазина. Используются только на сервере,
// чтобы клиент не мог подменить цену, товар или статус покупки.

export type Category = 
  | 'Гайды'
  | 'Чек-листы'
  | 'Пресеты'
  | 'Шаблоны'
  | 'Аудио'
  | 'Видео'
  | 'Шаблоны сайтов'
  | 'Маркетинг'
  | 'Дизайн'
  | 'Бизнес-плани';

export const CATEGORIES: Category[] = [
  'Гайды',
  'Чек-листы',
  'Пресеты',
  'Шаблоны',
  'Аудио',
  'Видео',
  'Шаблоны сайтов',
  'Маркетинг',
  'Дизайн',
  'Бизнес-плани',
];

export interface Product {
  id: string;
  title: string;
  category: Category;
  description: string;
  shortDescription: string;
  highlights: string[];
  price: number;
  format: string;
  size: string;
  coverUrl: string;
  /** Прямая ссылка на файл. Никогда не отдаётся покупателям напрямую. */
  fileUrl: string;
  badge?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface PublicProduct extends Omit<Product, 'fileUrl'> {
  /** Возвращается только администратору. */
  fileUrl?: string;
  sales: number;
}

export interface Promo {
  code: string;
  discountPercent: number;
  createdAt: number;
}

export type PurchaseStatus = 'pending' | 'paid';

export interface Purchase {
  orderId: string;
  userId: number;
  productId: string;
  /** Снимок данных товара на момент покупки. */
  title: string;
  format: string;
  coverUrl: string;
  /** Снимок защищённой ссылки на файл. Нужен, чтобы покупка пережила удаление товара. */
  fileUrl: string;
  amount: number;
  date: string;
  status: PurchaseStatus;
  token: string;
  refId?: number;
  promoCode?: string;
  discountPercent?: number;
  transactionId?: string;
  createdAt: number;
  paidAt?: number;
}

export interface PublicPurchase {
  orderId: string;
  productId: string;
  title: string;
  format: string;
  coverUrl: string;
  amount: number;
  date: string;
  status: PurchaseStatus;
  downloadUrl?: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: number;
  userName: string;
  text: string;
  rating: number;
  date: string;
  createdAt: number;
}

export interface PublicReview {
  id: string;
  productId: string;
  userName: string;
  text: string;
  rating: number;
  date: string;
}

export interface NotificationLogEntry {
  receivedAt: number;
  orderId?: string;
  transactionId?: string;
  amount?: number;
  status: string;
  message?: string;
}

export interface StoreDb {
  version: 1;
  seeded: boolean;
  products: Product[];
  promos: Promo[];
  purchases: Purchase[];
  reviews: Review[];
  referrals: Record<string, number>;
  notifications: NotificationLogEntry[];
  updatedAt: number;
}

export interface Viewer {
  id: number;
  isAdmin: boolean;
  demo: boolean;
  verified: boolean;
  invalid?: boolean;
}

export type StorageMode = 'kv' | 'file' | 'memory';

export interface SupportConfig {
  link: string;
  email: string;
  seller: string;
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

export interface AdminOrder extends PublicPurchase {
  userId: number;
  token: string;
  transactionId?: string;
  promoCode?: string;
  createdAt: number;
  paidAt?: number;
}

export interface AdminData {
  stats: AdminStats;
  orders: AdminOrder[];
  referrals: Record<string, number>;
  notifications: NotificationLogEntry[];
  storage: StorageMode;
  persistent: boolean;
}

export interface StorePayload {
  mode: 'demo' | 'live';
  viewer: Viewer;
  appId: number;
  groupId: number;
  support: SupportConfig;
  products: PublicProduct[];
  promos: Array<Pick<Promo, 'code' | 'discountPercent'>>;
  reviews: PublicReview[];
  purchases: PublicPurchase[];
  referralCount: number;
  admin?: AdminData;
  serverTime: number;
}
