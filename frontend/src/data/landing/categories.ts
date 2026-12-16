import type { ProviderCategoryCard, VendorCard } from "@/data/types/landing";

/**
 * Shared presentation metadata for landing-page provider categories.
 *
 * The live API (`homeApi.getCategories()`) supplies the category name and
 * provider count. This module supplies the visual/marketing metadata for both
 * the editorial and modern landing pages, matched by a stable `key`.
 */
export type LandingCategory = {
  key: string;
  /** Lower-case labels/prefixes that should resolve to this category. */
  aliases: string[];
  editorialName: string;
  modernName: string;
  tagline: string;
  /** Fallback count; the live `providerCount` always overrides it. */
  count: number;
  featured: string[];
  editorialAccent: string;
  editorialRule: string;
  modernIconName: VendorCard["iconName"];
  modernHue: string;
};

export const LANDING_CATEGORY_PRESENTATION: LandingCategory[] = [
  {
    key: "food",
    aliases: ["food & drink", "food", "drink", "restaurant"],
    editorialName: "Food & Drink",
    modernName: "Food & Drink",
    tagline: "Daily lunches, coffee runs, neighborhood kitchens.",
    count: 24,
    featured: ["Foody Café", "Mama Tinu Kitchen", "Brew & Bean"],
    editorialAccent: "text-print-red",
    editorialRule: "bg-print-red",
    modernIconName: "Coffee",
    modernHue: "from-print-red/15 to-print-orange/15",
  },
  {
    key: "auto",
    aliases: ["auto & wash", "auto", "car", "wash"],
    editorialName: "Auto & Wash",
    modernName: "Auto & Wash",
    tagline: "Car washes, monthly servicing, quick detailing.",
    count: 11,
    featured: ["Quick Wash", "Mr Zdb Motors", "Shine & Go"],
    editorialAccent: "text-print-orange",
    editorialRule: "bg-print-orange",
    modernIconName: "Car",
    modernHue: "from-print-orange/15 to-print-red/10",
  },
  {
    key: "beauty",
    aliases: ["beauty & spa", "beauty", "spa", "salon", "hair"],
    editorialName: "Beauty & Spa",
    modernName: "Beauty & Spa",
    tagline: "Cuts, braiding, facials, massages — pre-booked.",
    count: 18,
    featured: ["The Hair Studio", "Glow Spa", "Crown Braids"],
    editorialAccent: "text-print-green",
    editorialRule: "bg-print-green",
    modernIconName: "Scissors",
    modernHue: "from-print-green/15 to-print-orange/10",
  },
  {
    key: "groceries",
    aliases: ["groceries & essentials", "groceries", "grocery", "essentials"],
    editorialName: "Groceries & Essentials",
    modernName: "Groceries",
    tagline: "Bulk monthly buys from your trusted local shop.",
    count: 9,
    featured: ["Uncle B Mart", "Corner Grocers", "Fresh Daily"],
    editorialAccent: "text-print-red",
    editorialRule: "bg-print-red",
    modernIconName: "ShoppingBag",
    modernHue: "from-print-red/15 to-print-green/10",
  },
  {
    key: "coworking",
    aliases: ["co-working & cafés", "co-working", "coworking", "cafe", "café"],
    editorialName: "Co-working & Cafés",
    modernName: "Co-working",
    tagline: "Power, Wi-Fi, and a desk — paid by the visit.",
    count: 7,
    featured: ["Turi's Corner", "Plug Café", "Quiet Desk"],
    editorialAccent: "text-print-orange",
    editorialRule: "bg-print-orange",
    modernIconName: "Laptop",
    modernHue: "from-print-orange/15 to-print-green/10",
  },
  {
    key: "wellness",
    aliases: ["wellness & fitness", "wellness", "fitness", "gym"],
    editorialName: "Wellness & Fitness",
    modernName: "Wellness",
    tagline: "Gym sessions, yoga drop-ins, physio visits.",
    count: 6,
    featured: ["Iron Yard", "Stretch Studio", "Reset Physio"],
    editorialAccent: "text-print-green",
    editorialRule: "bg-print-green",
    modernIconName: "Dumbbell",
    modernHue: "from-print-green/15 to-print-red/10",
  },
];

const normalize = (value: string) => value.trim().toLowerCase();

/**
 * Resolve presentation metadata for a live category name.
 * Exact alias match first, then prefix match (e.g. "Food Court" -> food).
 */
export function findCategoryPresentation(categoryName: string): LandingCategory | undefined {
  const name = normalize(categoryName);
  if (!name) return undefined;
  return (
    LANDING_CATEGORY_PRESENTATION.find((c) => c.aliases.includes(name)) ??
    LANDING_CATEGORY_PRESENTATION.find((c) =>
      c.aliases.some((alias) => name.startsWith(alias.split(" ")[0])),
    )
  );
}

/** Visual-only fallback for unknown live categories (rotates the palette, no fake vendors). */
function genericPresentation(index: number): LandingCategory {
  const palette = LANDING_CATEGORY_PRESENTATION[index % LANDING_CATEGORY_PRESENTATION.length];
  return {
    ...palette,
    key: "other",
    aliases: [],
    tagline: "Prepaid bundles from trusted local vendors.",
    featured: [],
  };
}

export type LiveCategory = { name: string; providerCount?: number | null };

const resolve = (category: LiveCategory, index: number) =>
  findCategoryPresentation(category.name) ?? genericPresentation(index);

/** Map live API categories to editorial cards. Live name/count override fallback values. */
export function toEditorialCategoryCards(categories: LiveCategory[]): ProviderCategoryCard[] {
  return categories.map((category, index) => {
    const p = resolve(category, index);
    return {
      name: category.name,
      tagline: p.tagline,
      accent: p.editorialAccent,
      rule: p.editorialRule,
      count: category.providerCount ?? 0,
      featured: p.featured,
    };
  });
}

/** Map live API categories to modern vendor cards. Live name/count override fallback values. */
export function toModernVendorCards(categories: LiveCategory[]): VendorCard[] {
  return categories.map((category, index) => {
    const p = resolve(category, index);
    return {
      iconName: p.modernIconName,
      name: category.name,
      count: category.providerCount ?? 0,
      hue: p.modernHue,
    };
  });
}

/** Static editorial fallback cards (derived from the shared metadata). */
export const LANDING_PROVIDER_CATEGORIES: ProviderCategoryCard[] =
  LANDING_CATEGORY_PRESENTATION.map((c) => ({
    name: c.editorialName,
    tagline: c.tagline,
    accent: c.editorialAccent,
    rule: c.editorialRule,
    count: c.count,
    featured: c.featured,
  }));

/** Static modern fallback cards (derived from the shared metadata). */
export const MODERN_VENDORS: VendorCard[] = LANDING_CATEGORY_PRESENTATION.map((c) => ({
  iconName: c.modernIconName,
  name: c.modernName,
  count: c.count,
  hue: c.modernHue,
}));

/** Landing card pagination: five cards + a "Load more" slot, three more per click. */
export const LANDING_INITIAL_VISIBLE_COUNT = 5;
export const LANDING_LOAD_MORE_COUNT = 3;
