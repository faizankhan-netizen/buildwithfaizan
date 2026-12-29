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
- Optional later subdomain: `https://go.buildwithfaizan.in/allo` and `https://go.buildwithfaizan.in/allo/resume`

A real browser open redirects immediately to the portfolio homepage, or to the resume when a resume file or `RESUME_URL` is set. Link-preview bots, crawlers, `HEAD` requests, and prefetches still redirect and do not send Telegram alerts.

Set these in Vercel for production alerts:

- `TELEGRAM_BOT_TOKEN` — bot token used to send open alerts (`TELEGRAM_TOKEN` is also accepted)
- `DATABASE_URL` — already used by the inquiry form; open tracking reuses it
- `RESUME_URL` — optional resume link if the site has no `public/resume.pdf`
- `TELEGRAM_CHAT_ID` — optional; defaults to `717556367`
- `OUTREACH_HASH_SALT` — optional salt for visitor dedupe hashes
- `OUTREACH_GO_HOST` — optional extra host if the short subdomain is not `go.buildwithfaizan.in`

Raw IP addresses are not stored. Visitor dedupe uses a salted hash.
