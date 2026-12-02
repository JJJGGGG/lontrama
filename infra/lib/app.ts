import { App, type AppProps, Tags } from 'aws-cdk-lib';
import { REPO_ROOT } from './build-context.ts';
import { ENV_NAME, PROJECT, REGION } from './constants.ts';
import { LontramaStack } from './stack.ts';

// One stack per environment; only dev for now. No account: it comes from the deployer's profile,
// and synth needs none. Tests pass their own repoRoot.
export function buildApp({ repoRoot = REPO_ROOT, ...props }: AppProps & { repoRoot?: string } = {}) {
  const app = new App(props);
  const stack = new LontramaStack(app, `${PROJECT}-${ENV_NAME}`, { env: { region: REGION }, repoRoot });
  Tags.of(app).add('project', PROJECT);
  Tags.of(app).add('env', ENV_NAME);
  return { app, stack };
}
