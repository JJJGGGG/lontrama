import { RemovalPolicy, Validations } from 'aws-cdk-lib';
import { SecurityGroup, SubnetType, type Vpc } from 'aws-cdk-lib/aws-ec2';
import { ClusterInstance, Credentials, DatabaseCluster, DatabaseClusterEngine } from 'aws-cdk-lib/aws-rds';
import type { Construct } from 'constructs';
import * as settings from './constants.ts';

// Aurora writes its own instance log even with no log export. With PostgreSQL's defaults a failed
// statement lands there, and its error detail can quote values.
const QUIET_LOG_PARAMETERS = {
  log_statement: 'none',
  log_min_error_statement: 'panic',
  log_error_verbosity: 'terse',
  log_parameter_max_length_on_error: '0',
};

export function createDatabase(scope: Construct, vpc: Vpc): DatabaseCluster {
  // No inbound rule: nothing connects over the network, queries arrive through the Data API.
  const securityGroup = new SecurityGroup(scope, 'DatabaseSecurityGroup', { vpc, allowAllOutbound: false });
  const cluster = new DatabaseCluster(scope, 'Database', {
    engine: DatabaseClusterEngine.auroraPostgres({ version: settings.AURORA_VERSION }),
    writer: ClusterInstance.serverlessV2('writer', { publiclyAccessible: false }),
    serverlessV2MinCapacity: settings.AURORA_MIN_ACU,
    serverlessV2MaxCapacity: settings.AURORA_MAX_ACU,
    serverlessV2AutoPauseDuration: settings.AURORA_AUTO_PAUSE,
    vpc,
    vpcSubnets: { subnetType: SubnetType.PRIVATE_ISOLATED },
    securityGroups: [securityGroup],
    defaultDatabaseName: settings.DB_NAME,
    parameters: QUIET_LOG_PARAMETERS,
    enableDataApi: true,
    // The AWS-managed keys, for the storage and for the secret: no extra cost or KMS grant.
    storageEncrypted: true,
    // RDS creates the master password in Secrets Manager and rotates it; no rotation Lambda.
    credentials: Credentials.fromUsername(settings.DB_ADMIN_USER),
    manageMasterUserPassword: true,
    backup: { retention: settings.BACKUP_RETENTION },
    deletionProtection: true,
    removalPolicy: RemovalPolicy.SNAPSHOT,
  });
  acknowledgeFindings(cluster);
  return cluster;
}

function acknowledgeFindings(cluster: DatabaseCluster): void {
  Validations.of(cluster).acknowledge(
    {
      id: 'AwsSolutions-RDS6',
      reason: 'No IAM database authentication: the only way in is the Data API, which IAM already authorizes.',
    },
    {
      id: 'AwsSolutions-RDS11',
      reason: 'The default port is not reachable: isolated subnets and a security group with no inbound rule.',
    },
    {
      id: 'AwsSolutions-RDS16',
      reason: 'No PostgreSQL log export: database logs can carry statements and values, which must stay out of logs.',
    },
    {
      id: 'AwsSolutions-SMG4',
      reason: 'RDS manages this secret and rotates it itself.',
    },
  );
}
