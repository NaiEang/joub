# Tasks

Tick a box in the same pull request that finishes it.

## Planning

- [x] Project setup, checks and tests
- [x] First database design (`apps/api/migrations/0001_start.sql`)
- [x] One locked message between two test users
- [ ] Everyone runs the app on their own laptop
- [ ] Cloudflare account, second login step, first live `/health`
- [ ] Finish the Figma screens

## Week 1: base

**Done when:** we can log in and post on the live app.

- [ ] Server: sign up with an invite, admin approval, login, roles, second login step
- [ ] Server: password hashing with Argon2id inside a Durable Object (free Workers allow only 10 ms)
- [ ] Encryption: keep private keys on the device with Electron `safeStorage`, upload public keys
- [ ] Encryption: safety code screen data
- [ ] App: login, feed, open channels
- [ ] Not assigned: shared PDFs in open channels
- [ ] Not assigned: report a post, and a list of reports for moderators

## Week 2: chat

**Done when:** the database shows no readable private text.

- [ ] Server: `Inbox` passes on locked messages and holds them until the student is online
- [ ] Server: store locked files in R2
- [ ] Encryption: replace the in-memory `store.ts` with an encrypted local database
- [ ] Encryption: lock files before upload (text, voice messages, video, PDFs)
- [ ] App: chat screens

## Week 3: calls

**Done when:** two laptops can make a checked call.

- [ ] Server: call setup, TURN relay, daily backup
- [ ] Encryption: one-to-one calls, call code, recovery key
- [ ] App: call screens, app lock, remote logout

## Week 4: proof

No new features.

- [ ] Run all six threat tests from the proposal
- [ ] Restore a backup, check security rules
- [ ] Report and demo

## Only if there is time

- [ ] Encrypted group channels
- [ ] Group voice rooms
