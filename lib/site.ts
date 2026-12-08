export const REPO_URL = "https://github.com/klinrbch/klin";
export const X_URL = "https://x.com/klinrbch";

// The public address of the site. Set NEXT_PUBLIC_SITE_URL once the custom domain is connected.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
