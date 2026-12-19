# Campus+ | Release testing

19 December 2026 · Smooth Operator · NIT Raipur

## Results

| Check | Result |
|---|---|
| Fresh installation | Passed with Node 24.24.0, pnpm 11.25.0 and a frozen lockfile across seven workspace projects |
| Dependency audit | Zero known advisories returned by pnpm audit for the tested dependency graph. The captured audit result is included in docs. |
| TypeScript, ESLint and Prettier | Passed separately, including all six application and package type checks |
| Production build | Next.js 15.5.29 compiled and generated the production routes. Local production server tested. |
| Automated unit and integration tests | 63 passed in seven suites |
| Browser tests | 13 passed in Chromium, including two axe smoke checks |
| Static deployment smoke | Passed over local HTTP with the supplied Vercel headers. Verified no HTTP challenge, multi-kitchen confirmation, page reload, care navigation and no browser console errors during this path. |
| Offline delivery | Passed file-based tests with browser networking disabled. The standalone page and static index are identical. |
| Walkthrough | Captioned, silent 1440 × 810 MP4. Uses 26 captured application states and a final hold. |

## What was exercised

- Matched the 19 December blueprint pricing fixtures, minimum and fee rounding boundaries. Reconciled totals to settlement, platform revenue and taxes for 22,501 food amounts from ₹75.00 through ₹300.00 in one-paisa steps.
- Tested the 20 standalone dishes at all quantities from 1 to 20, plus the breakfast-only ₹60 side and all seeded side entries at their assigned kitchens. Checked the 190 distinct pairs of mains for invoice grouping, fee allocation and payment conservation, including unavailable combinations. This is not exhaustive over all large carts.
- Verified per-kitchen tax rounding, route A through D examples, credit and markdown rules, commission sensitivity, eight portfolio scenarios, expired quotes, altered destinations, bad cart lines, stock and service windows.
- Tested combined checkout, confirmation and history at widths 320 and 768 offline, and 390 and 1440 on the server. Also checked the 375-pixel support flow online and offline. Automated checks cover selected overflow conditions. Browser tests include search, saved items, budget, location, student check, quantities, edit and confirm, incompatible checkout recovery, live stock changes within the demo, breakfast sides and AfterHours.
- Tested early cancellation, pickup cutoff, per-kitchen caps, partial and remaining refunds, invalid amounts, approval delay, refresh recovery, rejection, duplicate requests, help replies and resolution. Verified reviews become available after delivery, ratings can be edited without a second record and the merchant sees the updated food score. Example refund of ₹5.25 on a ₹93.75 ticket leaves ₹88.50 available.
- Axe checks covered verification, access, discovery, menu, checkout, order, merchant, operations, source view, support form, care desk and rating dialog. These are targeted automated checks. Full assistive technology, physical devices, Safari and Firefox were not tested.
- Verified MCP allowlisting, schema validation, mock handshake and tool invocation, recorded response handling, credential-free fallback and separation from the ordering catalogue. No live Swiggy read was verified. No real account write, payment, refund, email or order was sent.

## Boundaries for the team

The application is a simulation. All roles operate in one browser profile. The customer care role is selectable to demonstrate decisions, with no identity or permissions backend. Only use fictitious information. Approved returns settle locally in about four seconds. Real payment reconciliation, chargebacks, refund tax adjustments, production authentication, multi-user support routing, inventory updates and merchant contracts require separate integration.

The source build and static deployment files were tested locally. GitHub Actions and Vercel were not run against a remote account. A clean audit reports the registry results for this lockfile at test time. It cannot guarantee freedom from vulnerabilities or future advisory changes. Recheck the audit before deployment.

## References

The source archive includes test code in packages and e2e, the shared financial logic, a deployment guide and a separate team financial appendix. The 19 December revised Master Blueprint, especially pages 8, 10–13, 17, 20–22, 26 and 28, supplied the acceptance criteria. Support and review flows reflect the additional user request. The original survey count in the video is the figure recorded on page 4.
