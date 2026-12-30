/** Public address for links in share cards and the sitemap. Vercel sets its own variable. */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const repoUrl = "https://github.com/shubhwade/papertide";

export const contactEmail = "learnvestx@gmail.com";
