# Deploying to AWS

The infrastructure is one CDK stack per environment (`infra/`), only `lontrama-dev` for now. Nothing has been deployed yet. Commands are in fish and run from the repo root.

## Prerequisites

- **The Jira card "Set up AWS budget alerts and cost kill switches" is done. It blocks the first deploy.** It covers AWS Organizations with a separate member account for Lontrama workloads, IAM Identity Center (SSO) with MFA, no root or long-lived access keys, a service control policy that allows only us-east-1, the budget alerts, the request-count and Aurora alarms and the kill switches. This stack creates none of those.
- An SSO profile for the **workload member account**, called `lontrama-dev` here. `cdk bootstrap` and every deploy run in that account, never in the management account.
- Node 24, Docker with buildx, AWS CLI v2, and `npm install` done.
- There is no custom domain yet; it comes before the auth epic. The API answers on its `execute-api` address.

## First deploy

1. Log in, and select the profile and region for this shell:

   ```fish
   aws sso login --profile lontrama-dev
   set -x AWS_PROFILE lontrama-dev
   set -x AWS_REGION us-east-1
   ```

2. Check that the account shown is the workload member account:

   ```fish
   aws sts get-caller-identity
   ```

3. Check that the Aurora version in `infra/lib/constants.ts` (17.9) is offered:

   ```fish
   aws rds describe-db-engine-versions --engine aurora-postgresql --query "DBEngineVersions[?starts_with(EngineVersion, '17.')].EngineVersion"
   ```

4. Bootstrap CDK, once per account and region. Put the account id from step 2 in place of `ACCOUNT_ID`. Bootstrapping creates the asset bucket, the image repository and the roles CDK deploys with; by default CloudFormation's role there has administrator access.

   ```fish
   pushd infra
   npx cdk bootstrap aws://ACCOUNT_ID/us-east-1 --tags project=lontrama --tags env=dev
   popd
   ```

5. Optional: check that the image builds before deploying.

   ```fish
   docker buildx build --platform linux/arm64 --provenance=false -f apps/api/Dockerfile -t lontrama-api:arm64 --load .
   ```

6. Review the changes, then deploy:

   ```fish
   npm run diff -w @lontrama/infra
   npm run deploy -w @lontrama/infra
   ```

   Always deploy through `npm run deploy`. CDK builds `apps/api/Dockerfile` from the repo root for `linux/arm64`, pushes the image to the bootstrap repository in ECR, tagged by a hash of the build context, and points the function at it. The script sets `BUILDX_NO_DEFAULT_ATTESTATIONS=1`, because Lambda can reject an image that carries build attestations. The build needs no arm64 emulation.

7. Define a helper that reads a stack output; the next steps use it:

   ```fish
   function stack_output
       aws cloudformation describe-stacks --stack-name lontrama-dev --query "Stacks[0].Outputs[?OutputKey=='$argv[1]'].OutputValue" --output text
   end
   ```

8. Run the migrations from your machine. The script wakes the cluster, then runs Drizzle's Data API migrator over `apps/api/drizzle`. There are no migrations yet, so the first run only creates Drizzle's bookkeeping table.

   ```fish
   set -x DB_RESOURCE_ARN (stack_output DatabaseClusterArn)
   set -x DB_SECRET_ARN (stack_output DatabaseSecretArn)
   set -x DB_NAME (stack_output DatabaseName)
   npm run db:migrate:aws -w @lontrama/api
   ```

9. Check liveness through the API. It answers `200` and never touches the database:

   ```fish
   curl -i (stack_output ApiUrl)health
   ```

10. Check readiness by invoking the function directly. API Gateway doesn't route `/health/ready`, so that nobody on the internet can wake Aurora. Expect `"statusCode":200`; after a pause it takes about 15 s.

    ```fish
    aws lambda invoke --function-name (stack_output ApiFunctionName) --cli-binary-format raw-in-base64-out --payload file://apps/api/events/health-ready.json /tmp/lontrama-ready.json
    cat /tmp/lontrama-ready.json
    ```

Later deploys are steps 1, 2, 6, 7, then 8 if there are new migrations, and 9.

## Verify after the first deploy

The tests mock the Data API, so these are checked against the real cluster.

- [ ] **A cancelled statement did not run.** The db client retries on `DatabaseResumingException` because the API reference says the request "was cancelled" and to "try again". That the statement did not run is our reading, not an explicit guarantee. To check it, with the variables from step 8 set:

  ```fish
  function sql
      env AWS_MAX_ATTEMPTS=1 aws rds-data execute-statement --resource-arn $DB_RESOURCE_ARN --secret-arn $DB_SECRET_ARN --database $DB_NAME --sql $argv[1]
  end
  sql "create table resume_check (id int)"
  ```

  Leave the database idle until it pauses (more than 5 minutes), run `sql "insert into resume_check values (1)"` once and expect `DatabaseResumingException`. A minute later `sql "select count(*) from resume_check"` must return 0. Then `sql "drop table resume_check"`. If the count is 1, stop: the retry can apply a write twice and has to change.
