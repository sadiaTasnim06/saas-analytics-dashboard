import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  experimental: {
    optimizePackageImports: ["@chakra-ui/react"],
    agentUpgrade: false,
  },
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
