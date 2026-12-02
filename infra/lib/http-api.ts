import { Validations } from 'aws-cdk-lib';
import { AccessLogFormat } from 'aws-cdk-lib/aws-apigateway';
import { HttpApi, HttpMethod, type HttpRoute, HttpStage, LogGroupLogDestination } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import type { IFunction } from 'aws-cdk-lib/aws-lambda';
import type { Construct } from 'constructs';
import * as settings from './constants.ts';
import { createLogGroup } from './logs.ts';

// No source IP, user agent, path or query string: logs carry no personal data or content.
const ACCESS_LOG_FIELDS = {
  requestId: '$context.requestId',
  time: '$context.requestTime',
  routeKey: '$context.routeKey',
  status: '$context.status',
  latencyMs: '$context.responseLatency',
};

// Acknowledged per route, so a later route without an authorizer still fails the synth.
function allowAnonymous(routes: HttpRoute[]): void {
  for (const route of routes) {
    Validations.of(route).acknowledge({
      id: 'AwsSolutions-APIG4',
      reason: 'The public liveness check: it returns a status and a version, and touches no data.',
    });
  }
}

// Every public route, one by one, and no catch-all. /health/ready is left out on purpose: it
// queries the database, so anyone calling it would keep Aurora awake.
function addRoutes(api: HttpApi, handler: IFunction): void {
  const integration = new HttpLambdaIntegration('ApiIntegration', handler);
  allowAnonymous(api.addRoutes({ path: '/health', methods: [HttpMethod.GET], integration }));
}

export function createHttpApi(scope: Construct, handler: IFunction): HttpStage {
  const api = new HttpApi(scope, 'HttpApi', { createDefaultStage: false });
  addRoutes(api, handler);
  return new HttpStage(scope, 'Stage', {
    httpApi: api,
    stageName: '$default',
    autoDeploy: true,
    throttle: { rateLimit: settings.API_RATE_LIMIT, burstLimit: settings.API_BURST_LIMIT },
    accessLogSettings: {
      destination: new LogGroupLogDestination(createLogGroup(scope, 'AccessLogs')),
      format: AccessLogFormat.custom(JSON.stringify(ACCESS_LOG_FIELDS)),
    },
  });
}
