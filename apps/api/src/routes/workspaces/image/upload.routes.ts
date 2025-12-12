import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import { jsonContent } from "stoker/openapi/helpers";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { minioClient, bucket, getMinioPublicUrl } from "@/lib/minio";
import sharp from "sharp";

const router = createRouter();

// Allowed image types
const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const COMPRESSION_THRESHOLD = 100 * 1024; // 100KB - skip compression for smaller files

function generateObjectKey(
  scope: string,
  userId: string,
  extension: string,
): string {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 9);
  return `${scope}/${userId}/${timestamp}-${randomStr}.${extension}`;
}

async function compressImage(
  buffer: Buffer,
  mimeType: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  // Skip compression if the image is already small
  if (buffer.length <= COMPRESSION_THRESHOLD) {
    console.log(
      `⏭️ Skipping compression - file is already small (${buffer.length} bytes)`,
    );
    return { buffer, mimeType };
  }

  const image = sharp(buffer);

  // Try WebP compression first as it usually provides best compression
  const webpBuffer = await image.webp({ quality: 85, effort: 6 }).toBuffer();

  if (webpBuffer.length < buffer.length) {
    return { buffer: webpBuffer, mimeType: "image/webp" };
  }

  // Fall back to format-specific compression if WebP is larger
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    const jpegBuffer = await sharp(buffer)
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
    return { buffer: jpegBuffer, mimeType: "image/jpeg" };
  }

  if (mimeType === "image/png") {
    const pngBuffer = await sharp(buffer)
      .png({ quality: 85, compressionLevel: 9 })
      .toBuffer();
    return { buffer: pngBuffer, mimeType: "image/png" };
  }

  // For webp input, just return the original if our webp compression didn't help
  return { buffer, mimeType };
}

async function uploadToMinio(
  objectKey: string,
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  await minioClient.putObject(bucket, objectKey, buffer, buffer.length, {
    "Content-Type": mimeType,
    "Cache-Control": "public, max-age=31536000",
  });

  const url = `${getMinioPublicUrl()}/${bucket}/${objectKey}`;
  return url;
}

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Workspaces"],
    summary: "Upload image",
    description:
      "Upload and compress an image. Supports PNG, JPEG, JPG, and WebP formats with a maximum size of 5MB.",
    request: {
      body: {
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                file: {
                  type: "string",
                  format: "binary",
                  description: "Image file to upload (PNG, JPEG, JPG, WebP)",
                },
                scope: {
                  type: "string",
                  description:
                    "Storage path scope (e.g., 'workspaces/avatars', 'users/profiles')",
                },
              },
              required: ["file", "scope"],
            },
          },
        },
      },
    },
    responses: {
      [HttpStatusCodes.CREATED]: jsonContent(
        z.object({
          message: z.string(),
          data: z.object({
            image_url: z.string(),
            filename: z.string(),
            size: z.number(),
            mime_type: z.string(),
          }),
        }),
        "Image uploaded successfully",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Bad request",
      ),
      [HttpStatusCodes.UNAUTHORIZED]: jsonContent(
        errorResponseSchema,
        "Unauthorized",
      ),
      [HttpStatusCodes.SERVICE_UNAVAILABLE]: jsonContent(
        errorResponseSchema,
        "Service unavailable",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    try {
      const user = c.get("user");
      const session = c.get("session");

      console.log("user", user);
      console.log("session", session);

      if (!user) {
        return c.json(
          {
            error:
              "You must be signed in to upload images. Please sign in and try again.",
          },
          HttpStatusCodes.UNAUTHORIZED,
        );
      }

      // Verify MinIO connection
      try {
        const bucketExists = await minioClient.bucketExists(bucket);
        if (!bucketExists) {
          throw new Error(`Storage bucket '${bucket}' not found`);
        }
      } catch {
        return c.json(
          {
            error:
              "Storage service is currently unavailable. Please try again later.",
          },
          HttpStatusCodes.SERVICE_UNAVAILABLE,
        );
      }

      // Parse multipart form data
      const body = await c.req.parseBody();
      const file = body.file;
      const scope = body.scope as string;

      if (!file || !(file instanceof File)) {
        return c.json(
          { error: "No file provided. Please select an image to upload." },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      if (!scope || typeof scope !== "string" || scope.trim() === "") {
        return c.json(
          { error: "Scope is required to determine storage path." },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Validate file type
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return c.json(
          {
            error: `Unsupported file type: ${file.type}. Please upload a PNG, JPEG, JPG, or WebP image.`,
          },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        return c.json(
          {
            error:
              "File size exceeds 5MB limit. Please upload a smaller image.",
          },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Read file buffer
      const buffer = Buffer.from(await file.arrayBuffer());

      // Compress image
      const { buffer: compressedBuffer, mimeType: compressedMimeType } =
        await compressImage(buffer, file.type);

      // Generate unique object key using scope as path
      const extension = compressedMimeType.split("/")[1];
      const objectKey = generateObjectKey(scope.trim(), user.id, extension);

      // Upload to MinIO
      const imageUrl = await uploadToMinio(
        objectKey,
        compressedBuffer,
        compressedMimeType,
      );

      console.log(
        `✅ Image uploaded for user ${user.id}: ${file.name} (${buffer.length} → ${compressedBuffer.length} bytes) at ${scope}`,
      );

      return c.json(
        {
          message: "Image uploaded successfully.",
          data: {
            image_url: imageUrl,
            filename: file.name,
            size: compressedBuffer.length,
            mime_type: compressedMimeType,
          },
        },
        HttpStatusCodes.CREATED,
      );
    } catch (err) {
      console.error("❌ Image upload error:", err);

      if (err instanceof Error) {
        return c.json(
          { error: err.message },
          HttpStatusCodes.INTERNAL_SERVER_ERROR,
        );
      }

      return c.json(
        { error: "An error occurred while uploading the image." },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
