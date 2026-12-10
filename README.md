# OrderBlocks

Order-block analysis for NSE F&O stocks, with accounts, premium plans and an admin dashboard. It does not place orders.

```
npm install
cp .env.example .env    # then set ADMIN_EMAIL and ADMIN_PASSWORD
npm run make-admin
npm run dev     # http://localhost:3210
npm test        # engine tests
```

- `src/lib/engine.ts`: order blocks, liquidity levels, strength score
- `src/lib/prices.ts`: downloads candles (Yahoo Finance, unofficial, personal use only) and saves them
- `src/lib/feed.ts`: the scan
- `src/lib/universe.ts`: sectors. `npm run update-stocks` refreshes the F&O stock list
- `.env`: database path, admin login, business and contact details
- `src/content/`: guides and legal text
- `src/app/(site)/`: public pages. `src/app/app/`: dashboard. `src/app/admin/`: admin dashboard
- `data/app.db`: users, payments, reviews and settings. Back this file up. Set `DATABASE_PATH` to move it.
