import { PolicyStatement, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import type { ILogGroup } from 'aws-cdk-lib/aws-logs';
import type { DatabaseCluster } from 'aws-cdk-lib/aws-rds';
import type { Construct } from 'constructs';

const DATA_API_ACTIONS = [
  'rds-data:BeginTransaction',
  'rds-data:CommitTransaction',
  'rds-data:ExecuteStatement',
  'rds-data:RollbackTransaction',
];

// Written out instead of using managed policies or grant helpers, which allow more: the Data API on
// this cluster, reading its secret, and writing to the function's own log group, whose ARN ends in
// the wildcard for its streams.
export function createApiRole(scope: Construct, database: DatabaseCluster, logGroup: ILogGroup): Role {
  const role = new Role(scope, 'ApiRole', { assumedBy: new ServicePrincipal('lambda.amazonaws.com') });
  const allow = (actions: string[], resource: string) =>
    role.addToPolicy(new PolicyStatement({ actions, resources: [resource] }));
  allow(DATA_API_ACTIONS, database.clusterArn);
  allow(['secretsmanager:GetSecretValue'], database.secret!.secretArn);
  allow(['logs:CreateLogStream', 'logs:PutLogEvents'], logGroup.logGroupArn);
  return role;
}
