import { createMiddleware } from "hono/factory";
import { redis } from "../lib/redis";

export const rateLimiter = (options: {
  windowMs: number;
  max: number;
  keyPrefix?: string;
}) =>
  createMiddleware(async (c, next) => {
    const ip =
      c.req.header("x-forwarded-for") || c.req.header("x-real-ip") || "unknown";
    const key = `${options.keyPrefix || "ratelimit"}:${ip}`;

    try {
      const current = await redis.incr(key);

      // Always set expiration to handle edge cases
      if (current === 1) {
        await redis.expire(key, Math.ceil(options.windowMs / 1000));
      }

      // Check if rate limit exceeded
      if (current > options.max) {
        let ttl = await redis.ttl(key);

        // If ttl is -1 (no expiration) or -2 (doesn't exist), fix it
        if (ttl < 0) {
          await redis.expire(key, Math.ceil(options.windowMs / 1000));
          ttl = Math.ceil(options.windowMs / 1000);
        }

        return c.json(
          {
            error: `Rate limit exceeded. Please try again in ${ttl} seconds.`,
            retryAfter: ttl,
          },
          429,
        );
      }

      // Set rate limit headers
      c.header("X-RateLimit-Limit", options.max.toString());
      c.header(
        "X-RateLimit-Remaining",
        Math.max(0, options.max - current).toString(),
      );

      await next();
    } catch (error) {
      console.error("Rate limiter error:", error);
      await next();
    }
  });
