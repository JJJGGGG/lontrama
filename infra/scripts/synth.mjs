import { spawnSync } from 'node:child_process';
import { OFFLINE_SYNTH_ARGS, offlineEnv } from './offline.mjs';

const args = [...OFFLINE_SYNTH_ARGS, ...process.argv.slice(2)];
const { status, error } = spawnSync('cdk', args, { stdio: 'inherit', env: offlineEnv(process.env) });
if (error) console.error(`cdk did not start: ${error.message}`);
process.exit(status ?? 1);
