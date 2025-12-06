/* eslint-disable @typescript-eslint/no-explicit-any */
import { env } from "@/env";
import * as Minio from "minio";

export const bucket = env.MINIO_BUCKET;

const parseEndpoint = (endpoint: string) => {
  const parts = endpoint.split(":");
  if (parts.length === 2) {
    return {
      host: parts[0],
      port: parseInt(parts[1]),
    };
  }

  // For production domains without explicit port
  const isLocal =
    endpoint.includes("127.0.0.1") || endpoint.includes("localhost");

  return {
    host: endpoint,
    port: isLocal ? 9000 : 443,
  };
};

const { host, port } = parseEndpoint(env.MINIO_ENDPOINT);
const useSSL = !host.includes("127.0.0.1") && !host.includes("localhost");

export const minioClient = new Minio.Client({
  endPoint: host,
  port: port,
  useSSL: useSSL,
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
  pathStyle: true, // Use path-style URLs (bucket in path, not subdomain)
});

// Export the full endpoint URL with protocol and port
export const getMinioPublicUrl = () => {
  const protocol = useSSL ? "https" : "http";
  // Only include port in URL if it's not the default port for the protocol
  const needsPort = (useSSL && port !== 443) || (!useSSL && port !== 80);
  const portSuffix = needsPort ? `:${port}` : "";
  return `${protocol}://${host}${portSuffix}`;
};

// Enhanced logging
console.log("MinIO Client Configuration:", {
  endPoint: host,
  port: port,
  useSSL: useSSL,
  bucket: bucket,
  publicUrl: getMinioPublicUrl(),
  accessKeyPrefix: env.MINIO_ACCESS_KEY.substring(0, 5) + "***",
  pathStyle: true,
});

// Test connection on startup
(async () => {
  try {
    const bucketExists = await minioClient.bucketExists(bucket);
    if (bucketExists) {
      console.log(
        `✅ MinIO connected successfully. Bucket '${bucket}' is accessible.`,
      );

      // Test write permissions
      try {
        const testKey = `test-connection-${Date.now()}.txt`;
        await minioClient.putObject(bucket, testKey, Buffer.from("test"), 4, {
          "Content-Type": "text/plain",
        });
        console.log(`✅ MinIO write test successful.`);

        // Test stat permissions
        await minioClient.statObject(bucket, testKey);
        console.log(`✅ MinIO stat/read permissions verified.`);

        // Clean up test file
        await minioClient.removeObject(bucket, testKey);
        console.log(`✅ MinIO delete permissions verified.`);
      } catch (writeError: any) {
        console.error("⚠️ MinIO permissions test failed:", writeError.message);
        console.error(
          "Your credentials may have limited access. Error code:",
          writeError.code,
        );
      }
    } else {
      console.error(
        `❌ MinIO bucket '${bucket}' does not exist or is not accessible.`,
      );
    }
  } catch (error: any) {
    console.error("❌ MinIO connection test failed:", error.message);
    console.error(
      "Please verify your MINIO_ENDPOINT, ACCESS_KEY, and SECRET_KEY.",
    );
  }
})();

export const minioEndpoint = host;
export const minioPort = port;
export const minioUseSSL = useSSL;
