/** Types for marketplace entities: offers, services, vouchers, subscriptions, providers. */

export type Offer = {
  price: number;
  id: string;
  provider: string;
  service: string;
  initials: string;
  tag: string;
  cat: string;
  hue: string;
};

export type Service = {
  _id: string;
  vendorBusinessId: string;

  name: string;
  slug: string;
  description?: string;

  category: string;
  tags: string[];

  image: string;
  gallery: string[];

  priceNaira: number;

  durationMinutes?: number;

  isActive: boolean;
  isFeatured: boolean;

  ratingAverage: number;
  ratingCount: number;
};

export type Voucher = {
  discount: string;
  title: string;
  price: number;
  tone: "red" | "orange" | "green";
  hue: string;
};

export type Sub = {
  id: string;
  vendor: string;
  auth: string;
  serv: string;
  status: "active" | "expired";
};

export type TopProvider = {
  id: string;
  provider: string;
  service: string;
};

export type ModernTopProvider = {
  id: string;
  name: string;
  tag: string;
  initials: string;
  hue: string;
};
export type V3TopProvider = ModernTopProvider;

export type ProviderCategory =
  | "Food"
  | "Auto"
  | "Cafe"
  | "Cinema"
  | "Groceries"
  | "Other";

export type Provider = {
  id: string;
  name: string;
  category: ProviderCategory;
  state: string;
  country: string;
  services: number;
  status: "active" | "paused";
};

export type VendorService = {
  id: string;
  category: string;
  name: string;
  description: string;
  priceNaira: number;
  durationMinutes?: number;
  active: boolean;
};
