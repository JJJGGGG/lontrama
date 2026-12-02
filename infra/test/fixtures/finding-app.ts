import { Bucket } from 'aws-cdk-lib/aws-s3';
import { buildApp } from '../../lib/app.ts';
import { addNagChecks } from '../../lib/nag.ts';

// The real app plus a bare bucket, which breaks AwsSolutions rules.
const { app, stack } = buildApp();
new Bucket(stack, 'Unchecked');
addNagChecks(app);
app.synth();
