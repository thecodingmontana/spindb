import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import { resendCodeSchema } from "@repo/shared/zod-schema/auth";
import { jsonContent } from "stoker/openapi/helpers";
import * as HttpStatusCodes from "stoker/http-status-codes";
import {
  errorResponseSchema,
  successResponseSchema,
} from "@repo/shared/zod-schema/index";
import {
  getEmailVerificationCode,
  updateEmailVerificationCode,
} from "@/use-cases/user";
import {
  cacheUniqueCode,
  createDate,
  generateUniqueCode,
  TimeSpan,
} from "@/utils/auth";
import { sendEmailVerificationMail } from "@/lib/mails/email-verification";

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Auth"],
    summary: "Resend email verification code",
    description:
      "Resend a verification code to the user's email address. Rate limited to one request per 60 seconds. The code expires after 10 minutes.",
    request: {
      body: jsonContent(resendCodeSchema, "Resend verification code"),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        successResponseSchema,
        "Verification code sent successfully",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "No verification code found",
      ),
      [HttpStatusCodes.TOO_MANY_REQUESTS]: jsonContent(
        errorResponseSchema,
        "Rate limit exceeded",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Server error",
      ),
    },
  }),
  async (c) => {
    try {
      const { email } = c.req.valid("json");

      const existingCode = await getEmailVerificationCode(email);

      if (!existingCode) {
        return c.json(
          {
            error:
              "No verification code found. Please request a new code first.",
          },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Rate limiting: Check if code was sent recently
      const timeSinceLastCode = Date.now() - existingCode.updated_at.getTime();
      const MIN_RESEND_INTERVAL = 60 * 1000; // 60 seconds

      if (timeSinceLastCode < MIN_RESEND_INTERVAL) {
        const secondsRemaining = Math.ceil(
          (MIN_RESEND_INTERVAL - timeSinceLastCode) / 1000,
        );
        return c.json(
          {
            error: `Please wait ${secondsRemaining} seconds before requesting another code`,
          },
          HttpStatusCodes.TOO_MANY_REQUESTS,
        );
      }

      const code = generateUniqueCode(6);
      const expiresAt = createDate(new TimeSpan(10, "m"));

      const emailData = {
        email,
        subject: `Your unique GoodnCart verification code is ${code}`,
        code,
        expiryTimestamp: expiresAt,
      };

      const uniqueCode = await updateEmailVerificationCode(
        email,
        code,
        expiresAt,
      );

      if (uniqueCode) {
        await cacheUniqueCode(email, code, uniqueCode);
      }

      await sendEmailVerificationMail(emailData);

      return c.json(
        { message: "Check your email for the verification code!" },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("Resend verification code error:", error);
      return c.json(
        { error: "Failed to resend verification code. Please try again." },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
