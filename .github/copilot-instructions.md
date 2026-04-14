# Dubai Bakery - Management System

## Quick Start

```bash
npm install
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- **Next.js 16** (App Router, Server Actions)
- **Prisma 6** with SQLite
- **TypeScript**
- **Tailwind CSS**

## Architecture

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Dashboard
│   ├── vendors/           # Vendor CRUD
│   ├── raw-materials/     # Raw material management
│   ├── products/          # Finished products + recipe (BOM)
│   ├── purchases/         # Buy raw materials from suppliers
│   ├── sales/             # Sell products to customers
│   ├── stock-adjustments/ # Manual stock corrections
│   ├── expenses/          # Worker expense tracking
│   ├── ledger/            # Full double-entry ledger
│   └── reports/           # Reports with CSV export
├── components/            # Shared React components
└── lib/                   # Utilities (prisma client, formatters)
```

Each route folder contains:

- `page.tsx` - Server component that fetches data
- `actions.ts` - Server actions for mutations
- `*Client.tsx` - Client component with UI and interactivity

## Features

1. **Vendor Management** - CRUD for suppliers/customers
2. **Raw Materials** - Inventory tracking with low-stock alerts
3. **Finished Products** - Products with recipe/BOM (estimated raw materials)
4. **Purchases** - Buy raw materials, auto-updates stock & ledger
5. **Sales** - Sell products, auto-deducts raw materials via recipe
6. **Stock Adjustments** - Manual stock corrections with reasons
7. **Worker Expenses** - Track salary, bonus, overtime, etc.
8. **Ledger** - Full debit/credit ledger with vendor balances
9. **Reports** - Purchase, sale, and balance reports with CSV export

## Database

SQLite database at `prisma/dev.db`. Run migrations with:

```bash
npx prisma migrate dev
npx prisma studio  # Visual database browser
```
