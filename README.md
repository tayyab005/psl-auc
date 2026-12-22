# PSL 12 Mock Auction
Run: `npm install && npm run dev`. Deploy: push to GitHub, import on Vercel (free). Set `NEXT_PUBLIC_SITE_URL` to your domain.
## Update players via Google Sheet
1. Create a Sheet with columns: Player, Country, Role, BasePrice, Category, Status, LastPSLPrice, Team2026, Overseas. Team2026 must match the team names exactly.
2. File > Share > Publish to web > choose the sheet > CSV. Copy the link.
3. In Vercel add env var `SHEET_CSV_URL` with that link and redeploy. Pages refresh from the Sheet every 60 seconds; if it fails they fall back to `data/players.json`.
## Auction game
`public/auction.html` is the full auction (rules, purse, retentions) as one file. It is served at `/auction-room`; `/auction.html` and `/auction` redirect there. It is linked from the nav and is untouched by the Sheet.
## Not built yet
Multiplayer (Supabase), player photos, country/U23 data, /squad-predictions, team Best XI pages.
