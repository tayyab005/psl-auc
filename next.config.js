// The auction game is public/auction.html, served at /auction-room. Older addresses redirect there.
// the game uses inline scripts and eval, so those stay allowed; outside sources are limited
const policy=["default-src 'self'","script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com","connect-src 'self' blob: https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'self'"].join('; ');
const security=Object.entries({'Content-Security-Policy':policy,'X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()'}).map(([key,value])=>({key,value}));
module.exports={
 poweredByHeader:false,
 // pages that refresh on the server need the news files too
 outputFileTracingIncludes:{'/*':['./data/**/*']},
 // large files that rarely change: keep for a week, then refresh quietly in the background
 async headers(){return[{source:'/:path*',headers:security},...['/models/:path*','/vendor/:path*','/home/:path*'].map(source=>({source,headers:[{key:'Cache-Control',value:'public, max-age=604800, stale-while-revalidate=2592000'}]}))]},
 async redirects(){return['/auction.html','/auction','/auction-v2.html'].map(source=>({source,destination:'/auction-room',permanent:false})).concat({source:'/news/australia-s-smith-retained-by-psl-franchise-multan-sultans-158b9',destination:'/news/steve-smith-signs-three-year-deal-with-multan-sultans-8f958',permanent:true})},
 async rewrites(){return[{source:'/auction-room',destination:'/auction.html'}]}
};
