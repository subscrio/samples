# Prevent concurrent requests from exceeding a usage quota in TypeScript

Subscrio controls which application features each customer can use. This runnable example tests its atomic usage write when two requests compete for the last unit of an hourly allowance.

MatchPulse is a fictional sports-data API with 100 requests per UTC hour. The test seeds 99 accepted requests, shows that two advisory reads both allow one more request, and then starts two distinct usage writes concurrently. Exactly one must succeed. The winner is deliberately unspecified.

## Run in an existing development database

Use Node.js 24 and an existing PostgreSQL 17 development database. The sample pins Subscrio 0.5.0. It never creates, drops or replaces a database. Each run uses unique catalog keys and retains its demo records; the final output prints the prefix for identification. Do not use a production connection.

```shell
git clone https://github.com/subscrio/samples.git
cd samples/examples/concurrent-usage-quotas-typescript
cp .env.example .env
# Set DATABASE_URL to your existing development database.
npm ci
npm test
```

The database must have a compatible Subscrio schema. `INSTALL_SCHEMA=false` is the default. For a development database you are authorized to initialize or migrate, set `INSTALL_SCHEMA=true` to use the package's schema installer. This affects the existing Subscrio schema, so follow your team's normal migration process first. The hosted CI job installs into its existing disposable service database and runs the test twice.

## Checks

- Both reads see one remaining unit and leave consumption at 99.
- Concurrent writes with different keys produce one success and one `UsageLimitExceededError`.
- Consumption ends at 100 with zero remaining; a third distinct operation is denied.
- Replaying the winning key returns its original snapshot and does not increment consumption.
- At the next UTC hour, a fresh read shows zero consumed. Replaying the old key returns its old snapshot without using the new hour. A new operation consumes one unit.
- An expired subscription cannot use another unit despite remaining allowance.

The test exits nonzero if an assertion fails and ends with `PASS: MatchPulse concurrency and retry checks.` on success. Repeated runs use new catalog keys in the same database.

## Application responsibilities

The example verifies database usage admission. It does not call a sports-data provider or test multiple operating-system processes. `Promise.allSettled` starts two pending requests using a connection pool; either request may win. This is a regression check, not a benchmark or exhaustive concurrency proof.

Authenticate the customer before using its key. Derive idempotency keys from a durable operation identity and reuse the same key only for the same request. A returned snapshot does not tell you whether this invocation was a replay. Your application still needs a durable job/result record to avoid executing external work again after a retry. Keep quota admission, provider execution, and failure recovery explicit.
