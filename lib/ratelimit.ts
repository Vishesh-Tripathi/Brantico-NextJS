import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Reuses the same Upstash Redis credentials as lib/cache.ts. Edge-safe
// (HTTP-based client), replaces the in-memory express-rate-limit middleware
// which cannot work correctly across serverless instances.
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, "15 m"),
  prefix: "ratelimit",
});
