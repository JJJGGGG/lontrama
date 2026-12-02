// npm run db:migrate:aws. Uses the AWS profile in AWS_PROFILE; the steps are in docs/deploy.md.
import { RDSDataClient } from '@aws-sdk/client-rds-data';
import { applyMigrations, migrationTarget } from './data-api-migration.mjs';

const target = migrationTarget(process.env);
// The only region the account allows.
await applyMigrations(new RDSDataClient({ region: 'us-east-1' }), target);
console.log('Migrations applied.');
