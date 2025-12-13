/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Helper utilities for safely extracting logs and common properties from BullMQ jobs.
 *
 * This centralizes the runtime feature-detection and shape-normalization logic so
 * route handlers don't need to cast to `any` directly or duplicate the same guards.
 *
 * Exported helpers:
 * - JobLike: a lightweight typed shape that describes the methods/props we consume.
 * - getLogsSafely(job): Promise<string[]> - returns an array of log lines (empty array on error).
 * - getLogsCountSafely(job): Promise<number> - returns number of logs (0 on error / unknown).
 * - getReturnValue(job): any - normalized accessor for the job's return value.
 * - getFailedReason(job): string | undefined - normalized accessor for the job's failed reason.
 */

import { db, tables } from "@/database/db";
import type { Job } from "bullmq";

export type JobLike = {
  // Optional BullMQ job methods (some versions/typings differ)
  getLogsCount?: () => Promise<number | { count: number }>;
  getLogs?: () =>
    | Promise<string[]>
    | Promise<{ logs: string[] }>
    | Promise<string>
    | Promise<any>;
  // Common job properties
  returnvalue?: any; // BullMQ historically exposes `returnvalue`
  returnValue?: any; // some users prefer camelCase
  failedReason?: string;
  progress?: number | (() => number);
  getState?: () => Promise<string>;
};

/**
 * Normalize and return the job's return value if present.
 */
export function getReturnValue(job: unknown): any {
  if (!job || typeof job !== "object") return undefined;
  const j = job as any;
  return j.returnvalue ?? j.returnValue ?? undefined;
}

/**
 * Normalize and return the job's failed reason if present.
 */
export function getFailedReason(job: unknown): string | undefined {
  if (!job || typeof job !== "object") return undefined;
  const j = job as any;
  return j.failedReason ?? j.failed_reason ?? undefined;
}

/**
 * Safely get the logs count from a job.
 *
 * Some BullMQ versions return a number, others return an object { count }.
 * If the method is missing or an error occurs, this returns 0.
 */
export async function getLogsCountSafely(job: unknown): Promise<number> {
  if (!job || typeof job !== "object") return 0;
  const j = job as any as JobLike;

  try {
    if (typeof j.getLogsCount === "function") {
      const result = await j.getLogsCount();
      if (typeof result === "number") return result;
      if (result && typeof result.count === "number") return result.count;
    }
  } catch (err) {
    // Non-fatal: log and return 0
    // Avoid bringing down the handler for non-critical logging failures.
    console.error("getLogsCountSafely error:", (err as Error).message ?? err);
  }

  return 0;
}

/**
 * Safely fetch job logs and normalize them to an array of strings.
 *
 * Behavior:
 * - If job.getLogsCount exists and returns 0, returns [] immediately.
 * - If job.getLogs exists, it will be invoked and its result normalized to string[]:
 *   - If the result is an array -> string[]
 *   - If the result is an object with `.logs` array -> `.logs`
 *   - If the result is a string -> split on newlines and trim
 *   - Otherwise -> []
 *
 * On unexpected errors this returns [] and logs the error.
 */
export async function getLogsSafely(job: unknown): Promise<string[]> {
  if (!job || typeof job !== "object") return [];
  const j = job as any as JobLike;

  try {
    // Short-circuit if there's an available count and it's zero
    if (typeof j.getLogsCount === "function") {
      try {
        const countResult = await j.getLogsCount();
        const count =
          typeof countResult === "number"
            ? countResult
            : typeof countResult === "object" && countResult !== null
              ? (countResult.count ?? 0)
              : 0;
        if (count <= 0) return [];
      } catch {
        // If we can't retrieve count, continue and attempt to get logs directly.
      }
    }

    if (typeof j.getLogs === "function") {
      const logsResult = await j.getLogs();

      // If the job returned an array of strings
      if (Array.isArray(logsResult)) {
        return logsResult.map((l) => (l == null ? "" : String(l)));
      }

      // If it's an object that contains `.logs`
      if (
        logsResult &&
        typeof logsResult === "object" &&
        Array.isArray(logsResult.logs)
      ) {
        return logsResult.logs.map((l: any) => (l == null ? "" : String(l)));
      }

      // If it returned a raw string
      if (typeof logsResult === "string") {
        return logsResult
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
  } catch (err) {
    // Non-fatal: log for debugging and return empty array
    console.error("getLogsSafely error:", (err as Error).message ?? err);
  }

  return [];
}

// src/lib/database-logger.ts

/**
 * Logs a message to both BullMQ job logs and the database_logs table
 */
export async function logToDatabase(
  job: Job,
  databaseId: string,
  message: string,
  level: "info" | "error" | "warning" = "info",
): Promise<void> {
  try {
    // Log to BullMQ (for job tracking)
    await job.log(message);

    // Log to database (for persistent storage)
    await db.insert(tables.database_logs).values({
      database_id: databaseId,
      message,
      level,
    });
  } catch (error) {
    console.error("Failed to log to database:", error);
    // Still log to BullMQ even if database insert fails
    await job.log(`[Log Error] ${message}`);
  }
}
