// The production domain is still a placeholder (SITE_URL in content/placeholders.ts).
// Set NEXT_PUBLIC_SITE_URL at build time; absolute URLs in metadata, the sitemap and robots use it.
export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

export const absolute = (path: string) => new URL(path, siteUrl).toString();
