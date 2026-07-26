# B1 → Mailchimp Sync

Standalone Vercel service that keeps a church's Mailchimp audience in sync with their B1 database using B1 webhooks.

## How it works

1. B1 fires a webhook on `person.created`, `person.updated`, or `person.destroyed`
2. This service verifies the webhook signature and pushes the change to Mailchimp
3. A `/api/sync/initial` endpoint does a one-time bulk push of all existing B1 people on setup day

## Env vars (per church deployment)

| Variable | Description |
|---|---|
| `B1_API_KEY` | Church's B1 content/API key (`cak_...`) |
| `B1_CHURCH_ID` | B1 churchId |
| `B1_WEBHOOK_SECRET` | Secret generated when registering the B1 webhook |
| `MAILCHIMP_API_KEY` | Mailchimp API key |
| `MAILCHIMP_AUDIENCE_ID` | Mailchimp List/Audience ID |
| `MAILCHIMP_SERVER_PREFIX` | e.g. `us14` (from Mailchimp API key suffix) |
| `CRON_SECRET` | Protects the initial sync endpoint |

## Endpoints

- `POST /api/webhook` — receives B1 person events
- `POST /api/sync/initial` — one-time bulk import (Bearer CRON_SECRET)

## What syncs

| B1 field | Mailchimp field |
|---|---|
| `name.first` | FNAME |
| `name.last` | LNAME |
| `contactInfo.email` | email_address |
| `campusId` → campus name | TAG |
| `membershipStatus` | MERGE field MSTATUS |

People with no email address are skipped.

`person.destroyed` → archives the Mailchimp subscriber (does not delete).

## Setup for a new church

1. Deploy to Vercel with the env vars above
2. Register B1 webhook: `POST /membership/webhooks` with events `person.created`, `person.updated`, `person.destroyed` pointing to `https://your-deploy.vercel.app/api/webhook`
3. Run initial sync: `curl -X POST https://your-deploy.vercel.app/api/sync/initial -H "Authorization: Bearer CRON_SECRET"`
4. Verify a few contacts appeared in Mailchimp
