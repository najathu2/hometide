# Hometide · home planner

A shared web app (installable PWA) for a household: a weekly meal plan, a recipe box, a grocery list that builds itself from the week's meals (merged, grouped by aisle), a cleaning schedule by room (daily, weekly and monthly tasks, only today's shown), a simple chore chart, and "15 minutes today". Everyone signs in on their own device and edits the same home.

Built from the Seatwell codebase (React + Vite + Tailwind, Dexie offline-first, Supabase sync through `wedding_rows`). It shares the Vowday/Seatwell Supabase project: everything uses product `hometide` (`access_codes.product`, `weddings.product`, `my_wedding(p)`, `create_wedding(p)`, `redeem_code(code)`), so a Hometide code never opens the other apps.

- `npm run dev` · `npm run build` · `npm run check` · `npm test`
- Deploy: Vercel project `hometide`, connected to this repo (every push to `main` deploys) → https://hometide-app.vercel.app
