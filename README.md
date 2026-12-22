# AI Website Agency: Lead Desk (Phase 1)
Static dashboard. No server, no API keys, no build step.

## Run on Android
1. Upload all files to the repository root.
2. Settings > Pages > Deploy from a branch > main, /(root) > Save.
3. Open https://mrahmadking.github.io/ai-website-agency/ in Chrome, then menu > Add to Home screen.

## Data
Leads stay in this browser only (localStorage). Export CSV regularly as a backup.
Never commit lead CSVs: this repository is public.

## CSV columns
Only `name` is required: name, category, country, city, email, phone, website, status, evidence, source, doNotContact.
A status without evidence is imported as `unchecked`.

## Limits
Website checks are manual. No lead collection or email sending in Phase 1.

## Test
`node test.js`
