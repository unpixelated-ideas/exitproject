# Scheduled real voting

The real service is `https://exit-project-voting.cloaks-chimps-6e.workers.dev`.
It uses the separate `exit-project-votes` D1 database, bound as `DB`, with a
production environment marker. The test Worker and database are separate.

The manifest is generated from the application's 54 voting periods in
`America/New_York`. The January 1 and April 1 ballots open one second after
midnight Eastern, and each period closes at midnight Eastern seven calendar
days after its opening date. The cutoff is exclusive, so the full preceding
second is eligible. The final cutoff is January 3, 2028 at midnight Eastern.
The Worker validates each period independently during overlaps. Exact retries
can recover an earlier receipt after closing.

The API validates all station/exit IDs and complete number permutations. A
unique period/browser-hash database constraint makes competing submissions
atomic. Browser UUIDs, retry IDs, and receipts persist in localStorage; the
server stores a period-specific browser hash, ballot, request ID, receipt and
submission timestamp. It stores no raw browser UUID, IP, email or fingerprint
in the ballot table. Cloudflare provider logs are separate. Clearing storage or using another browser can bypass the per-browser limit.
The Worker applies a per-IP burst limit and requires a valid single-use Turnstile
token before inserting a new ballot. Exact retries can recover saved receipts
without reusing a consumed token. The application does not log or store IPs
or verification tokens. Cloudflare processes IPs and browser signals for abuse
prevention.

## Build and check

Install the application's dependencies first. From the repository root:

    cd application
    pnpm exec tsx ../voting-api/production/build-manifest.ts
    cd ..
    node voting-api/production/bundle.mjs
    node --test voting-api/production/*.test.mjs

The bundle is `deploy-worker.mjs`. Deploy it only to `exit-project-voting`, with
`DB` bound only to `exit-project-votes`. Apply `schema.sql` only to this database.
The hostname and database marker checks reject accidental cross-environment
connections. Preview hostnames cannot accept real ballots.

## Configure production protection

Create a Managed Turnstile widget for `unpixelated-ideas.github.io` with
pre-clearance disabled. Set the public site key in the GitHub Actions repository
variable `VITE_TURNSTILE_SITE_KEY`. Set the matching private key as the
`TURNSTILE_SECRET` secret on the production Worker.

Add this to the existing production Wrangler configuration using Wrangler
4.36.0 or later. Keep its existing `DB` binding, Worker name, and host settings.
Choose a different account-unique namespace ID if this one is already in use.

```toml
[[ratelimits]]
name = "VOTE_LIMITER"
namespace_id = "1001"

[ratelimits.simple]
limit = 10
period = 60
```

Deploy the rebuilt Worker and Pages site together before voting opens. Missing
protection bindings fail closed for new votes. After deployment, check that the
production Worker health endpoint and run the read-only deployment verifier.

`verify-deployment.mjs` checks health, CORS, the open periods against the release manifest, and test environment isolation. It sends only read-only requests.

`ui-check-server.mjs` serves a copy of the production build on local port 5175,
redirecting its API URLs to an in-memory Worker/database. For the QA build,
run `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA pnpm build` in
`application`. The test widget produces a dummy token and the QA server mocks
Siteverify. It never contacts the real voting API. Set `/tmp/exit-project-ui-clock.json` to a JSON object with `clock` as an
ISO timestamp and optional `fail: true` for outage checks. This QA service must
never be deployed. Stop it after testing.

## Verification

Automated checks cover all period boundaries, manifest membership, invalid
ballots, concurrent requests, duplicate rejection, retry recovery after closing,
wrong environment, oversized requests and database failures. Application tests
cover persistent browser/retry IDs, storage failures, real/test separation and
server-clock validation. Browser QA covered all 37 opening choices, outage
recovery, acceptance, receipt restoration after reload, locked receipt editing,
and the April weekly/special switch.

On November 24, 2026 the real database contained zero submissions. Live health
returned ready and the API rejected a pre-opening ballot with `period_closed`.
