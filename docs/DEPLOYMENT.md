# Campus+ | GitHub and Vercel

Use a fresh private repository and a new Vercel project. Leave the earlier repository and deployment untouched. The application has no website password, sign-in middleware or password environment variable. The sample student check is part of the product demonstration.

## Easiest route for judges

1. For a private submission you can send the MP4 or standalone HTML through the authorised competition channel. The HTML opens in Chrome or Edge and works offline. No upload to Vercel is necessary for that option.
2. For a review link, create a **new private GitHub repository**. To keep the actual demo off a public production domain, put only a harmless placeholder index.html on main, such as a page saying “Private review”. Keep that placeholder on main.
3. In Vercel, select **Add New → Project** and import this new repository. Use **Other** for Framework Preset, root **./**, the default output location and an empty Build Command. If necessary enable the Build Command override and leave it blank. No packages, secrets, Node version selection or install command are needed. Deploy the placeholder.
4. Use GitHub Desktop to clone the new repository. Choose **Current Branch → New Branch**, name it **judge-preview** and branch from main. Select **Repository → Show in Explorer**. Extract the small Vercel ZIP into this folder, replacing only the placeholder on judge-preview. The root should now contain index.html, vercel.json and .gitattributes. Never upload the ZIP or an extra enclosing folder. The .git folder is managed by GitHub Desktop.
5. Commit on **judge-preview** and click **Publish branch** or **Push origin**. Check in Vercel that the resulting deployment says **Preview**. Keep standard preview protection enabled. Do not merge this branch into main or promote this preview to production without the competition approval required for public sharing.
6. Open **Deployments → the new Preview → Share → Anyone with the link**. Copy the entire generated shareable URL, including the query string. A person who has this link can open it. Send it only through the permitted review channel. Revoke it after judging. Hobby accounts may have a one-link limit.
7. Open the exact URL in a signed-out incognito tab. It should show Campus+ Student access directly. Click **Get demo code → Use demo code 246810 → Verify student → Explore Campus Local**. If you see a Vercel sign-in page, check the shareable URL and project settings. Never put an access token in GitHub.
8. Verify ₹114.75 for Chole Rice Bowl at H1, then add Veg Thali for ₹255.75 combined. Test one simulated order and the support desk. If a private preview link is unavailable, use the offline file or the MP4.

A private repository alone does not secure a deployment. Anyone with a shareable link can forward it. A production domain can be public even with standard protection. The competition brief requires prior approval for public showcasing. A no-index header is only an indexing preference.

## Full Next.js edition

Use this for development or the server-only menu source check. The static edition has the same simulated student, merchant, care and operations flows without a backend. Do not mix both ZIPs in one project.

1. Extract the source ZIP and commit its contents at the root of a separate private repo. Check for package.json, pnpm-workspace.yaml, pnpm-lock.yaml, apps/web and packages at that level. Keep .github for CI. No node_modules, .next, .env.local or test-results should be uploaded.
2. For an authorised deployment, select the Next.js preset, use apps/web as the Vercel Root Directory, and allow files outside that directory during the build. Keep default Next.js output. Use Node 24.x, with pnpm 11.25.0 pinned by packageManager. Use the workspace lockfile.
3. The install command from apps/web is `cd ../.. && pnpm install --frozen-lockfile`. Build with `pnpm run build` from apps/web. If the build log selects a different pnpm version, use the pinned manager via Corepack where supported. Verify the selected pnpm version in the logs. The sample app defaults to sim with no variables. DEMO_MODE=sim is optional.
4. For private evaluation, keep production access restricted before uploading the full source or run locally and share the static Preview above. No live credentials are required. Check /api/health, open the homepage and try the ordering path in a clean session.
5. A failing CI run and a Vercel build are separate. Check the first error for the matching commit. Reproduce the README commands. Keep the lockfile and avoid forced audit fixes. The existing project needs no changes.

## Static troubleshooting

If the page is blank, restore index.html and vercel.json together from the same ZIP. Changing the embedded JavaScript without regenerating the content security policy blocks execution. For a 404 verify the repository root and the selected branch. For a stale screen try an incognito window and check the deployment commit. No developer account, OTP inbox, card number or real student email is needed by the reviewer.

## Official references

- [Vercel build and root directory settings](https://vercel.com/docs/builds/configure-a-build)
- [Deployment protection](https://vercel.com/docs/deployment-protection)
- [Creating and revoking shareable links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links)
