# Joub

A private campus app for the ITC international program. Private messages, files and calls are end-to-end encrypted.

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
npm run dev:app
```

The app opens and shows whether the database, file storage and live chat work. Press **Lock and send** to try the encrypted test message.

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
| `apps/desktop` | Electron app and screens | App and testing |
| `packages/shared` | Data shapes the app and API both use | Everyone |

The work plan is in [docs/TASKS.md](docs/TASKS.md).

## Security rules

1. Private keys never leave the laptop. The API only accepts the shapes in `packages/shared`.
2. The screens cannot use Node.js. They ask the main process through `apps/desktop/src/bridge.ts`.
3. Never write our own cryptography. Use `packages/crypto`.
4. Never commit secrets. Local ones go in `apps/api/.dev.vars`, live ones in `npx wrangler secret put NAME`.
5. Never edit a database migration that is already live. Add a new one.

## Put the API on Cloudflare

One person does this once, inside `apps/api`:

```
npx wrangler login
npx wrangler d1 create joub-db
npx wrangler r2 bucket create joub-files
```

Copy the `database_id` it prints into `apps/api/wrangler.jsonc`, then:

```
npm run db:migrate:live
npm run deploy
```

Open the address it prints with `/health` at the end. To use the live API, set `JOUB_API_URL` to that address before `npm run dev:app`.

## Encryption library

We use Signal's `@signalapp/libsignal-client`.

- Signal does not support use outside its own apps, so its version is fixed in `package.json`. Update it on purpose and run the tests.
- Its license is AGPL-3.0. If we share the app with others, we must also share our source code under that license.
- `overrides` in the main `package.json` force patched versions of three of its dependencies.
