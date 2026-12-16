/** Types for static landing-page content (editorial + modern). */

export type LandingNavLink = { label: string; href: string };

export type LandingStep = {
  no: string;
  title: string;
  body: string;
  accent: string;
  rule: string;
};

export type Step = {
  iconName: "Wallet" | "Mail" | "Zap";
  title: string;
  body: string;
};

export type Faq = { q: string; a: string };

export type ProviderCategoryCard = {
  name: string;
  tagline: string;
  accent: string;
  rule: string;
  count: number;
  featured: string[];
};

export type VendorCard = {
  iconName: "Coffee" | "Car" | "Scissors" | "ShoppingBag" | "Laptop" | "Dumbbell";
  name: string;
  count: number;
  hue: string;
};

export type AppCategory = {
  name: string;
  iconName: "UtensilsCrossed" | "Car" | "Coffee" | "Film" | "ShoppingCart" | "Sparkles";
};
