import serverlessExpress, { getCurrentInvoke } from '@codegenie/serverless-express';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import { createApp } from './app';
import { completionMessage } from './common/logging';
import { loadEnv } from './config/env';

type ApiHandler = (event: APIGatewayProxyEventV2, context: Context) => Promise<APIGatewayProxyResultV2>;

// API Gateway's own id for the request, so a user's report matches the gateway's logs too.
// getCurrentInvoke() is shared state, which is safe because Lambda runs one invocation at a time
// in an instance.
function requestIdFromInvoke(): string | undefined {
  return (getCurrentInvoke().event as APIGatewayProxyEventV2 | undefined)?.requestContext?.requestId;
}

async function buildHandler(): Promise<ApiHandler> {
  // serverless-express sets the socket address to the event's sourceIp, which a client can't spoof,
  // so no X-Forwarded-For hop is trusted whatever the environment says.
  const config = { ...loadEnv(process.env), trustProxyHops: 0 };
  const app = await createApp(config, {
    requestIdFrom: requestIdFromInvoke,
    successMessage: completionMessage,
  });
  const handle = serverlessExpress({ app: app.getHttpAdapter().getInstance() });
  // serverless-express types its handler as void | Promise<any>; it always returns the promise.
  return async (event, context) => (await handle(event, context, () => undefined)) as APIGatewayProxyResultV2;
}

// The Nest app is built once per instance and reused by later invocations. A failed start is not
// cached, so the next invocation tries again.
let cachedHandler: Promise<ApiHandler> | undefined;

export const handler: ApiHandler = async (event, context) => {
  cachedHandler ??= buildHandler().catch((error: unknown) => {
    cachedHandler = undefined;
    throw error;
  });
  return (await cachedHandler)(event, context);
};
