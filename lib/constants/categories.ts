export interface CategoryConfig {
  slug: string;
  name: string;
  description: string;
}

export const AAAS_CATEGORIES: CategoryConfig[] = [
  {
    slug: "handbags",
    name: "Handbags",
    description: "Handmade crochet bags, from drawstring potlis to everyday totes.",
  },
  {
    slug: "keychains",
    name: "Keychains",
    description: "Delicate handcrafted floral, animal, and amigurumi charm keychains.",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Handmade hair clips, bows and other crochet accessories.",
  },
];

export function getCategoryBySlug(slug: string): CategoryConfig | undefined {
  const normalized = slug?.trim().toLowerCase();
  return AAAS_CATEGORIES.find(category => category.slug === normalized);
}

/**
 * Maps any category string or slug to the canonical category name ("Handbags", "Keychains", "Accessories").
 * Returns null if not matched.
 */
export function getCanonicalCategoryName(categoryOrSlug: string): string | null {
  if (!categoryOrSlug) return null;
  const clean = categoryOrSlug.trim().toLowerCase();
  for (const cat of AAAS_CATEGORIES) {
    if (cat.slug === clean || cat.name.toLowerCase() === clean) {
      return cat.name;
    }
  }
  return null;
}

/**
 * Maps a category name or slug to its URL slug ("handbags", "keychains", "accessories").
 * Defaults to "products" for unknown categories.
 */
export function getCategorySlug(categoryOrSlug: string): string {
  if (!categoryOrSlug) return "products";
  const clean = categoryOrSlug.trim().toLowerCase();
  for (const cat of AAAS_CATEGORIES) {
    if (cat.slug === clean || cat.name.toLowerCase() === clean) {
      return cat.slug;
    }
  }
  return "products";
}

/**
 * Returns the URL path for a given category.
 * If canonical, returns `/category/${slug}`.
 * Otherwise returns `/products`.
 */
export function getCategoryPath(categoryOrSlug: string): string {
  const slug = getCategorySlug(categoryOrSlug);
  return slug === "products" ? "/products" : `/category/${slug}`;
}

/**
 * Case-insensitive comparison between a product's stored category and a target category or slug.
 */
export function matchesCategory(
  productCategory: string | undefined | null,
  targetCategoryOrSlug: string
): boolean {
  const target = getCanonicalCategoryName(targetCategoryOrSlug);
  return !!productCategory && !!target && getCanonicalCategoryName(productCategory) === target;
}
