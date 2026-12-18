import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The build script runs TypeScript before Next.js. Next keeps this enabled
  // to stay compatible with the template's compiler setup.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Keep Node-only browser automation and Mastra packages external on the server.
  serverExternalPackages: ["anchorbrowser", "playwright-core", "@mastra/core"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
