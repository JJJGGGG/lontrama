import type { RDSDataClient } from '@aws-sdk/client-rds-data';

export interface MigrationTarget {
  resourceArn: string;
  secretArn: string;
  database: string;
}

export const WAKE_DEADLINE_MS: number;
export function migrationTarget(env: Record<string, string | undefined>): MigrationTarget;
export function wake(client: RDSDataClient, target: MigrationTarget): Promise<void>;
export function applyMigrations(client: RDSDataClient, target: MigrationTarget): Promise<void>;
