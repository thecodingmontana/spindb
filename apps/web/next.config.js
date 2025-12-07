/* eslint-disable no-undef */
/** @type {import('next').NextConfig} */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const jiti = createJiti(fileURLToPath(import.meta.url));

await jiti.import("./env");

const nextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "**",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
        pathname: "**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "9000",
        pathname: "/goodsncart/**",
      },
      {
        protocol: "https",
        hostname: "images.vikingstraders.co.ke",
        pathname: "**",
      },
    ],
  },
};

export default nextConfig;
