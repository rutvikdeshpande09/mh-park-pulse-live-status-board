# MH Park Pulse

Live, neighbor-reported status for parks, courts, picnic pavilions and the splash pad in Mountain House, CA. Launching with Central Community Park.

Next.js, Tailwind and MongoDB.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # status, distance and freshness rules
npm run typecheck
npm run lint
```

## Go live with MongoDB Atlas

Without a database the app runs in **demo mode**: updates stay in one browser and nobody else sees them. To share the board:

1. Create a free M0 cluster at mongodb.com/atlas, in a US West region.
2. Under Database Access, add a user with only the `readWrite` role on the `mh_park_pulse` database.
3. Under Network Access, allow the addresses your server runs from. Vercel has no fixed address, so it needs `0.0.0.0/0`; use a long random password.
4. Copy `.env.example` to `.env.local` and set `MONGODB_URI`. When you deploy, set the same variable on the host.

Collections and indexes are created on first use. `MONGODB_URI` is a secret: don't commit it or paste it into chats.

## How it works

- The browser asks `/api/board` for changes every 5 seconds while the app is on screen.
- All writes go through `src/app/api/`, which validates input. The browser never touches the database.
- Limits: one report per amenity per device every 15 minutes, and 60 writes per network per hour.
- Two reports from separate networks remove an abusive note or rack name. You can also delete documents in Atlas.
- Paddle rack spots expire after 45 minutes. Reports are deleted after 30 days.
- No accounts. A random id sits in a cookie page scripts can't read, and network addresses are stored only as keyed hashes.

## Common changes

| To | Edit |
| --- | --- |
| Launch another park | `LAUNCHED` in `src/lib/parks.ts` |
| Change amenities or counts | `src/lib/parks.ts` |
| Change statuses or freshness rules | `src/lib/status.ts` |
| Change limits | `src/lib/store/types.ts`, `src/lib/server/http.ts` |

In demo mode, "Seed demo activity" in the footer adds sample data, and `/?previewTemp=96` shows the heat banner.

`npm run test:api` tests the API and writes data, so point it at a throwaway database; see `tests/api.test.ts`.

## Known limits

- The on-site badge trusts the phone's reported location, which can be faked.
- Before launching College Park, confirm its coordinates; see the comment in `parks.ts`.

Park locations © OpenStreetMap contributors (ODbL), via Overture Maps. Weather by Open-Meteo.
