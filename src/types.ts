export const PRODUCT_CATEGORIES = ['Нейросети', 'Продвижение ВК', 'Шаблоны'] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_ICONS = ['sparkles', 'bot', 'calendar', 'checklist', 'layout', 'rocket'] as const;

export type ProductIcon = (typeof PRODUCT_ICONS)[number];

export type ProductBadge = 'ХИТ' | 'НОВИНКА';

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  contents: string[];
  price: number;
  oldPrice: number;
  category: ProductCategory;
  badge?: ProductBadge;
  icon: ProductIcon;
  accent: string;
  fileUrl?: string;
  sortOrder: number;
}

export interface Purchase {
  productId: string;
  title: string;
  price: number;
  purchasedAt: string;
  fileUrl?: string;
}

export interface VKUser {
  id: number;
  firstName: string;
  lastName: string;
  photo: string;
}

export type TabId = 'store' | 'purchases' | 'help' | 'admin';

export type NoticeKind = 'success' | 'error' | 'info';

export interface Notice {
  id: number;
  kind: NoticeKind;
  text: string;
}

export interface MaterialsData {
  title: string;
  subtitle?: string;
  contents: string[];
  fileUrl?: string;
}
