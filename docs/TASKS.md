# Tasks

Tick a box in the same pull request that finishes it.

## Planning

- [x] Project setup, checks and tests
- [x] First database design (`apps/api/migrations/0001_start.sql`)
- [x] One locked message between two test users
- [ ] Everyone runs the app on their own laptop
- [ ] Cloudflare account, second login step, first live `/api/health`
- [ ] Finish the Figma screens

## Week 1: base

**Done when:** we can log in and post on the live app.

- [ ] Server: sign up with an invite, admin approval, login, roles, second login step
- [ ] Server: password hashing with Argon2id inside a Durable Object (free Workers allow only 10 ms)
- [ ] Encryption: keep private keys in IndexedDB, locked with a key made from the app-lock password (Argon2id); upload public keys. A WebCrypto key saved in the browser is not enough, because it can be copied with the browser profile
- [ ] Encryption: safety code screen data
- [x] App: sidebar, feed, class channel and private chat screens with sample data
- [ ] App: login and join screens
- [ ] App: connect the feed and open channels to the API
- [ ] Not assigned: shared PDFs in open channels
- [ ] Not assigned: report a post, and a list of reports for moderators

## Week 2: chat

**Done when:** the database shows no readable private text.

- [ ] Server: `Inbox` passes on locked messages and holds them until the student is online
- [ ] Server: store locked files in R2
- [ ] Encryption: save chats in the same locked IndexedDB, and stop two open tabs from using one chat at the same time
- [ ] Encryption: lock files before upload (text, voice messages, video, PDFs)
- [ ] Encryption: change the chat keys regularly (MLS updates)
- [ ] App: connect the private chat screens to real messages

## Week 3: calls

**Done when:** two browsers on two laptops can make a checked call.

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
