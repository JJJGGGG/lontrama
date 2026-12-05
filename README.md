# Lontrama

A mobile app where couples, and later groups of friends, save date ideas and turn them into plans.

## Privacy

- What you share inside a group will be encrypted on our servers with a separate key for each group (planned). It is not end-to-end encrypted: the service can decrypt it, including to act on reports and court orders, so that Lontrama can't be used to coordinate organized crime.
- Access to group content will be audited (planned).
- Your private ideas, profile and preferences are encrypted at rest on our servers.
- Analytics never include what you plan, where or when.
- We never sell your personal data. Any statistics we might share in the future would be anonymous, aggregated and opt-in.

## Stack

- **Mobile:** Expo (React Native).
- **API:** NestJS, Drizzle and Postgres.
- **Hosting:** AWS serverless (Lambda, API Gateway, Aurora Serverless v2, Cognito, Bedrock), defined with AWS CDK.

## Status

Early development. Nothing is usable yet.

## License

[Functional Source License 1.1](LICENSE) (FSL-1.1-ALv2). Each version becomes available under Apache 2.0 two years after its release.
