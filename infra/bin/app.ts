import { buildApp } from '../lib/app.ts';
import { addNagChecks } from '../lib/nag.ts';

const { app } = buildApp();
addNagChecks(app);
app.synth();
