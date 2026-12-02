import { CfnOutput, Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import { DB_NAME } from './constants.ts';
import { createDatabase } from './database.ts';
import { createNetwork } from './network.ts';

// Everything one environment owns.
export class LontramaStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps) {
    super(scope, id, props);
    const database = createDatabase(this, createNetwork(this));

    new CfnOutput(this, 'DatabaseClusterArn', { value: database.clusterArn });
    new CfnOutput(this, 'DatabaseSecretArn', { value: database.secret!.secretArn });
    new CfnOutput(this, 'DatabaseName', { value: DB_NAME });
  }
}
