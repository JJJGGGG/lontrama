# Lontrama

A mobile app where couples, and later groups of friends, save date ideas and turn them into plans.

## Privacy

- Everything you share inside a group is end-to-end encrypted: our servers store only ciphertext they can't read.
- Your private ideas, profile and preferences are encrypted at rest on our servers.
- The planning assistant only sees what you choose to send it, for that request, and we don't store it.
- Analytics never include what you plan, where or when.
- We never sell your personal data. Any statistics we might share in the future would be anonymous, aggregated and opt-in.

## Stack

- **Mobile:** Expo (React Native).
- **API:** NestJS, Drizzle and Postgres.
- **Encryption:** libsodium, in one shared package.
- **Hosting:** AWS serverless (Lambda, API Gateway, Aurora Serverless v2, Cognito, Bedrock), defined with AWS CDK.

## Status

Early development. Nothing is usable yet.

## License

[Functional Source License 1.1](LICENSE) (FSL-1.1-ALv2). Each version becomes available under Apache 2.0 two years after its release.
