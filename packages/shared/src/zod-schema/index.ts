import { z } from "zod";

export const errorResponseSchema = z.object({
  error: z.string(),
});

export const successResponseSchema = z.object({
  message: z.string(),
});

export type SuccessResponse = z.infer<typeof successResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
