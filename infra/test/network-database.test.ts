import { Match } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { type Resource, resourcesOf, synthTemplate } from './helpers.ts';

const { stack, template } = synthTemplate();

// CloudFormation writes tags as a list for most resources and as a map for some, such as HTTP APIs.
function tagsOf(resource: Resource): unknown {
  const tags = resource.Properties?.Tags;
  if (!Array.isArray(tags)) return tags;
  return Object.fromEntries((tags as { Key: string; Value: string }[]).map(({ Key, Value }) => [Key, Value]));
}

describe('network', () => {
  it('has no NAT Gateway, internet gateway or elastic IP', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::InternetGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });

  it('opens nothing into the database security group', () => {
    template.resourceCountIs('AWS::EC2::SecurityGroupIngress', 0);
    template.hasResourceProperties('AWS::EC2::SecurityGroup', { SecurityGroupIngress: Match.absent() });
  });
});

describe('database', () => {
  it('is encrypted, has the Data API on and is protected from deletion', () => {
    template.hasResourceProperties('AWS::RDS::DBCluster', {
      Engine: 'aurora-postgresql',
      EngineVersion: Match.stringLikeRegexp('^17\\.'),
      StorageEncrypted: true,
      EnableHttpEndpoint: true,
      DeletionProtection: true,
      // The AWS-managed key.
      KmsKeyId: Match.absent(),
    });
    template.hasResource('AWS::RDS::DBCluster', { DeletionPolicy: 'Snapshot' });
  });

  it('is not public', () => {
    template.resourceCountIs('AWS::RDS::DBInstance', 1);
    template.hasResourceProperties('AWS::RDS::DBInstance', { PubliclyAccessible: false });
  });

  it('scales between 0 and 1 ACU and pauses after 5 minutes', () => {
    template.hasResourceProperties('AWS::RDS::DBCluster', {
      ServerlessV2ScalingConfiguration: { MinCapacity: 0, MaxCapacity: 1, SecondsUntilAutoPause: 300 },
    });
  });

  // Aurora writes its own instance log whatever is exported, so keep values out of it.
  it('keeps statements and values out of the database log', () => {
    template.hasResourceProperties('AWS::RDS::DBClusterParameterGroup', {
      Parameters: {
        log_statement: 'none',
        log_min_error_statement: 'panic',
        log_error_verbosity: 'terse',
        log_parameter_max_length_on_error: '0',
      },
    });
  });

  it('lets RDS manage the master password, and exports no logs', () => {
    template.hasResourceProperties('AWS::RDS::DBCluster', {
      ManageMasterUserPassword: true,
      MasterUserPassword: Match.absent(),
      EnableCloudwatchLogsExports: Match.absent(),
    });
    template.resourceCountIs('AWS::SecretsManager::Secret', 0);
  });
});

describe('stack', () => {
  it('stays in us-east-1', () => {
    expect(stack.region).toBe('us-east-1');
    const regions = JSON.stringify(template.toJSON()).match(/\b[a-z]{2}-(?:north|south|east|west|central)+-\d\b/g) ?? [];
    expect(regions.filter((region) => region !== 'us-east-1')).toEqual([]);
  });

  it('tags every resource that takes tags', () => {
    const tagged = resourcesOf(template).filter((resource) => resource.Properties?.Tags);
    expect(tagged.length).toBeGreaterThan(5);
    for (const resource of tagged) {
      expect(tagsOf(resource), resource.Type).toMatchObject({ env: 'dev', project: 'lontrama' });
    }
    const untagged = resourcesOf(template).filter((resource) => !resource.Properties?.Tags);
    // CloudFormation takes no tags on these. A new type here needs a look before it joins the list.
    expect([...new Set(untagged.map((resource) => resource.Type))].sort()).toEqual([
      'AWS::ApiGatewayV2::Integration',
      'AWS::ApiGatewayV2::Route',
      'AWS::EC2::SubnetRouteTableAssociation',
      'AWS::IAM::Policy',
      'AWS::Lambda::Permission',
    ]);
  });
});
