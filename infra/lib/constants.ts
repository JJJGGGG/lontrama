import { Duration } from 'aws-cdk-lib';
import { RetentionDays } from 'aws-cdk-lib/aws-logs';
import { AuroraPostgresEngineVersion } from 'aws-cdk-lib/aws-rds';

export const PROJECT = 'lontrama';
export const ENV_NAME = 'dev';
// The only region the account's service control policy allows.
export const REGION = 'us-east-1';

// The Data API needs 17.4 or later. Keep the major in step with apps/api/docker-compose.yml.
export const AURORA_VERSION = AuroraPostgresEngineVersion.VER_17_9;
export const DB_NAME = 'lontrama';
export const DB_ADMIN_USER = 'lontrama_admin';

// Cost against latency. At 0 ACU a paused cluster bills no compute, so a short pause saves money,
// but the first request after one waits about 15 s (30 s or more after a day paused).
export const AURORA_MIN_ACU = 0;
// Caps what the database can cost: about USD 88 a month if it never paused.
export const AURORA_MAX_ACU = 1;
// 300 s is the shortest pause delay Aurora allows.
export const AURORA_AUTO_PAUSE = Duration.seconds(300);

export const BACKUP_RETENTION = Duration.days(7);

// Under HTTP API's 30 s. It leaves 8 s of work after the db client's 20 s of resume retries
// (apps/api/src/db/data-api-retry.ts).
export const API_TIMEOUT = Duration.seconds(28);
export const API_MEMORY_MB = 512;

// Cost against capacity. Sustained all month, 3 requests/s costs about USD 12 at worst in API
// Gateway and Lambda, plus logs. The request-count alarm in the Jira card "Set up AWS budget alerts
// and cost kill switches", which blocks the first deploy, stops it much earlier; this stack creates
// no alarm. All callers share the limit, so one noisy client can get the others answered 429.
export const API_RATE_LIMIT = 3;
export const API_BURST_LIMIT = 10;

export const LOG_RETENTION = RetentionDays.TWO_WEEKS;
