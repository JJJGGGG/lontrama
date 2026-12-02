import { SubnetType, Vpc } from 'aws-cdk-lib/aws-ec2';
import { Validations } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

// Only the database lives in the VPC, in subnets with no route out. There is no NAT Gateway, and
// Lambda stays outside the VPC: it reaches the database through the RDS Data API.
export function createNetwork(scope: Construct): Vpc {
  const vpc = new Vpc(scope, 'Vpc', {
    maxAzs: 2,
    natGateways: 0,
    subnetConfiguration: [{ name: 'database', subnetType: SubnetType.PRIVATE_ISOLATED, cidrMask: 24 }],
  });
  Validations.of(vpc).acknowledge({
    id: 'AwsSolutions-VPC7',
    reason: 'No flow logs: the subnets have no route out, nothing but Aurora runs in them, and the logs would cost money.',
  });
  return vpc;
}
