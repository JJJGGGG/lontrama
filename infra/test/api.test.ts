import { Match } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { resourcesOf, synthTemplate } from './helpers.ts';

const { template } = synthTemplate();

const ofType = (type: string) => resourcesOf(template).filter((resource) => resource.Type === type);

describe('API function', () => {
  it('is an arm64 container image outside the VPC, with a 28 s timeout', () => {
    template.resourceCountIs('AWS::Lambda::Function', 1);
    template.hasResourceProperties('AWS::Lambda::Function', {
      PackageType: 'Image',
      Architectures: ['arm64'],
      Timeout: 28,
      MemorySize: 512,
      VpcConfig: Match.absent(),
    });
  });

  it('reaches the database through the Data API, with no connection string', () => {
    const [handler] = ofType('AWS::Lambda::Function');
    const { Variables } = handler?.Properties?.Environment as { Variables: Record<string, unknown> };
    expect(Object.keys(Variables).sort()).toEqual([
      'DB_DRIVER',
      'DB_NAME',
      'DB_RESOURCE_ARN',
      'DB_SECRET_ARN',
      'LOG_LEVEL',
      'NODE_ENV',
    ]);
    expect(Variables).toMatchObject({ DB_DRIVER: 'data-api', NODE_ENV: 'production' });
  });
});

interface Statement {
  Action: string | string[];
  Effect: string;
  Resource: unknown;
}

describe('IAM', () => {
  it('has one role, with no managed policy or inline extra', () => {
    template.resourceCountIs('AWS::IAM::Role', 1);
    template.resourceCountIs('AWS::IAM::Policy', 1);
    template.hasResourceProperties('AWS::IAM::Role', {
      ManagedPolicyArns: Match.absent(),
      Policies: Match.absent(),
    });
  });

  it('allows only the Data API on the cluster, reading its secret and writing its logs', () => {
    const [policy] = ofType('AWS::IAM::Policy');
    const { Statement: statements } = policy?.Properties?.PolicyDocument as { Statement: Statement[] };
    const [cluster] = Object.keys(template.findResources('AWS::RDS::DBCluster'));
    const [logs] = Object.keys(template.findResources('AWS::Logs::LogGroup')).filter((id) => id.startsWith('ApiLogs'));

    expect(statements.map((statement) => statement.Action)).toEqual([
      [
        'rds-data:BeginTransaction',
        'rds-data:CommitTransaction',
        'rds-data:ExecuteStatement',
        'rds-data:RollbackTransaction',
      ],
      'secretsmanager:GetSecretValue',
      ['logs:CreateLogStream', 'logs:PutLogEvents'],
    ]);
    const [data, secret, writes] = statements.map((statement) => JSON.stringify(statement.Resource));
    expect(data).toContain(`:cluster:",{"Ref":"${cluster}"}`);
    expect(secret).toBe(JSON.stringify({ 'Fn::GetAtt': [cluster, 'MasterUserSecret.SecretArn'] }));
    expect(writes).toBe(JSON.stringify({ 'Fn::GetAtt': [logs, 'Arn'] }));
  });
});

describe('HTTP API', () => {
  it('routes only GET /health, with no catch-all', () => {
    expect(ofType('AWS::ApiGatewayV2::Route').map((route) => route.Properties?.RouteKey)).toEqual(['GET /health']);
  });

  it('throttles the stage to 3 requests/s with a burst of 10', () => {
    template.resourceCountIs('AWS::ApiGatewayV2::Stage', 1);
    template.hasResourceProperties('AWS::ApiGatewayV2::Stage', {
      DefaultRouteSettings: { ThrottlingRateLimit: 3, ThrottlingBurstLimit: 10 },
    });
  });

  it('writes access logs without IPs, user agents, paths or query strings', () => {
    const [stage] = ofType('AWS::ApiGatewayV2::Stage');
    const { Format } = stage?.Properties?.AccessLogSettings as { Format: string };
    expect(Object.keys(JSON.parse(Format) as object)).toEqual(['requestId', 'time', 'routeKey', 'status', 'latencyMs']);
  });
});

describe('outputs', () => {
  // docs/deploy.md and the migration script read these by name.
  it('names what the deploy steps need', () => {
    expect(Object.keys(template.findOutputs('*')).sort()).toEqual([
      'ApiFunctionName',
      'ApiUrl',
      'DatabaseClusterArn',
      'DatabaseName',
      'DatabaseSecretArn',
    ]);
  });
});

describe('logs', () => {
  it('keeps both log groups for 14 days and deletes them with the stack', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 2);
    for (const group of Object.values(template.findResources('AWS::Logs::LogGroup'))) {
      expect(group).toMatchObject({ Properties: { RetentionInDays: 14 }, DeletionPolicy: 'Delete' });
    }
  });
});
