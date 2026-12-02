// `cdk synth` must not talk to AWS. Left alone, the CLI picks up the machine's profile and
// credentials, fetches notices and sends telemetry.
export function offlineEnv(env) {
  const inherited = Object.entries(env).filter(([name]) => !/^(AWS|CDK)_/.test(name));
  return {
    ...Object.fromEntries(inherited),
    AWS_CONFIG_FILE: '/dev/null',
    AWS_SHARED_CREDENTIALS_FILE: '/dev/null',
    AWS_EC2_METADATA_DISABLED: 'true',
    CDK_DISABLE_CLI_TELEMETRY: 'true',
  };
}

export const OFFLINE_SYNTH_ARGS = ['synth', '--no-lookups', '--no-notices', '--no-version-reporting'];
