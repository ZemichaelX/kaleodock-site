# Round 24: pricing, no trial, purchase flow, round 23 wallpapers

## The purchase flow, end to end (scripts/thanks-flow.mjs)

The flow runs on a local production build, without Paddle's servers (this environment can't
reach them, and it has no sandbox API key):

- A local Postgres with the licenses table (`node scripts/db-migrate.mjs`).
- A mock of the Paddle API (`GET /transactions/:id`, `GET /customers/:id`), Loops transactional
  and the installer download. `KD_TEST_PADDLE_API` and `KD_TEST_LOOPS_API` point the server at it;
  production builds ignore both.
- A stand-in for Paddle.js, served in place of `cdn.paddle.com`. `Checkout.open` records what the
  site asked for and answers with `checkout.completed`, as the overlay does.
- The `transaction.completed` webhook, signed with the test secret.

Build with `NEXT_PUBLIC_DOWNLOAD_URL=http://127.0.0.1:4011/download/KaleoDockSetup.exe`, start
`next start` with `DATABASE_URL`, `PADDLE_API_KEY` (any value), `PADDLE_WEBHOOK_SECRET`,
`LICENSE_KEY_SECRET`, `LICENSE_SIGNING_KEY`, `LOOPS_API_KEY`, `LOOPS_LICENSE_EMAIL_ID` and the two
`KD_TEST_*` variables, then:

    BASE=http://localhost:3411 DATABASE_URL=... SECRET=<webhook secret> KEY_SECRET=<base64> node scripts/thanks-flow.mjs

Result: `evidence/thanks-flow.txt` (32 checks, all pass).

## Probes

- `scripts/calchip-firstframes.js`: the hero dock's calendar chip on load, every frame, cache off,
  CPU 4x. Main vs this branch in `evidence/calendar-chip-first-frames.txt`.
- `../round-18-perf/firstframes.js` and `../round-18c-nav-scroll/scrollprobe.js` take
  `PATH_Q=/thanks?checkout=1` now (their home-page runs are unchanged). Results in
  `evidence/thanks-first-paint.txt` and `evidence/thanks-nav-scroll.txt`.
