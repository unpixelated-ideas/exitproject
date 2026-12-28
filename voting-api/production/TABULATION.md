# Automated exit-number results

This release uses the existing Worker and D1 database. `build-manifest.ts` copies the established calendar, station IDs, exit IDs and full coordinate precision into `manifest.json`. The Worker cron runs every 15 minutes and scans closed periods independently. A missed or failed run is retried on the next invocation. The schedule is a polling interval, not a voting calendar.

The existing results schema supports this change without a migration. Do not run the scheduler against future periods or the test database. After closing, the result endpoint returns `202` until a station is finalized, then serves the stored result. Frontend station pages poll after closing and show the localized tallying message until results arrive. Archive station links already navigate to these pages.

## Option B (`greedy-geographic-v2`)

Each complete, valid ballot contributes one count to each chosen exit-number pair. Rank supported pairs by vote count, then highest latitude, highest longitude, lowest number and stable exit ID. Choose the first pair that leaves a complete numbering possible using distinct numbers and at least one vote per pair. Remove the winning exit and number and repeat. Earlier winners stay locked. Local establishment nominations have no effect.

For example, with exits A, B and C from north to south and ballots (1, 3, 2) and (3, 2, 1), A1 wins first. B2 would force C3, which has no votes. Skip B2 and award B3 and C2.

Any valid ballot supplies a possible initial matching. To test a candidate, temporarily reserve its number and try to move the displaced exit to the freed number, directly or through a chain of supported moves. This checks whether the remaining exits can all be matched at once. The starting ballot has no priority. Each accepted pair preserves a supported completion. Every previously successful v1 numbering therefore stays the same.

The result includes the ballot count, all pair counts, ordered assignments, tie information, algorithm version and timestamp. Each v2 round records higher-ranked infeasible candidates in `skipped`. Only feasible pairs participate in tie-breaking. The scheduler skips existing results. No ballots or a malformed stored ballot still prevent publication. Investigate any `incomplete_supported_assignment` failure under v2 as an unexpected inconsistency.

## Operations

`GET /admin/failures` and `POST /admin/retry?periodId=...` require `Authorization: Bearer <ADMIN_TOKEN>`. `POST /admin/correct` requires the same token and a JSON body with `periodId`, `stationId`, `expectedFinalizedAt` and a reason of at least 10 characters. It retabulates from stored ballots, requires the expected prior version and writes both the correction and complete previous/revised results to `tabulation_audit`. Keep this token in a secure operator environment, never in Pages or browser storage. Ordinary callers cannot invoke these routes. Review the D1 audit table after a correction.

Run `node --test voting-api/production/*.test.mjs` locally. The scheduled test uses an isolated in-memory SQLite database and a simulated clock to cover the first close, failed write, retry and repeat run. Rebuild the local Worker with `node voting-api/production/bundle.mjs`. Deployment requires separate approval.
