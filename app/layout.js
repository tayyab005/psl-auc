import './globals.css';
export const metadata={metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000'),title:'PSL 12 Mock Auction 2027',description:'Run a PSL franchise in a mock auction: retentions, direct signings, purses and squads for all 8 teams.'};
export default function L({children}){return<html lang="en"><head>
<link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;600;700&display=swap" rel="stylesheet"/>
</head><body><nav><a className="logo" href="/">PSL 12</a><a href="/">Home</a><a href="/auction.html">Play auction</a><a href="/teams">Teams</a><a href="/players">Players</a><a href="/retention-tracker">Retention tracker</a></nav><main>{children}</main></body></html>}
