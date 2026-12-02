import { App, type AppProps, Tags } from 'aws-cdk-lib';
import { ENV_NAME, PROJECT, REGION } from './constants.ts';
import { LontramaStack } from './stack.ts';

// One stack per environment; only dev for now. No account: it comes from the deployer's profile,
// and synth needs none.
export function buildApp(props: AppProps = {}) {
  const app = new App(props);
  const stack = new LontramaStack(app, `${PROJECT}-${ENV_NAME}`, { env: { region: REGION } });
  Tags.of(app).add('project', PROJECT);
  Tags.of(app).add('env', ENV_NAME);
  return { app, stack };
}
