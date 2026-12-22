// The auction game is public/auction.html, served at /auction-room. Older addresses redirect there.
module.exports={
 async redirects(){return['/auction.html','/auction','/auction-v2.html'].map(source=>({source,destination:'/auction-room',permanent:false}))},
 async rewrites(){return[{source:'/auction-room',destination:'/auction.html'}]}
};
