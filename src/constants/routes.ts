export interface AppRoute {
  slug: string;
  label: string;
}

export const APP_ROUTES: readonly AppRoute[] = [
  { slug: "words", label: "words" },
  { slug: "stuff", label: "stuff" },
];

export const routes = APP_ROUTES.map((route) => route.slug);

export function withBase(base: string, slug = ""): string {
  const normalizedBase = base.replace(/\/$/, "");
  if (!slug) {
    return normalizedBase || "/";
  }
  const normalizedSlug = slug.replace(/^\//, "");
  return `${normalizedBase}/${normalizedSlug}`;
}
