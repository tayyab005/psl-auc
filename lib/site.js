// The public address, used for the sitemap, robots.txt and social links.
// Set NEXT_PUBLIC_SITE_URL for your own domain; on Vercel the production domain is used otherwise.
const vercel=process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl=(process.env.NEXT_PUBLIC_SITE_URL||(vercel?`https://${vercel}`:'https://www.pslfanzone.online')).replace(/\/$/,'');
