// Per instance and per IP (best effort): in Lambda each instance counts on its own, so the real
// limit is API Gateway's stage and route throttling (.claude/rules/api-architecture.md).
export const RATE_LIMIT = { ttl: 60_000, limit: 60 };
