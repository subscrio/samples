# SvelteKit feature access with Subscrio

This example checks a customer feature in a server endpoint and a numeric allowance in a form action. It uses SvelteKit 3, Svelte 5, Node.js and Subscrio 0.5.0. The signed demo cookie and in-memory reports are for local demonstration only.

## Run the HTTP checks

Install Node.js 22.12 or later, then run:

```sh
npm ci
npm run check
npm run build
node scripts/http-test.mjs
```

The HTTP test explicitly uses a fake feature reader, signed test cookies and an in-memory store. It covers missing or forged sessions, denied and allowed export, a simulated customer override, lookup failure and the report limit.

## Connect an existing development database

Set DATABASE_URL to an existing PostgreSQL development database with the Subscrio schema installed. Install the schema through the SDK's documented installation procedure if needed. Choose a new SAMPLE_KEY_PREFIX for each seed run. The seed creates a product, features, plans, customers and subscriptions under that prefix. It stops if its product already exists.

```sh
export DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/EXISTING_DEV_DATABASE'
export SAMPLE_KEY_PREFIX='sveltekit-guide'
export DEMO_SESSION_SECRET='replace-with-at-least-32-random-characters'
node scripts/seed.mjs
npm run dev
```

In another shell with the same DEMO_SESSION_SECRET, generate a short-lived local test token and send it as a cookie:

```sh
TOKEN=$(node scripts/token.mjs pilot)
curl -i --cookie "demo_session=$TOKEN" http://localhost:5173/api/export
curl -i --cookie "demo_session=$TOKEN" http://localhost:5173/
curl -i --cookie "demo_session=$TOKEN" -H 'Origin: http://localhost:5173' -d 'name=Weekly' 'http://localhost:5173/?/save'
```

On Windows PowerShell set the same environment variables with $env:NAME and assign the token using $token = node scripts/token.mjs pilot. Use curl.exe for the requests.

The pilot starts on the starter plan with a feature override and a two-report limit. The starter has no export access. Team has export and five slots. The sample does not collect payments, authenticate real users, or create actual export files. Replace the demo cookie with your verified session and membership lookup. Check resource ownership separately. Use durable, atomic count-and-insert operations for quotas across instances. Configure the deployment adapter for your hosting platform.
