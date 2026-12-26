# Proof of Work

Public proof-of-work and offer site for Faizan Khan.

The page covers full-time roles and 7-day fixed-fee sprints, a browser-side RFP analyzer mapped to RFx Workbench, shipped work, and an inquiry form stored in Postgres when `DATABASE_URL` is set. Local development uses PGlite.

```bash
npm install
env -u DATABASE_URL npm run dev
```

Inquiry rows are written by `POST /api/inquiries`. There is no public endpoint that lists them.
