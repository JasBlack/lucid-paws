# A world board for Lucid Paws

The game works without this. It never asks any server for anything until you switch it on. With this small server running and one line changed, a "World" tab appears on the boards page, with everybody's runs per level, and their ghosts can be raced.

It can not work inside a claude.ai artifact: pages there may not talk to other servers. You need the game on your own website.

## Switch it on (Cloudflare, the free plan is enough to start)

1. Install Node 20 or newer, then in this folder run `npx wrangler login`.
2. Make the database: `npx wrangler d1 create lucid-paws`. It prints a `database_id`. Paste that into `wrangler.toml`.
3. Make the tables: `npx wrangler d1 execute lucid-paws --remote --file=schema.sql`
4. Set two secrets, any long random text: `npx wrangler secret put SALT` and `npx wrangler secret put ADMIN`
5. In `wrangler.toml` set `ORIGINS` to the address of your website, for example `"https://paws.example.com"`.
6. `npx wrangler deploy`. It prints an address such as `https://lucid-paws-board.you.workers.dev`.
7. In `js/play/board.js` put that address in `SERVER = ''` and publish the game again.

To switch it off, make `SERVER` empty again.

## Or on any machine with Node

`node server/node.mjs 8788 runs.json` from the folder above. It needs no packages and keeps the runs in one file. Set `ORIGINS`, `SALT` and `ADMIN` as environment variables. Put it behind something that does https. Behind a proxy every visitor has the address of the proxy, so do the rate limiting there.

## What it answers

| | |
|---|---|
| `POST /runs` with `{ "code": "PURR-..." }` | checks the run and keeps it. Answers `{ id, place, total }` |
| `GET /runs?level=golden` | the best runs, without their ghosts. Also `week=2972`, `map=3` (Endless), `n=50` |
| `GET /runs/<id>` | one run with its ghost code |
| `DELETE /runs/<id>` with `Authorization: Bearer <ADMIN>` | takes a run off the board |

`week` is the number of the week since January 1970, as in `js/play/weekly.js`. A run of the weekly challenge goes on the board of that week, not on the board of the level.

## What is kept

The name typed in the game, cat, time or metres, score, day, and the ghost. No account, no cookie. The visitor's address is only used to count requests: as a salted fingerprint that changes every hour, thrown away soon after.

Names are cut to 14 letters and stripped of odd characters, but nobody reads them for you. If a rude one turns up, delete it.

## Cheating

A run is refused if it is faster than 60% of a clean run, moves faster than a cat can, does not start at the start, end at the goal and pass the route in between, has an impossible score, or is for another week. That stops nonsense. It does not stop a patient person who draws a believable line by hand. Only replaying the key presses on the server would, and this does not do that.

If a level's route changes, run `node tools/dev/routes.mjs` and deploy again.

## Try it

`node tools/dev/server-test.mjs` starts it on this machine and sends it real runs, bad runs and too many runs.
