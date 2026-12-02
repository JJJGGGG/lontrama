import { CfnOutput, Stack, type StackProps } from 'aws-cdk-lib';
import type { DatabaseCluster } from 'aws-cdk-lib/aws-rds';
import type { Construct } from 'constructs';
import { createApiFunction } from './api-function.ts';
import { DB_NAME } from './constants.ts';
import { createDatabase } from './database.ts';
import { createHttpApi } from './http-api.ts';
import { createNetwork } from './network.ts';

export interface LontramaStackProps extends StackProps {
  // The Docker build context of the API image.
  repoRoot: string;
}

// Everything one environment owns.
export class LontramaStack extends Stack {
  constructor(scope: Construct, id: string, props: LontramaStackProps) {
    super(scope, id, props);
    const database = createDatabase(this, createNetwork(this));
    const apiFunction = createApiFunction(this, { database, repoRoot: props.repoRoot });
    const stage = createHttpApi(this, apiFunction);

    this.output('ApiUrl', stage.url);
    this.output('ApiFunctionName', apiFunction.functionName);
    this.databaseOutputs(database);
  }

  // What the migration script needs.
  private databaseOutputs(database: DatabaseCluster): void {
    this.output('DatabaseClusterArn', database.clusterArn);
    this.output('DatabaseSecretArn', database.secret!.secretArn);
    this.output('DatabaseName', DB_NAME);
  }

  private output(name: string, value: string): void {
    new CfnOutput(this, name, { value });
  }
}
