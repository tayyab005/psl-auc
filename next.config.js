// The auction game is public/auction.html, served at /auction-room. Older addresses redirect there.
module.exports={
 // large files that rarely change: keep for a week, then refresh quietly in the background
 async headers(){return['/models/:path*','/vendor/:path*','/home/:path*'].map(source=>({source,headers:[{key:'Cache-Control',value:'public, max-age=604800, stale-while-revalidate=2592000'}]}))},
 async redirects(){return['/auction.html','/auction','/auction-v2.html'].map(source=>({source,destination:'/auction-room',permanent:false}))},
 async rewrites(){return[{source:'/auction-room',destination:'/auction.html'}]}
};
