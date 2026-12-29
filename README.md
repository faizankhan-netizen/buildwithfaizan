# Proof of Work

Public proof-of-work and offer site for Faizan Khan.

The page covers full-time roles and 7-day fixed-fee sprints, a browser-side RFP analyzer mapped to RFx Workbench, shipped work, and an inquiry form stored in Postgres when `DATABASE_URL` is set. Local development uses PGlite.

```bash
npm install
env -u DATABASE_URL npm run dev
```

Inquiry rows are written by `POST /api/inquiries`. There is no public endpoint that lists them.

## Outreach links

Send a company a tracked link with no per-link setup:

- Portfolio: `https://buildwithfaizan.in/go/allo`
- Resume: `https://buildwithfaizan.in/go/allo/resume`
- Channel: `https://buildwithfaizan.in/go/allo?via=linkedin` or `https://buildwithfaizan.in/go/allo/via/email`
- Project: `https://buildwithfaizan.in/go/allo/neev`, `/github`, `/bidplume`, `/rfx`, `/analyzer`
- Freelance lead: `https://buildwithfaizan.in/go/allo/freelance`
- Academic: `https://buildwithfaizan.in/go/allo/academic` or `/phd`
- Optional later subdomain: `https://go.buildwithfaizan.in/allo` and the same path variants

A real browser open redirects immediately to the portfolio homepage, or to the resume when a resume file or `RESUME_URL` is set. Link-preview bots, crawlers, `HEAD` requests, and prefetches still redirect and do not send Telegram alerts. Visitors who land on the portfolio from a tracked link can send one engagement summary; ordinary visitors are not tracked.

Set these in Vercel for production alerts:

- `TELEGRAM_BOT_TOKEN` — bot token used to send open alerts (`TELEGRAM_TOKEN` is also accepted)
- `DATABASE_URL` — already used by the inquiry form; open tracking reuses it
- `NOTION_TOKEN` — optional; updates Applications Tracker `Link Opens` and `Last Link Open` (`NOTION_API_KEY` is also accepted)
- `RESUME_URL` — optional resume link if the site has no `public/resume.pdf`
- `TELEGRAM_CHAT_ID` — optional; defaults to `717556367`
- `OUTREACH_HASH_SALT` — optional salt for visitor dedupe hashes
- `OUTREACH_GO_HOST` — optional extra host if the short subdomain is not `go.buildwithfaizan.in`
- `OUTREACH_API_KEY` — bearer secret for the read-only `GET /api/outreach-stats` endpoint used by Apps Script

Notion Applications Tracker needs `Link Opens` (number) and `Last Link Open` (date). Status, Contact, and Last Follow-Up are never overwritten. Share the database with the Notion integration.

`scripts/outreach-warm-leads.gs` can be added to the existing Apps Script project. Paste the same `OUTREACH_API_KEY` at the top of that file or in `CONFIG.OUTREACH_API_KEY`, then run `warmleadsSetup()` once. Use `warmleadsRegisterSlug("allo")` for links sent outside email. The script reads sent Gmail and the stats API; it does not write to Notion or Gmail.

Private stats: `https://buildwithfaizan.in/outreach`. Sign in with `OUTREACH_API_KEY`. The page is noindex. Use **Ignore my clicks on this browser** on a laptop or phone so those visits still redirect but are not recorded.

Telegram: send `/link Allo Innoware` from chat `717556367` to get email, LinkedIn, and resume links. Other bot updates still forward to Apps Script.

Raw IP addresses are not stored. Visitor dedupe uses a salted hash.
