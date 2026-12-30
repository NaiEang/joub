# Joub

A private campus website for the ITC international program. Private messages are end-to-end encrypted, and files and calls will be too.

## Start (first time)

You need [Node.js 24](https://nodejs.org) (22.19 or newer also works) and Git.

```
npm install
npm run setup
```

`npm run setup` creates a database on your own laptop. You do not need a Cloudflare account yet.

## Run

Open two terminals:

```
npm run dev:api
```

```
npm run dev:web
```

Open http://localhost:5173 to see the campus screens. They show sample data from `apps/web/src/sample` until login and the API are ready.

Open http://localhost:5173/setup to check that the database, file storage and live chat work on your laptop.

## Before you push

```
npm run check
```

This checks types, runs the tests and builds everything. GitHub runs the same checks on every pull request.

## What is where

| Folder | What it holds | Role |
|---|---|---|
| `apps/api` | Cloudflare Workers API, database tables, live chat | Server and deployment |
| `packages/crypto` | Locks and unlocks messages, safety codes | Encryption and calls |
| `apps/web` | The website and its screens | App and testing |
| `packages/shared` | Data shapes the website and API both use | Everyone |

The work plan is in [docs/TASKS.md](docs/TASKS.md).

## Security rules

1. Private keys never leave the browser. The API only accepts the shapes in `packages/shared`.
2. Never load scripts, fonts or trackers from another website. `apps/web/public/_headers` blocks them.
3. Never write our own cryptography. Use `packages/crypto`.
4. Never commit secrets. Local ones go in `apps/api/.dev.vars`, live ones in `npx wrangler secret put NAME`.
5. Never edit a database migration that is already live. Add a new one.

## Put Joub on Cloudflare

The website and the API go live together, at one address. The live database `joub-db` and the file storage `joub-files` already exist.

Log in once with `npx wrangler login`, using the team's Cloudflare account.

When there is a new file in `apps/api/migrations`, update the live database first:

```
npm run db:migrate:live -w @joub/api
```

To publish, run this in the main folder:

```
npm run deploy
```

If Wrangler offers to change `wrangler.jsonc` or to use the live database for local work, answer **no**.

## Encryption

We use MLS (RFC 9420), an open standard for encrypted chat, through the `ts-mls` library. Signal's official library does not run in a browser.

Limits to write in the report:

- `ts-mls` has not had a formal security audit. Its version is fixed in `packages/crypto/package.json`. Update it on purpose and run the tests.
- A website sends its code again on every visit. Someone who takes over our server could send code that reads messages. An installed app has less of this risk.
- Old messages stay safe if a key is stolen later, but a stolen key can open new messages in that chat. Signal repairs this by itself. We do not yet.
- `packages/crypto` trusts the first key it sees for a person. Two people must compare safety codes to be sure nobody is in the middle.
