---
paths:
  - "infra/**"
  - "apps/api/Dockerfile*"
---
# Infrastructure

The CDK app in `infra/`. The project-wide decisions are in `project-decisions.md`, the deploy steps in `docs/deploy.md`. Who decided each item is marked: **user** or **Claude** (a choice of mine that the user has not reviewed one by one).

## Stack

- **Decision:** There is one stack per environment, only `dev` for now, in us-east-1, with every taggable resource tagged `project=lontrama` and `env=dev`. (user)
  - **Why:** The account's service control policy allows only us-east-1.
  - **Implications:**
    - Nothing in the stack may need another region.
    - The stack names no account, so no account id is in the repo and synth needs none.

- **Decision:** `cdk synth` runs offline, through `scripts/synth.mjs`. (user; the wrapper is Claude's)
  - **Why:** Synth and the tests run without AWS credentials.
  - **Implications:**
    - The wrapper drops every `AWS_*` and `CDK_*` variable, points the AWS config files at `/dev/null`, and turns off lookups, notices, version reporting and telemetry; `cdk.json` turns off the last three for the other commands too.
    - Claude Code settings deny reading `infra/cdk.out`, so templates are checked through `aws-cdk-lib/assertions`.

- **Decision:** cdk-nag (`AwsSolutions`) runs on every synth, and a finding is acknowledged only next to its resource, with a reason. (user)
  - **Why:** An unexplained finding should stop the build.
  - **Implications:**
    - Acknowledged now, by Claude: no VPC flow logs (nothing runs in the subnets but Aurora, and the logs cost money), no IAM database authentication (the only way in is the Data API), and no authorizer on `GET /health`, acknowledged per route.

## Database

- **Decision:** Aurora Serverless v2 PostgreSQL 17 with the Data API, in isolated subnets of a VPC without a NAT Gateway, scales from 0 to 1 ACU and pauses after 300 s idle. (user)
  - **Why:** It costs close to nothing while idle; the first request after a pause waits about 15 s.
  - **Implications:**
    - Minor version 17.9 is Claude's, the newest 17 in the CDK version used.

- **Decision:** Storage and secret use AWS-managed KMS keys, and RDS manages and rotates the master password. (user)
  - **Why:** No key cost, no extra grant for the function and no rotation Lambda.

- **Decision:** The cluster has deletion protection and leaves a final snapshot; log groups are deleted with the stack. (user)
  - **Why:** Data should survive a mistaken destroy; logs needn't.

- **Decision:** The database log is kept quiet through a cluster parameter group, and no log is exported. (Claude, from a security review)
  - **Why:** With PostgreSQL's defaults a failed statement and its values land in the instance log.
  - **Implications:**
    - Debugging a failed query can't rely on the database log.

- **Decision:** The VPC's default security group keeps AWS's default rules. (Claude)
  - **Why:** Nothing uses it and the subnets have no route out; restricting it makes CDK add a custom-resource Lambda and a role.

## API

- **Decision:** The API is the container image of `apps/api/Dockerfile` on arm64 Lambda, outside the VPC, with a 28 s timeout and 512 MB. (arm64, image and no VPC: user; 28 s: user's example; 512 MB: Claude)
  - **Why:** The timeout stays under HTTP API's 30 s and leaves 8 s after the 20 s of resume retries.
  - **Implications:**
    - CDK reads only a root `.dockerignore` by itself, so `lib/build-context.ts` passes it the lines of `apps/api/Dockerfile.dockerignore`; a new secret file name goes into that list and into `test/build-context.test.ts`.
    - The list has no `!` lines, because one that matches at any depth re-includes files from `infra/cdk.out`, which then copies itself into itself (Claude).
    - Deploys go through `npm run deploy`, which turns off build attestations (Claude).

- **Decision:** The function's role allows only the Data API on the cluster, reading its secret and writing its own logs, written out as statements. (user; leaving out `BatchExecuteStatement` is Claude's, from a security review)
  - **Why:** Least privilege; managed policies and grant helpers allow more.
  - **Implications:**
    - A batch statement needs that action added first.

- **Decision:** The HTTP API routes only `GET /health`, with no `$default` route, and `/health/ready` is reached only by invoking the function directly. (user)
  - **Why:** Nobody on the internet can wake Aurora.
  - **Implications:**
    - Every new public route is added in `lib/http-api.ts`.

- **Decision:** The stage throttle is 3 requests a second with a burst of 10. (user)
  - **Why:** It caps what sustained traffic can cost in API Gateway and Lambda at an estimated USD 10 to 12 a month, plus logs.
  - **Implications:**
    - All callers share it, so one noisy client can get the others answered 429.
    - The request-count alarm and the kill switches are in the Jira card "Set up AWS budget alerts and cost kill switches", which blocks the first deploy; this stack has none.

- **Decision:** Access logs hold the request id, time, route key, status and latency, with no IP; both log groups keep 14 days. (14 days: user; leaving out the IP: Claude, agreed by the user)
  - **Why:** Logs carry no personal data.

## Images

- **Decision:** Old images in CDK's asset repository are removed by hand, keeping the last 3. (user)
  - **Why:** `cdk gc` was to be used only if stable, and it still needs `--unstable=gc` (checked on 2026-12-02).
