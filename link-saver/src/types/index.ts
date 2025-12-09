export type Platform = '1688' | 'alibaba' | 'taobao';
export type Currency = 'CNY' | 'USD';

export interface Product {
  id: string;
  url: string;
  platform: Platform;
  image: string;
  title: string;
  priceOriginal: number;
  currencyOriginal: Currency;
  priceBRL: number;
  storeName: string;
  salesCount: number;
  notes: string | null;
  categoryId: string | null;
  category?: Category | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
  products?: Product[];
}

export interface ScrapedProduct {
  url: string;
  platform: Platform;
  image: string;
  title: string;
  priceOriginal: number;
  currencyOriginal: Currency;
  storeName: string;
  salesCount: number;
}

export interface ExchangeRates {
  CNY: number;
  USD: number;
}