- [ ] **Resume retry:** after the database has paused, step 10 still answers 200.
- [ ] **Resume after a long pause:** after more than a day idle, note how long it takes. Over 20 s means the first request fails and the next one succeeds.
- [ ] **Auto-pause:** the cluster's `ServerlessDatabaseCapacity` metric drops to 0 about 5 minutes after the last query.
- [ ] **Result shapes:** the first repository that reads a raw `db.execute()` result is checked on the Data API, because its shape differs from node-postgres.
- [ ] **`bytea` round trip:** write and read back ciphertext bytes, including zero bytes, through Drizzle, before the first feature stores ciphertext.
- [ ] **1 MiB limit:** a Data API response over 1 MiB fails, so every list query is paged and the largest page is tried.
- [ ] **Not reachable from the internet:** `curl -i (stack_output ApiUrl)health/ready` answers 404.
- [ ] **Database log settings:** the cluster parameter group shows `log_statement=none`, `log_min_error_statement=panic`, `log_error_verbosity=terse` and `log_parameter_max_length_on_error=0`.
- [ ] **Access logs:** they hold the request id, time, route, status and latency, and no IP.
- [ ] **Secret rotation:** after the first rotation (every 7 days by default), step 10 still answers 200.

## Cleaning up old images

Run steps 1, 2 and 7 first. CDK's asset repository keeps every image. After deploys, keep the last 3. `cdk gc` is not used: it still has to be switched on with `--unstable=gc` (checked on 2026-12-02), and it can't keep a number of images.

```fish
set repo cdk-hnb659fds-container-assets-(aws sts get-caller-identity --query Account --output text)-us-east-1
set running (string split @ (aws lambda get-function --function-name (stack_output ApiFunctionName) --query Code.ResolvedImageUri --output text))[2]
set old (aws ecr describe-images --repository-name $repo --query 'reverse(sort_by(imageDetails, &imagePushedAt))[3:].imageDigest' --output text | string split -n \t)
printf 'running: %s\n' $running
printf 'old: %s\n' $old
```

Read the list, then delete it. The image the function runs is skipped even if it is old, which happens after deploying an earlier version again.

```fish
if string match -q 'sha256:*' -- "$running"
    for digest in $old
        test "$digest" = "$running"; or aws ecr batch-delete-image --repository-name $repo --image-ids imageDigest=$digest
    end
else
    echo "The running image is unknown; nothing was deleted."
end
```

## Destroying the environment

Run steps 1, 2 and 7 first, and be sure the account is the right one. The database is protected from deletion. Turn that off first, or the destroy fails part way:

```fish
set cluster (string split : (stack_output DatabaseClusterArn))[-1]
aws rds modify-db-cluster --db-cluster-identifier $cluster --no-deletion-protection --apply-immediately
npm run destroy -w @lontrama/infra
```

If a destroy already failed on the cluster, run the same commands again. If you keep the environment after all, turn protection back on by hand, because a deploy doesn't undo a change made outside CloudFormation:

```fish
aws rds modify-db-cluster --db-cluster-identifier $cluster --deletion-protection --apply-immediately
aws rds describe-db-clusters --db-cluster-identifier $cluster --query 'DBClusters[0].DeletionProtection'
```

| What | After destroy |
|---|---|
| Final snapshot of the database | **Retained**, and billed until you delete it (`aws rds describe-db-cluster-snapshots --snapshot-type manual`) |
| Function and access logs | Deleted |
| Database secret | Deleted with the cluster, because RDS manages it. A restored snapshot gets a new one |
| CDK bootstrap resources, including the images | **Retained**: they belong to the `CDKToolkit` stack |

## Cost estimate

Rough monthly figures in USD, at us-east-1 list prices as understood on 2026-12-02, without free tiers. Several AWS price tables could not be read when this was written, so check them in the AWS pricing calculator.

Fixed, whatever the traffic:

| Item | Assumption | Per month |
|---|---|---|
| Secrets Manager secret | one, at 0.40 | 0.40 |
| CloudWatch alarms | none in this stack; the budget card's alarms at about 0.10 each | 0.10 per alarm |
| ECR storage | the last 3 images, under 1 GB in all, at 0.10 per GB | under 0.10 |
| Database storage | under 1 GB at 0.10 per GB | under 0.10 |
| Final snapshot, only after destroy | about 0.02 per GB; stays until deleted | cents for a small database |

By scenario. The first two include the fixed costs; the two worst cases come on top of them:

| Scenario | Assumption | About |
|---|---|---|
| Paused | no traffic | 1 |
| Light beta | database awake 2 hours a day at 0.5 ACU (0.12 per ACU-hour) | 5 |
| Worst case: external abuse | 3 requests/s all month on `GET /health`: API Gateway and Lambda (10; the comment on the throttle rounds it up to 12) and logs (3). It can't wake Aurora, and the request-count alarm in the Jira card "Set up AWS budget alerts and cost kill switches" stops it much earlier | **13** |
| Worst case: a bug of ours | Aurora awake all month at 1 ACU. The Aurora alarm in the same card catches it | **88** |

Both at once, with the fixed costs, would be about 102. A database that stays awake is far above the 20 USD budget, which is what the alarms and kill switches of the budget card are for; this stack creates none of them.
