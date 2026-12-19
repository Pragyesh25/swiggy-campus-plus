# Campus+ · NIT Raipur

Smooth Operator · 19 December 2026 · Private competition prototype

Start with the sample student email. Choose **Get demo code**, **Use demo code 246810**, **Verify student** and **Explore Campus Local**. No website password, email delivery, real identity check, charge or order. This is a simulation for evaluating a proposed feature.

## Quick checks

- Stay at Hostel H1 at 8 pm. Select **Up to ₹100** for dal chawal at ₹93.75, two choices at ₹99 and a roll at ₹100. Change the delivery point to see the list recompute.
- Add a Chole Rice Bowl. Go to the cart, select **Add from another kitchen**, then add Veg Thali. The combined total is ₹255.75. Confirm to create two trackable tickets.
- Use **Orders** to cancel before pickup or to review food and delivery after arrival. For a partial refund, choose **Help & refunds**, **Report an issue**, select an issue and item, add a note and choose **Partial refund**. Use sample information only.
- In the same tab open **Dashboards → Customer care**. Reply, resolve a help case, or explain and approve or decline the refund. After approval, the simulated return completes in about four seconds. Open the student order again to see the activity. No real agent, bank or email is connected.
- Under **Merchant dashboard** see ticket sales and estimated payouts, toggle stock, and inspect feedback from this browser. **Swiggy operations** contains the separate ₹100 reference basket and ₹70 minimum check.
- Use **Demo controls** or Shift+D to change campus time and tracking speed, or reset the demo. Reset clears local orders, support, reviews, preferences and verification. Playback speed applies to future orders.

## Run from repository root

Use Node 24 and pnpm 11.25.0. With npm available, install the package manager once with `npm install -g pnpm@11.25.0`. Do not install the project with npm.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:3000. Stop the dev server before a production build. Run the following checks on a clean copy.

```sh
pnpm audit
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
node static.mjs
node verify-static.mjs
```

Use `pnpm start` after building to serve the production app. For the single-file offline version use `pnpm offline`. The static script builds it and emits the separate Vercel files in dist. Always regenerate the header file with the HTML.

## Repository map

- apps/web contains the original Next.js experience, session state, support desk and API routes.
- packages/pricing owns paise accounting, invoice rounding and eligibility. packages/finance contains the dashboard fixtures and internal stress calculation.
- packages/sim contains the menu, route fixtures, ticket lifecycle, support and reviews. packages/schemas validates incoming carts.
- packages/mcp contains the server-only read adapter. Server editions default to simulation. In **Swiggy operations → Check menu sources**, a result is marked by its actual source. The student catalogue stays separate.
- docs contains the release guide, calculation notes, checks and recording instructions.

## Demo boundaries

Data is scoped to this browser profile and origin. Use the same tab to switch roles. Cross-device synchronisation and secure role authentication are outside this simulation. This is unsuitable for real customer details, payments, complaint resolution or public operations. A device may clear browser storage, and file storage rules vary by browser. The demo retains the latest 40 kitchen tickets. Use a fresh profile for a clean session.

Only an authorised operator in an access-controlled environment should configure a server token. Keep DEMO_MODE=sim for evaluation. For approved testing use server-only DEMO_MODE=live and SWIGGY_MCP_TOKEN, or DEMO_MODE=replay with MCP_REPLAY_JSON containing approved sanitised records matching packages/mcp/src/index.ts. Never set these in public client variables or on an unrestricted judge site. Only search_restaurants and get_restaurant_menu are allowed. No real integration call was needed for this build. A live connection depends on current permissions, schemas and compatible results.

Food imagery is illustrative. Credits and licences are in the footer dialog and apps/web/components/photos.ts. The font licence is bundled in apps/web/public/font-license.txt and the HTML.
