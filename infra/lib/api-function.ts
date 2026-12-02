import { IgnoreMode } from 'aws-cdk-lib';
import { Platform } from 'aws-cdk-lib/aws-ecr-assets';
import { Architecture, DockerImageCode, DockerImageFunction } from 'aws-cdk-lib/aws-lambda';
import type { DatabaseCluster } from 'aws-cdk-lib/aws-rds';
import type { Construct } from 'constructs';
import { createApiRole } from './api-role.ts';
import { contextExcludes, DOCKERFILE } from './build-context.ts';
import * as settings from './constants.ts';
import { createLogGroup } from './logs.ts';

export interface ApiFunctionProps {
  database: DatabaseCluster;
  repoRoot: string;
}

function apiImage(repoRoot: string): DockerImageCode {
  return DockerImageCode.fromImageAsset(repoRoot, {
    file: DOCKERFILE,
    platform: Platform.LINUX_ARM64,
    exclude: contextExcludes(repoRoot),
    ignoreMode: IgnoreMode.DOCKER,
  });
}

function environment(database: DatabaseCluster): Record<string, string> {
  return {
    NODE_ENV: 'production',
    LOG_LEVEL: 'info',
    DB_DRIVER: 'data-api',
    DB_RESOURCE_ARN: database.clusterArn,
    DB_SECRET_ARN: database.secret!.secretArn,
    DB_NAME: settings.DB_NAME,
  };
}

// The API's container image, outside the VPC.
export function createApiFunction(scope: Construct, { database, repoRoot }: ApiFunctionProps): DockerImageFunction {
  const logGroup = createLogGroup(scope, 'ApiLogs');
  return new DockerImageFunction(scope, 'ApiFunction', {
    code: apiImage(repoRoot),
    architecture: Architecture.ARM_64,
    timeout: settings.API_TIMEOUT,
    memorySize: settings.API_MEMORY_MB,
    role: createApiRole(scope, database, logGroup),
    logGroup,
    environment: environment(database),
  });
}
