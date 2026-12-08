# Keep TypeScript feature access consistent until a scheduled cancellation

Subscrio records a scheduled `cancellationDate`, but feature checks and usage metering can apply different default subscription-resolution rules. This Node.js/TypeScript sample compares those paths, selects an explicit rule for classroom access, then moves an injected clock to the cancellation instant to show how access changes.

The example uses a teaching product with a live-classroom toggle and a monthly lesson allowance. It demonstrates access decisions in Subscrio; it does not cancel a payment-provider contract or perform a lesson.

## Prerequisites

Node.js 24.11.1 and PostgreSQL 17. Copy .env.example to .env and replace the placeholders with your local development connection. The role needs CREATEDB permission. Never use a production connection.

Dependency: subscrio 0.5.0, pinned in the project and lock file.

## Run

```shell
cp .env.example .env
# Edit DATABASE_URL in .env.
npm ci

npm test
```


## Expected output

```text
Default classroom check: false
Lesson accepted before cancellation: true
Lessons consumed: 1
Explicit classroom check: true
Classroom at cancellation: false
Accounting access at cancellation: false
New lesson after cancellation: rejected
PASS: PairClass behavior verified.
```

With the explicit classroom policy, both the classroom check and the lesson meter allow use before the scheduled cancellation. At that instant, both access results are false and a new usage report is rejected. `hasAccess` describes eligibility; it is not a count of remaining lessons.

## Reruns and responsibilities

Every run creates a uniquely named disposable database. Cleanup checks the generated name and drops only that database after the client closes. Run the same command again to repeat the checks without catalog collisions. Assertions terminate the process on an incorrect result.

The sample demonstrates Subscrio's feature and usage access decisions. Creating a billing cycle or subscription does not collect payment. Your application remains responsible for payment-provider updates and for performing any protected work after an access check succeeds.
